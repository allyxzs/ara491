// main.ts — CLI do ARA 491 Receituário.
//
//   bin/ara491 demo                 escala o bolo, converte, soma a lista
//   bin/ara491 scan <pasta|arquivo> valida receitas JSON suas (recursivo)
//   bin/ara491 lista [id:porções…]  lista de compras das fichas embutidas
//   bin/ara491 converter <qtd> <de> <para> [ingrediente…]
//   bin/ara491 timer <id>           plano de timer etapa a etapa
//   bin/ara491 serve [porta]        fichário web em 127.0.0.1:4910
//   bin/ara491 grafico [arquivo]    imprime (ou grava) o SVG da ficha
//   bin/ara491 help                 esta ajuda
//
// Tudo local: nenhum arquivo sai da máquina, nenhuma URL é buscada.

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { RECEITAS_EXEMPLO, receitaExemplo } from "./exemplo.ts";
import { gerarGrafico } from "./grafico.ts";
import {
  agregarLista,
  converter,
  escalarReceita,
  formatarDuracao,
  formatarIngrediente,
  formatarQuantidade,
  normalizarUnidade,
  planoTimer,
  resumirReceita,
  rotuloUnidade,
  validarReceita,
} from "./receituario.ts";
import type { Receita } from "./receituario.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";

const PASTAS_IGNORADAS = new Set(["node_modules", ".git", "dist", "build", "coverage", "__pycache__"]);
const LIMITE_ARQUIVO = 2 * 1024 * 1024;

const AJUDA = `ARA 491 · Receituário ${VERSAO}
A ficha da vó, com a conta feita.

Receitas locais em JSON (TypeScript no Node 22+, zero dependências):
escala de porções, conversão de medidas de cozinha (xícara/colher/ml/g,
com densidades aproximadas rotuladas), lista de compras agregada e
timer de etapas. Nada sai da máquina.

Uso:
  bin/ara491 demo                  bolo 12→18, conversões e lista da feira
  bin/ara491 demo --json           a mesma demo em JSON
  bin/ara491 scan <pasta|arquivo>  valida receitas .json suas (recursivo)
  bin/ara491 scan <pasta> --porcoes 18
                                   mostra cada ficha escalada para 18
  bin/ara491 lista                 lista das 3 fichas (bolo em 18 porções)
  bin/ara491 lista bolo-de-cenoura:18 pao-de-queijo:40
  bin/ara491 converter 1 xicara g farinha de trigo
  bin/ara491 converter 2 "colher de sopa" ml
  bin/ara491 timer bolo-de-cenoura plano de timer etapa a etapa
  bin/ara491 serve [porta]         fichário web em 127.0.0.1:${PORTA_PADRAO}
  bin/ara491 grafico [arquivo]     SVG da ficha (stdout ou arquivo)
  bin/ara491 help                  esta ajuda

O scan sai com código 1 quando alguma receita é inválida.
Fichas embutidas: ${RECEITAS_EXEMPLO.map((r) => r.id).join(", ")}.
`;

// ---------------------------------------------------------------------------
// Demo determinística: os mesmos números no terminal, no README, no
// gráfico e nos assets — sem relógio, sem git, sem mtime de checkout.
// ---------------------------------------------------------------------------

export function montarDemo(): Record<string, unknown> {
  const bolo = RECEITAS_EXEMPLO[0];
  const escalado = escalarReceita(bolo, 18);
  const conversoes = [
    { quantidade: 1, de: "xicara" as const, para: "g" as const, ingrediente: "farinha de trigo" },
    { quantidade: 1, de: "xicara" as const, para: "g" as const, ingrediente: "açúcar" },
    { quantidade: 1, de: "colher_sopa" as const, para: "ml" as const, ingrediente: undefined },
    { quantidade: 2.5, de: "xicara" as const, para: "g" as const, ingrediente: "farinha de trigo" },
    { quantidade: 500, de: "g" as const, para: "xicara" as const, ingrediente: "polvilho azedo" },
  ].map((pedido) => ({
    ...pedido,
    resultado: converter(pedido.quantidade, pedido.de, pedido.para, pedido.ingrediente),
  }));
  const lista = agregarLista([
    { receita: bolo, porcoes: 18 },
    { receita: RECEITAS_EXEMPLO[1], porcoes: 20 },
    { receita: RECEITAS_EXEMPLO[2], porcoes: 8 },
  ]);
  const timer = planoTimer(bolo);
  return {
    agente: "ARA 491 Receituário",
    slogan: "A ficha da vó, com a conta feita.",
    receitas: RECEITAS_EXEMPLO.map(resumirReceita),
    escala: {
      id: bolo.id,
      titulo: bolo.titulo,
      dePorcoes: bolo.porcoes,
      paraPorcoes: 18,
      fator: 1.5,
      ingredientes: escalado.ingredientes.map((ing) => ({
        ...ing,
        texto: formatarIngrediente(ing),
      })),
    },
    conversoes,
    lista: { totalItens: lista.length, itens: lista },
    timer: { id: bolo.id, totalMin: timer.totalMin, total: formatarDuracao(timer.totalMin), etapas: timer.etapas },
  };
}

function imprimirDemo(): void {
  const demo = montarDemo() as {
    receitas: Array<ReturnType<typeof resumirReceita>>;
    escala: { titulo: string; dePorcoes: number; paraPorcoes: number; ingredientes: Array<{ texto: string }> };
    conversoes: Array<{
      quantidade: number; de: string; para: string; ingrediente?: string;
      resultado: { valor: number; aproximado: boolean; nota: string };
    }>;
    lista: { totalItens: number; itens: Array<{ nome: string; exibicao: string; origens: string[] }> };
    timer: { totalMin: number; total: string; etapas: Array<{ texto: string; minutos: number; inicioMin: number }> };
  };
  const linhas: string[] = [];
  linhas.push("ARA 491 · Receituário — A ficha da vó, com a conta feita.");
  linhas.push("");
  linhas.push("Na gaveta, 3 fichas embutidas:");
  for (const receita of demo.receitas) {
    linhas.push(
      `  · ${receita.titulo} (${receita.categoria}) — ${receita.porcoes} porções, ` +
      `${receita.ingredientes} ingredientes, ${receita.etapas} etapas, ${formatarDuracao(receita.tempoTotalMin)} no total`,
    );
  }
  linhas.push("");
  linhas.push(`Escalando a ficha: ${demo.escala.titulo}, de ${demo.escala.dePorcoes} para ${demo.escala.paraPorcoes} porções (× 1,5)`);
  for (const ing of demo.escala.ingredientes) linhas.push(`  · ${ing.texto}`);
  linhas.push("");
  linhas.push("Anotado na margem (conversões; ≈ é densidade aproximada):");
  for (const conv of demo.conversoes) {
    const de = rotuloUnidade(conv.quantidade, conv.de as never);
    const para = rotuloUnidade(conv.resultado.valor, conv.para as never);
    const sinal = conv.resultado.aproximado ? "≈" : "=";
    const deQue = conv.ingrediente ? ` de ${conv.ingrediente}` : "";
    linhas.push(
      `  · ${formatarQuantidade(conv.quantidade, conv.de as never)} ${de}${deQue} ${sinal} ${formatarQuantidade(conv.resultado.valor, conv.para as never)} ${para}` +
      `  (${conv.resultado.nota})`,
    );
  }
  linhas.push("");
  linhas.push(`Lista de compras da feira (bolo 18 + pão de queijo 20 + feijão 8): ${demo.lista.totalItens} itens`);
  for (const item of demo.lista.itens) {
    linhas.push(`  ☐ ${item.exibicao} de ${item.nome}  (${item.origens.join(" + ")})`);
  }
  linhas.push("");
  linhas.push(`Timer do bolo, etapa a etapa (total ${demo.timer.total} = ${demo.timer.totalMin} min):`);
  for (const etapa of demo.timer.etapas) {
    linhas.push(
      `  ${formatarDuracao(etapa.inicioMin).padStart(8)}  ${etapa.texto} — ${etapa.minutos} min`,
    );
  }
  console.log(linhas.join("\n"));
}

// ---------------------------------------------------------------------------
// scan: receitas JSON do usuário
// ---------------------------------------------------------------------------

interface ArquivoReceitas {
  caminho: string;
  receitas: Receita[];
  erros: string[];
}

function coletarJson(caminho: string): string[] {
  const raiz = resolve(caminho);
  const arquivos: string[] = [];
  const visitar = (atual: string): void => {
    const info = statSync(atual);
    if (info.isDirectory()) {
      for (const nome of readdirSync(atual).sort()) {
        if (PASTAS_IGNORADAS.has(nome)) continue;
        visitar(join(atual, nome));
      }
      return;
    }
    if (atual.toLowerCase().endsWith(".json") && info.size <= LIMITE_ARQUIVO) {
      arquivos.push(atual);
    }
  };
  visitar(raiz);
  return arquivos;
}

function lerArquivoReceitas(caminho: string): ArquivoReceitas {
  const rotulo = relative(process.cwd(), caminho) || caminho;
  let dados: unknown;
  try {
    dados = JSON.parse(readFileSync(caminho, "utf-8"));
  } catch (e) {
    return { caminho: rotulo, receitas: [], erros: [`JSON inválido: ${e instanceof Error ? e.message : String(e)}`] };
  }
  const lista = Array.isArray(dados) ? dados : [dados];
  const receitas: Receita[] = [];
  const erros: string[] = [];
  lista.forEach((item, indice) => {
    const validacao = validarReceita(item);
    if (validacao.receita) receitas.push(validacao.receita);
    else erros.push(...validacao.erros.map((erro) => `receita ${indice + 1}: ${erro}`));
  });
  return { caminho: rotulo, receitas, erros };
}

function comandoScan(argumentos: string[]): number {
  const alvo = argumentos.find((arg) => !arg.startsWith("--") && !/^\d+$/.test(arg));
  const querJson = argumentos.includes("--json");
  const indicePorcoes = argumentos.indexOf("--porcoes");
  const porcoes = indicePorcoes >= 0 ? Number(argumentos[indicePorcoes + 1]) : null;
  if (!alvo) {
    console.error("uso: bin/ara491 scan <pasta|arquivo.json> [--porcoes N] [--json]");
    return 2;
  }
  if (porcoes !== null && (!Number.isFinite(porcoes) || porcoes <= 0 || porcoes > 1000)) {
    console.error("--porcoes precisa ser número maior que zero (e até 1000)");
    return 2;
  }
  let arquivos: string[];
  try {
    arquivos = coletarJson(alvo);
  } catch (e) {
    console.error(`não consegui ler ${alvo}: ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  if (arquivos.length === 0) {
    console.error(`nenhum .json de receita em ${alvo}`);
    return 2;
  }
  const resultados = arquivos.map(lerArquivoReceitas);
  const totalReceitas = resultados.reduce((soma, r) => soma + r.receitas.length, 0);
  const totalErros = resultados.reduce((soma, r) => soma + r.erros.length, 0);

  if (querJson) {
    console.log(JSON.stringify({
      arquivos: resultados.map((r) => ({
        caminho: r.caminho,
        receitas: r.receitas.map((receita) => porcoes
          ? { ...resumirReceita(escalarReceita(receita, porcoes)), ingredientes: escalarReceita(receita, porcoes).ingredientes.map(formatarIngrediente) }
          : resumirReceita(receita)),
        erros: r.erros,
      })),
      totalReceitas,
      totalErros,
    }, null, 2));
  } else {
    for (const resultado of resultados) {
      for (const receita of resultado.receitas) {
        const resumo = resumirReceita(receita);
        console.log(
          `✓ ${resultado.caminho} — ${resumo.titulo} (${resumo.categoria}): ${resumo.porcoes} porções, ` +
          `${resumo.ingredientes} ingredientes, ${resumo.etapas} etapas, ${formatarDuracao(resumo.tempoTotalMin)}`,
        );
        if (porcoes) {
          console.log(`  escalada para ${porcoes} porções:`);
          for (const ing of escalarReceita(receita, porcoes).ingredientes) {
            console.log(`    · ${formatarIngrediente(ing)}`);
          }
        }
      }
      for (const erro of resultado.erros) console.log(`✗ ${resultado.caminho} — ${erro}`);
    }
    console.log(`Total: ${totalReceitas} receita(s) válida(s) em ${resultados.length} arquivo(s), ${totalErros} erro(s).`);
  }
  return totalErros > 0 ? 1 : 0;
}

// ---------------------------------------------------------------------------
// lista / converter / timer
// ---------------------------------------------------------------------------

function comandoLista(argumentos: string[]): number {
  const pedidos = argumentos.length === 0
    ? [
        { receita: RECEITAS_EXEMPLO[0], porcoes: 18 },
        { receita: RECEITAS_EXEMPLO[1], porcoes: 20 },
        { receita: RECEITAS_EXEMPLO[2], porcoes: 8 },
      ]
    : [];
  for (const argumento of argumentos) {
    const [id, porcoesTexto] = argumento.split(":");
    const receita = receitaExemplo(id);
    if (!receita) {
      console.error(`ficha não encontrada: ${id} (embutidas: ${RECEITAS_EXEMPLO.map((r) => r.id).join(", ")})`);
      return 2;
    }
    const porcoes = porcoesTexto === undefined ? receita.porcoes : Number(porcoesTexto);
    if (!Number.isFinite(porcoes) || porcoes <= 0 || porcoes > 1000) {
      console.error(`porções inválidas em "${argumento}": use id:porções, ex. bolo-de-cenoura:18`);
      return 2;
    }
    pedidos.push({ receita, porcoes });
  }
  const itens = agregarLista(pedidos);
  console.log(`Lista de compras (${pedidos.map((p) => `${p.receita.titulo} × ${p.porcoes} porções`).join(" + ")}): ${itens.length} itens`);
  for (const item of itens) {
    console.log(`  ☐ ${item.exibicao} de ${item.nome}  (${item.origens.join(" + ")})`);
  }
  return 0;
}

function comandoConverter(argumentos: string[]): number {
  const [quantidadeTexto, deTexto, paraTexto, ...resto] = argumentos;
  const quantidade = Number((quantidadeTexto ?? "").replace(",", "."));
  const de = normalizarUnidade(deTexto);
  const para = normalizarUnidade(paraTexto);
  if (!quantidadeTexto || !Number.isFinite(quantidade) || quantidade < 0 || !de || !para) {
    console.error('uso: bin/ara491 converter <quantidade> <de> <para> [ingrediente…]  ex.: converter 1 xicara g farinha de trigo');
    return 2;
  }
  const ingrediente = resto.join(" ") || undefined;
  try {
    const resultado = converter(quantidade, de, para, ingrediente);
    const sinal = resultado.aproximado ? "≈" : "=";
    const deQue = ingrediente ? ` de ${ingrediente}` : "";
    console.log(
      `${formatarQuantidade(quantidade, de)} ${rotuloUnidade(quantidade, de)}${deQue} ${sinal} ` +
      `${formatarQuantidade(resultado.valor, para)} ${rotuloUnidade(resultado.valor, para)}  (${resultado.nota})`,
    );
    return 0;
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    return 1;
  }
}

function comandoTimer(argumentos: string[]): number {
  const receita = argumentos[0] ? receitaExemplo(argumentos[0]) : null;
  if (!receita) {
    console.error(`uso: bin/ara491 timer <id>  (embutidas: ${RECEITAS_EXEMPLO.map((r) => r.id).join(", ")})`);
    return 2;
  }
  const plano = planoTimer(receita);
  console.log(`Timer de ${receita.titulo}: total ${formatarDuracao(plano.totalMin)} (${plano.totalMin} min)`);
  for (const etapa of plano.etapas) {
    console.log(
      `  ${formatarDuracao(etapa.inicioMin).padStart(8)} → ${formatarDuracao(etapa.fimMin).padStart(8)}  ` +
      `${etapa.texto} — ${etapa.minutos} min`,
    );
  }
  return 0;
}

// ---------------------------------------------------------------------------

export function main(argumentos: string[]): number {
  const [comando, ...resto] = argumentos;
  switch (comando) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(AJUDA);
      return 0;
    case "--version":
    case "version":
      console.log(`ara491-receituario ${VERSAO}`);
      return 0;
    case "demo":
      if (resto.includes("--json")) console.log(JSON.stringify(montarDemo(), null, 2));
      else imprimirDemo();
      return 0;
    case "scan":
    case "analise":
      return comandoScan(resto);
    case "lista":
      return comandoLista(resto);
    case "converter":
      return comandoConverter(resto);
    case "timer":
      return comandoTimer(resto);
    case "grafico": {
      const svg = gerarGrafico();
      if (resto[0]) writeFileSync(resto[0], svg, "utf-8");
      else process.stdout.write(svg);
      return 0;
    }
    case "serve": {
      const porta = resto[0] === undefined ? PORTA_PADRAO : Number(resto[0]);
      if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
        console.error(`porta inválida: ${resto[0]} (use um inteiro de 1 a 65535; o padrão é ${PORTA_PADRAO})`);
        return 2;
      }
      servir(porta);
      return 0;
    }
    default:
      console.error(`comando desconhecido: ${comando}\n`);
      console.error(AJUDA);
      return 2;
  }
}

const executadoDireto = process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (executadoDireto) {
  process.exitCode = main(process.argv.slice(2));
}
