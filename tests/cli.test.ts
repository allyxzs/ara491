// Testes de CLI: demo determinística, scan do exemplo, lista,
// conversor, timer, gráfico byte a byte e códigos de saída.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RAIZ = new URL("..", import.meta.url).pathname;
const BIN = join(RAIZ, "bin/ara491");

function rodar(...argumentos: string[]): { status: number; stdout: string; stderr: string } {
  const resultado = spawnSync(BIN, argumentos, { cwd: RAIZ, encoding: "utf-8" });
  return { status: resultado.status ?? -1, stdout: resultado.stdout, stderr: resultado.stderr };
}

test("demo traz os valores-âncora", () => {
  const { status, stdout } = rodar("demo");
  assert.equal(status, 0);
  for (const trecho of [
    "A ficha da vó, com a conta feita.",
    "de 12 para 18 porções (× 1,5)",
    "3 3/4 xícaras de farinha de trigo",
    "1 xícara de farinha de trigo ≈ 124,8 g",
    "1 xícara de açúcar ≈ 204 g",
    "1 colher de sopa = 15 ml",
    "19 itens",
    "510 ml de óleo",
    "420 ml de leite",
    "8 unidades de ovos",
    "total 1 h 18 min = 78 min",
  ]) {
    assert.ok(stdout.includes(trecho), `demo sem "${trecho}"`);
  }
});

test("demo --json é determinística e estruturada", () => {
  const a = rodar("demo", "--json");
  const b = rodar("demo", "--json");
  assert.equal(a.stdout, b.stdout);
  const demo = JSON.parse(a.stdout);
  assert.equal(demo.receitas.length, 3);
  assert.equal(demo.escala.fator, 1.5);
  assert.equal(demo.lista.totalItens, 19);
  assert.equal(demo.timer.totalMin, 78);
  const oleo = demo.lista.itens.find((i: { nome: string }) => i.nome === "óleo");
  assert.equal(oleo.quantidade, 510);
  assert.equal(oleo.origens.length, 3);
});

test("scan da pasta exemplo valida as 3 fichas", () => {
  const { status, stdout } = rodar("scan", "exemplo");
  assert.equal(status, 0);
  assert.ok(stdout.includes("3 receita(s) válida(s) em 3 arquivo(s), 0 erro(s)"));
  assert.ok(stdout.includes("Bolo de cenoura com cobertura"));
});

test("scan --porcoes escala e --json estrutura", () => {
  const escalado = rodar("scan", "exemplo/bolo-de-cenoura.json", "--porcoes", "18");
  assert.equal(escalado.status, 0);
  assert.ok(escalado.stdout.includes("3 3/4 xícaras de farinha de trigo"));
  const json = rodar("scan", "exemplo", "--json");
  const dados = JSON.parse(json.stdout);
  assert.equal(dados.totalReceitas, 3);
  assert.equal(dados.totalErros, 0);
});

test("scan de receita inválida sai com código 1", () => {
  const pasta = mkdtempSync(join(tmpdir(), "ara491-scan-"));
  try {
    writeFileSync(join(pasta, "ruim.json"), JSON.stringify({
      titulo: "Bolo sem porção",
      ingredientes: [{ nome: "farinha", quantidade: 1, unidade: "punhado" }],
      etapas: [],
    }));
    const { status, stdout } = rodar("scan", pasta);
    assert.equal(status, 1);
    assert.ok(stdout.includes("punhado"));
    assert.ok(stdout.includes("porcoes"));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});

test("scan de caminho inexistente sai com código 2", () => {
  assert.equal(rodar("scan", "nao-existe-491").status, 2);
  assert.equal(rodar("scan").status, 2);
});

test("lista, converter e timer pela CLI", () => {
  const lista = rodar("lista", "bolo-de-cenoura:18", "pao-de-queijo:20");
  assert.equal(lista.status, 0);
  assert.ok(lista.stdout.includes("8 unidades de ovos"));
  assert.equal(rodar("lista", "sushi:2").status, 2);

  const conv = rodar("converter", "1", "xicara", "g", "farinha", "de", "trigo");
  assert.equal(conv.status, 0);
  assert.ok(conv.stdout.includes("≈ 124,8 g"));
  const convExata = rodar("converter", "2", "colher de sopa", "ml");
  assert.ok(convExata.stdout.includes("= 30 ml"));
  assert.equal(rodar("converter", "1", "xicara", "g", "cenoura").status, 1);
  assert.equal(rodar("converter", "1", "punhado", "g").status, 2);

  const timer = rodar("timer", "bolo-de-cenoura");
  assert.equal(timer.status, 0);
  assert.ok(timer.stdout.includes("total 1 h 18 min (78 min)"));
  assert.ok(timer.stdout.includes("Assar em forma untada"));
  assert.equal(rodar("timer", "sushi").status, 2);
});

test("grafico confere byte a byte com assets/grafico.svg", () => {
  const gerado = execFileSync(BIN, ["grafico"], { cwd: RAIZ, encoding: "utf-8" });
  const arquivo = readFileSync(join(RAIZ, "assets/grafico.svg"), "utf-8");
  assert.equal(gerado, arquivo);
  assert.ok(gerado.includes("total 1 h 18 min (78 min)"));
});

test("help, versão e comando desconhecido", () => {
  const help = rodar("help");
  assert.equal(help.status, 0);
  assert.ok(help.stdout.includes("127.0.0.1:4910"));
  assert.ok(rodar("--version").stdout.includes("1.0.0"));
  assert.equal(rodar("voar").status, 2);
});
