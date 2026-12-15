// Testes do servidor/API JSON em porta efêmera: 200/400/404/405,
// escala pela query, conversor, lista, timer, busca e validação.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as AddressInfo;
  base = `http://127.0.0.1:${endereco.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

async function json(caminho: string, opcoes?: RequestInit): Promise<{ status: number; dados: any }> {
  const resposta = await fetch(base + caminho, opcoes);
  return { status: resposta.status, dados: await resposta.json() };
}

function post(corpo: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  };
}

test("página do fichário é HTML offline, sem CDN", async () => {
  const resposta = await fetch(base + "/");
  assert.equal(resposta.status, 200);
  const html = await resposta.text();
  assert.ok(html.includes("Receituário"));
  assert.ok(html.includes("A ficha da vó, com a conta feita."));
  assert.ok(!/https?:\/\/(?!127\.0\.0\.1)/.test(html), "página não pode buscar nada fora");
  assert.ok(!html.includes("cdn"));
});

test("saúde e lista de fichas", async () => {
  const saude = await json("/api/saude");
  assert.equal(saude.status, 200);
  assert.equal(saude.dados.ok, true);
  assert.equal(saude.dados.porta, 4910);
  const receitas = await json("/api/receitas");
  assert.equal(receitas.dados.receitas.length, 3);
  assert.equal(receitas.dados.receitas[0].tempoTotalMin, 78);
});

test("receita escalada pela query", async () => {
  const { status, dados } = await json("/api/receitas/bolo-de-cenoura?porcoes=18");
  assert.equal(status, 200);
  assert.equal(dados.fator, 1.5);
  assert.equal(dados.porcoesOriginais, 12);
  assert.equal(dados.tempoTotalMin, 78);
  const farinha = dados.receita.ingredientes.find((i: any) => i.nome === "farinha de trigo");
  assert.equal(farinha.quantidade, 3.75);
  assert.ok(farinha.texto.startsWith("3 3/4 xícaras"));
  assert.ok(farinha.equivalencias.some((e: any) => e.unidade === "g" && e.aproximado));
});

test("receita inexistente é 404 e porção inválida é 400", async () => {
  assert.equal((await json("/api/receitas/sushi")).status, 404);
  assert.equal((await json("/api/receitas/bolo-de-cenoura?porcoes=0")).status, 400);
  assert.equal((await json("/api/receitas/bolo-de-cenoura?porcoes=abc")).status, 400);
  assert.equal((await json("/api/rota-que-nao-existe")).status, 404);
});

test("busca com e sem termo", async () => {
  const achou = await json("/api/busca?q=queijo");
  assert.equal(achou.status, 200);
  assert.deepEqual(achou.dados.receitas.map((r: any) => r.id), ["pao-de-queijo"]);
  assert.equal((await json("/api/busca")).status, 400);
});

test("timer da ficha", async () => {
  const { status, dados } = await json("/api/timer/feijao-carioca");
  assert.equal(status, 200);
  assert.equal(dados.totalMin, 522);
  assert.equal(dados.total, "8 h 42 min");
  assert.equal(dados.etapas[0].minutos, 480);
  assert.equal((await json("/api/timer/sushi")).status, 404);
});

test("conversor: exato, aproximado e erros 400", async () => {
  const aprox = await json("/api/converter", post({
    quantidade: 1, de: "xicara", para: "g", ingrediente: "farinha de trigo",
  }));
  assert.equal(aprox.status, 200);
  assert.equal(aprox.dados.valor, 124.8);
  assert.equal(aprox.dados.aproximado, true);
  const exato = await json("/api/converter", post({ quantidade: 1, de: "colher de sopa", para: "ml" }));
  assert.equal(exato.dados.valor, 15);
  assert.equal(exato.dados.aproximado, false);
  assert.equal((await json("/api/converter", post({ quantidade: 1, de: "xicara", para: "g" }))).status, 400);
  assert.equal((await json("/api/converter", post({ quantidade: -1, de: "ml", para: "l" }))).status, 400);
  assert.equal((await json("/api/converter", post({ quantidade: 1, de: "punhado", para: "g" }))).status, 400);
  assert.equal((await json("/api/converter", post("{json quebrado"))).status, 400);
});

test("lista agregada por id e por receita do usuário", async () => {
  const { status, dados } = await json("/api/lista", post({
    itens: [
      { id: "bolo-de-cenoura", porcoes: 18 },
      { id: "pao-de-queijo", porcoes: 20 },
      { id: "feijao-carioca", porcoes: 8 },
    ],
  }));
  assert.equal(status, 200);
  assert.equal(dados.totalItens, 19);
  const oleo = dados.itens.find((i: any) => i.nome === "óleo");
  assert.equal(oleo.quantidade, 510);

  const propria = await json("/api/lista", post({
    itens: [{
      receita: {
        titulo: "Vitamina de banana", porcoes: 2,
        ingredientes: [
          { nome: "banana", quantidade: 2, unidade: "unidade" },
          { nome: "leite", quantidade: 1, unidade: "xícara" },
        ],
        etapas: [{ texto: "Bater tudo", minutos: 3 }],
      },
      porcoes: 4,
    }],
  }));
  assert.equal(propria.status, 200);
  const leite = propria.dados.itens.find((i: any) => i.nome === "leite");
  assert.equal(leite.quantidade, 480);

  assert.equal((await json("/api/lista", post({ itens: [] }))).status, 400);
  assert.equal((await json("/api/lista", post({ itens: [{ id: "sushi" }] }))).status, 404);
  assert.equal((await json("/api/lista", post({ itens: [{ id: "bolo-de-cenoura", porcoes: 0 }] }))).status, 400);
});

test("validar receita do usuário", async () => {
  const boa = await json("/api/validar", post({
    receita: {
      titulo: "Arroz soltinho", porcoes: 4,
      ingredientes: [{ nome: "arroz", quantidade: 2, unidade: "xícara" }],
      etapas: [{ texto: "Refogar e cozinhar", minutos: 20 }],
    },
  }));
  assert.equal(boa.status, 200);
  assert.equal(boa.dados.ok, true);
  assert.equal(boa.dados.receita.id, "arroz-soltinho");

  const ruim = await json("/api/validar", post({ receita: { titulo: "", porcoes: 0 } }));
  assert.equal(ruim.status, 400);
  assert.equal(ruim.dados.ok, false);
  assert.ok(ruim.dados.erros.length >= 3);
});

test("método errado é 405 com Allow", async () => {
  const resposta = await fetch(base + "/api/receitas", { method: "POST", body: "{}" });
  assert.equal(resposta.status, 405);
  assert.equal(resposta.headers.get("allow"), "GET");
  const getEmPost = await fetch(base + "/api/converter");
  assert.equal(getEmPost.status, 405);
  assert.equal(getEmPost.headers.get("allow"), "POST");
});
