// servidor.ts — servidor web local do ARA 491 Receituário.
//
// Escuta só em 127.0.0.1:4910. Serve a ficha (página) e uma API JSON:
// 200 nas respostas boas, 400 em pedido malformado, 404 em rota ou
// receita inexistente, 405 em método errado para a rota. Nenhuma
// requisição sai da máquina e nada é gravado em disco.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { RECEITAS_EXEMPLO, receitaExemplo } from "./exemplo.ts";
import { paginaHtml } from "./pagina.ts";
import {
  agregarLista,
  buscarReceitas,
  converter,
  equivalencias,
  escalarReceita,
  formatarDuracao,
  formatarIngrediente,
  normalizarUnidade,
  planoTimer,
  resumirReceita,
  rotuloUnidade,
  validarReceita,
} from "./receituario.ts";
import type { PedidoLista, Receita } from "./receituario.ts";

export const PORTA_PADRAO = 4910;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 256 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados, null, 2) + "\n";
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
  });
  res.end(corpo);
}

function erroJson(res: ServerResponse, status: number, mensagem: string): void {
  responderJson(res, status, { erro: mensagem });
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const partes: Buffer[] = [];
    let tamanho = 0;
    req.on("data", (parte: Buffer) => {
      tamanho += parte.length;
      if (tamanho > LIMITE_CORPO) {
        reject(new Error("corpo maior que 256 KB: receita não é romance"));
        req.destroy();
        return;
      }
      partes.push(parte);
    });
    req.on("end", () => resolve(Buffer.concat(partes).toString("utf-8")));
    req.on("error", reject);
  });
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const texto = await lerCorpo(req);
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new Error("corpo não é JSON válido");
  }
  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) {
    throw new Error("corpo precisa ser um objeto JSON");
  }
  return dados as Record<string, unknown>;
}

function receitaDetalhada(receita: Receita, porcoesAlvo: number): Record<string, unknown> {
  const escalada = escalarReceita(receita, porcoesAlvo);
  const plano = planoTimer(escalada);
  return {
    receita: {
      ...escalada,
      ingredientes: escalada.ingredientes.map((ing) => ({
        ...ing,
        texto: formatarIngrediente(ing),
        equivalencias: equivalencias(ing),
      })),
    },
    porcoesOriginais: receita.porcoes,
    fator: Math.round((porcoesAlvo / receita.porcoes) * 10000) / 10000,
    tempoTotalMin: plano.totalMin,
    tempoTotal: formatarDuracao(plano.totalMin),
    timer: plano,
  };
}

async function tratar(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const caminho = url.pathname;
  const metodo = req.method ?? "GET";

  const rotaReceita = caminho.match(/^\/api\/receitas\/([^/]+)$/);
  const rotaTimer = caminho.match(/^\/api\/timer\/([^/]+)$/);
  const rotasGet = caminho === "/" || caminho === "/api/saude" ||
    caminho === "/api/receitas" || caminho === "/api/busca" ||
    rotaReceita !== null || rotaTimer !== null;
  const rotasPost = caminho === "/api/converter" || caminho === "/api/lista" ||
    caminho === "/api/validar";

  if (!rotasGet && !rotasPost) {
    erroJson(res, 404, `rota não existe no fichário: ${caminho}`);
    return;
  }
  if ((rotasGet && metodo !== "GET") || (rotasPost && metodo !== "POST")) {
    res.setHeader("allow", rotasGet ? "GET" : "POST");
    erroJson(res, 405, `método ${metodo} não cabe em ${caminho}; use ${rotasGet ? "GET" : "POST"}`);
    return;
  }

  try {
    if (caminho === "/") {
      const html = paginaHtml();
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "content-length": Buffer.byteLength(html),
      });
      res.end(html);
      return;
    }
    if (caminho === "/api/saude") {
      responderJson(res, 200, {
        ok: true,
        servico: "ara491-receituario",
        versao: VERSAO,
        porta: PORTA_PADRAO,
        receitasEmbutidas: RECEITAS_EXEMPLO.length,
      });
      return;
    }
    if (caminho === "/api/receitas") {
      responderJson(res, 200, { receitas: RECEITAS_EXEMPLO.map(resumirReceita) });
      return;
    }
    if (caminho === "/api/busca") {
      const termo = url.searchParams.get("q");
      if (termo === null || termo.trim() === "") {
        erroJson(res, 400, "busca pede o parâmetro q, ex.: /api/busca?q=cenoura");
        return;
      }
      const achadas = buscarReceitas(RECEITAS_EXEMPLO, termo);
      responderJson(res, 200, { termo, receitas: achadas.map(resumirReceita) });
      return;
    }
    if (rotaReceita) {
      const receita = receitaExemplo(decodeURIComponent(rotaReceita[1]));
      if (!receita) {
        erroJson(res, 404, `ficha não encontrada: ${rotaReceita[1]}`);
        return;
      }
      const bruto = url.searchParams.get("porcoes");
      const porcoes = bruto === null ? receita.porcoes : Number(bruto);
      if (!Number.isFinite(porcoes) || porcoes <= 0 || porcoes > 1000) {
        erroJson(res, 400, "porcoes precisa ser número maior que zero (e até 1000)");
        return;
      }
      responderJson(res, 200, receitaDetalhada(receita, porcoes));
      return;
    }
    if (rotaTimer) {
      const receita = receitaExemplo(decodeURIComponent(rotaTimer[1]));
      if (!receita) {
        erroJson(res, 404, `ficha não encontrada: ${rotaTimer[1]}`);
        return;
      }
      const plano = planoTimer(receita);
      responderJson(res, 200, {
        id: receita.id,
        titulo: receita.titulo,
        totalMin: plano.totalMin,
        total: formatarDuracao(plano.totalMin),
        etapas: plano.etapas,
      });
      return;
    }

    const corpo = await lerJson(req);

    if (caminho === "/api/converter") {
      const quantidade = corpo.quantidade;
      const de = normalizarUnidade(corpo.de);
      const para = normalizarUnidade(corpo.para);
      if (typeof quantidade !== "number" || !Number.isFinite(quantidade) || quantidade < 0) {
        erroJson(res, 400, "quantidade precisa ser número maior ou igual a zero");
        return;
      }
      if (!de || !para) {
        erroJson(res, 400, "de/para precisam ser medidas conhecidas (xicara, colher_sopa, colher_cha, ml, l, g, kg, unidade…)");
        return;
      }
      const ingrediente = typeof corpo.ingrediente === "string" ? corpo.ingrediente : undefined;
      try {
        const resultado = converter(quantidade, de, para, ingrediente);
        responderJson(res, 200, {
          ...resultado,
          rotuloDe: rotuloUnidade(quantidade, de),
          rotuloPara: rotuloUnidade(resultado.valor, para),
        });
      } catch (e) {
        erroJson(res, 400, e instanceof Error ? e.message : String(e));
      }
      return;
    }

    if (caminho === "/api/validar") {
      const validacao = validarReceita(corpo.receita ?? corpo);
      if (!validacao.receita) {
        responderJson(res, 400, { ok: false, erros: validacao.erros });
        return;
      }
      responderJson(res, 200, { ok: true, receita: validacao.receita });
      return;
    }

    if (caminho === "/api/lista") {
      if (!Array.isArray(corpo.itens) || corpo.itens.length === 0) {
        erroJson(res, 400, "lista pede itens: [{id, porcoes}] ou [{receita, porcoes}]");
        return;
      }
      const pedidos: PedidoLista[] = [];
      for (const [indice, item] of corpo.itens.entries()) {
        if (typeof item !== "object" || item === null) {
          erroJson(res, 400, `itens[${indice}] precisa ser objeto {id, porcoes} ou {receita, porcoes}`);
          return;
        }
        const pedido = item as Record<string, unknown>;
        let receita: Receita | null = null;
        if (typeof pedido.id === "string") {
          receita = receitaExemplo(pedido.id);
          if (!receita) {
            erroJson(res, 404, `ficha não encontrada: ${pedido.id}`);
            return;
          }
        } else if (pedido.receita !== undefined) {
          const validacao = validarReceita(pedido.receita);
          if (!validacao.receita) {
            responderJson(res, 400, { ok: false, erros: validacao.erros });
            return;
          }
          receita = validacao.receita;
        } else {
          erroJson(res, 400, `itens[${indice}] precisa de id (ficha embutida) ou receita (JSON seu)`);
          return;
        }
        const porcoes = pedido.porcoes === undefined ? receita.porcoes : pedido.porcoes;
        if (typeof porcoes !== "number" || !Number.isFinite(porcoes) || porcoes <= 0 || porcoes > 1000) {
          erroJson(res, 400, `itens[${indice}].porcoes precisa ser número maior que zero (e até 1000)`);
          return;
        }
        pedidos.push({ receita, porcoes });
      }
      const itens = agregarLista(pedidos);
      responderJson(res, 200, { totalItens: itens.length, itens });
      return;
    }
  } catch (e) {
    erroJson(res, 400, e instanceof Error ? e.message : String(e));
  }
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    tratar(req, res).catch((e: unknown) => {
      if (!res.headersSent) {
        erroJson(res, 400, e instanceof Error ? e.message : String(e));
      } else {
        res.end();
      }
    });
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 491 Receituário aberto em http://127.0.0.1:${porta}/ (só nesta máquina; Ctrl+C fecha a gaveta)`);
  });
  return servidor;
}
