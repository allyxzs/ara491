// Testes do núcleo: escala, conversão, densidades, lista, timer,
// validação e formatação — com os valores-âncora da demo conferidos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RECEITAS_EXEMPLO } from "../src/exemplo.ts";
import {
  agregarLista,
  buscarReceitas,
  converter,
  densidadeDe,
  equivalencias,
  escalarReceita,
  formatarDuracao,
  formatarIngrediente,
  formatarQuantidade,
  normalizarUnidade,
  planoTimer,
  resumirReceita,
  validarReceita,
} from "../src/receituario.ts";

const [bolo, pao, feijao] = RECEITAS_EXEMPLO;

test("fichas embutidas: resumos e tempos totais", () => {
  assert.deepEqual(RECEITAS_EXEMPLO.map((r) => r.id),
    ["bolo-de-cenoura", "pao-de-queijo", "feijao-carioca"]);
  assert.equal(resumirReceita(bolo).tempoTotalMin, 78);
  assert.equal(resumirReceita(pao).tempoTotalMin, 60);
  assert.equal(resumirReceita(feijao).tempoTotalMin, 522);
  assert.equal(resumirReceita(bolo).ingredientes, 10);
});

test("escala 12→18 do bolo (× 1,5) com frações de ficha", () => {
  const escalado = escalarReceita(bolo, 18);
  assert.equal(escalado.porcoes, 18);
  const porNome = new Map(escalado.ingredientes.map((i) => [i.nome, i]));
  assert.equal(porNome.get("farinha de trigo")?.quantidade, 3.75);
  assert.equal(porNome.get("ovos")?.quantidade, 6);
  assert.equal(porNome.get("açúcar")?.quantidade, 3);
  assert.equal(formatarIngrediente(porNome.get("farinha de trigo")!),
    "3 3/4 xícaras de farinha de trigo (peneirada)");
  assert.equal(formatarIngrediente(porNome.get("óleo")!), "1 1/2 xícara de óleo");
  assert.equal(formatarIngrediente(porNome.get("chocolate em pó")!),
    "3/4 xícara de chocolate em pó (para a cobertura)");
  // A ficha original não é alterada.
  assert.equal(bolo.porcoes, 12);
  assert.equal(bolo.ingredientes[4].quantidade, 2.5);
});

test("escala rejeita porções absurdas", () => {
  assert.throws(() => escalarReceita(bolo, 0), /porções alvo/);
  assert.throws(() => escalarReceita(bolo, -3), /porções alvo/);
  assert.throws(() => escalarReceita(bolo, 1001), /porções alvo/);
  assert.throws(() => escalarReceita(bolo, Number.NaN), /porções alvo/);
});

test("conversões exatas de volume e massa", () => {
  assert.equal(converter(1, "xicara", "ml").valor, 240);
  assert.equal(converter(1, "colher_sopa", "ml").valor, 15);
  assert.equal(converter(1, "colher_cha", "ml").valor, 5);
  assert.equal(converter(1, "xicara", "colher_sopa").valor, 16);
  assert.equal(converter(1.5, "l", "ml").valor, 1500);
  assert.equal(converter(0.5, "kg", "g").valor, 500);
  assert.equal(converter(1, "xicara", "ml").aproximado, false);
  assert.equal(converter(2, "xicara", "xicara").valor, 2);
});

test("conversões volume↔massa usam densidade aproximada rotulada", () => {
  const farinha = converter(1, "xicara", "g", "farinha de trigo");
  assert.equal(farinha.valor, 124.8);
  assert.equal(farinha.aproximado, true);
  assert.match(farinha.nota, /aproximado/);
  assert.equal(converter(1, "xicara", "g", "açúcar").valor, 204);
  assert.equal(converter(2.5, "xicara", "g", "farinha de trigo").valor, 312);
  assert.equal(converter(500, "g", "xicara", "polvilho azedo").valor, 3.7879);
  assert.equal(converter(1, "xicara", "g", "leite").valor, 247.2);
});

test("conversão impossível explica o porquê", () => {
  assert.throws(() => converter(1, "xicara", "g"), /pede o ingrediente/);
  assert.throws(() => converter(1, "xicara", "g", "cenoura"), /sem densidade conhecida/);
  assert.throws(() => converter(3, "unidade", "g", "ovos"), /contagem não vira medida/);
  assert.throws(() => converter(-1, "ml", "l"), /maior ou igual a zero/);
});

test("densidade: chave mais específica vence", () => {
  assert.equal(densidadeDe("farinha de trigo peneirada")?.gPorMl, 0.52);
  assert.equal(densidadeDe("açúcar mascavo")?.gPorMl, 0.8);
  assert.equal(densidadeDe("queijo minas curado ralado")?.gPorMl, 0.45);
  assert.equal(densidadeDe("cenoura"), null);
});

test("equivalências de ingrediente", () => {
  const farinha = equivalencias({ nome: "farinha de trigo", quantidade: 2.5, unidade: "xicara" });
  assert.deepEqual(farinha.map((e) => [e.valor, e.unidade, e.aproximado]),
    [[600, "ml", false], [312, "g", true]]);
  const polvilho = equivalencias({ nome: "polvilho azedo", quantidade: 500, unidade: "g" });
  assert.equal(polvilho.length, 1);
  assert.equal(polvilho[0].unidade, "xicara");
  assert.deepEqual(equivalencias({ nome: "ovos", quantidade: 4, unidade: "unidade" }), []);
});

test("lista de compras da demo: 19 itens agregados", () => {
  const lista = agregarLista([
    { receita: bolo, porcoes: 18 },
    { receita: pao, porcoes: 20 },
    { receita: feijao, porcoes: 8 },
  ]);
  assert.equal(lista.length, 19);
  const porNome = new Map(lista.map((i) => [`${i.nome}|${i.unidade}`, i]));
  // Líquidos de compra somam em ml, exatos.
  assert.equal(porNome.get("óleo|ml")?.quantidade, 510);
  assert.equal(porNome.get("óleo|ml")?.aproximado, false);
  assert.equal(porNome.get("óleo|ml")?.origens.length, 3);
  assert.equal(porNome.get("leite|ml")?.quantidade, 420);
  assert.equal(porNome.get("água|ml")?.exibicao, "1,5 litros");
  // Secos em xícara somam em gramas aproximados.
  assert.equal(porNome.get("farinha de trigo|g")?.quantidade, 468);
  assert.equal(porNome.get("farinha de trigo|g")?.exibicao, "≈ 468 g");
  assert.equal(porNome.get("açúcar|g")?.quantidade, 612);
  // Contagem soma na própria unidade; sal aparece em g e em pitada.
  assert.equal(porNome.get("ovos|unidade")?.quantidade, 8);
  assert.equal(porNome.get("sal|g")?.quantidade, 12);
  assert.equal(porNome.get("sal|pitada")?.quantidade, 1.5);
  assert.equal(porNome.get("alho|dente")?.quantidade, 4);
});

test("lista exibe kg quando passa de um quilo", () => {
  const lista = agregarLista([{ receita: feijao, porcoes: 16 }]);
  const feijaoItem = lista.find((i) => i.nome === "feijão carioca");
  assert.equal(feijaoItem?.quantidade, 1000);
  assert.equal(feijaoItem?.exibicao, "1 kg");
});

test("plano de timer acumula início e fim", () => {
  const plano = planoTimer(bolo);
  assert.equal(plano.totalMin, 78);
  assert.deepEqual(plano.etapas.map((e) => [e.inicioMin, e.fimMin]),
    [[0, 10], [10, 15], [15, 55], [55, 63], [63, 78]]);
});

test("formatação de duração e quantidade em pt-BR", () => {
  assert.equal(formatarDuracao(0), "0 min");
  assert.equal(formatarDuracao(40), "40 min");
  assert.equal(formatarDuracao(78), "1 h 18 min");
  assert.equal(formatarDuracao(522), "8 h 42 min");
  assert.equal(formatarDuracao(0.5), "30 s");
  assert.equal(formatarQuantidade(3.75, "xicara"), "3 3/4");
  assert.equal(formatarQuantidade(0.5, "xicara"), "1/2");
  assert.equal(formatarQuantidade(124.8, "g"), "124,8");
  assert.equal(formatarQuantidade(20.25, "g"), "20,25");
  assert.equal(formatarQuantidade(6, "unidade"), "6");
});

test("aliases de unidade em português", () => {
  assert.equal(normalizarUnidade("xícara"), "xicara");
  assert.equal(normalizarUnidade("Colheres de Sopa"), "colher_sopa");
  assert.equal(normalizarUnidade("colher de chá"), "colher_cha");
  assert.equal(normalizarUnidade("litros"), "l");
  assert.equal(normalizarUnidade("gramas"), "g");
  assert.equal(normalizarUnidade("xicara"), "xicara");
  assert.equal(normalizarUnidade("punhado"), null);
  assert.equal(normalizarUnidade(42), null);
});

test("validação aceita receita do usuário com aliases", () => {
  const validacao = validarReceita({
    titulo: "Sopa de abóbora",
    porcoes: 4,
    ingredientes: [
      { nome: "abóbora", quantidade: 800, unidade: "g" },
      { nome: "água", quantidade: 1, unidade: "litro" },
      { nome: "sal", quantidade: 1, unidade: "colher de chá" },
    ],
    etapas: ["Cozinhar tudo", { texto: "Bater no liquidificador", minutos: 5 }],
  });
  assert.deepEqual(validacao.erros, []);
  assert.equal(validacao.receita?.id, "sopa-de-abobora");
  assert.equal(validacao.receita?.categoria, "Sem categoria");
  assert.equal(validacao.receita?.ingredientes[1].unidade, "l");
  assert.equal(validacao.receita?.etapas[0].minutos, 0);
});

test("validação aponta cada erro sem derrubar o resto", () => {
  const validacao = validarReceita({
    titulo: "",
    porcoes: 0,
    ingredientes: [
      { nome: "farinha", quantidade: -1, unidade: "punhado" },
      { nome: "", quantidade: 1, unidade: "g" },
    ],
    etapas: [],
  });
  assert.equal(validacao.receita, null);
  assert.ok(validacao.erros.length >= 6, validacao.erros.join("; "));
  assert.ok(validacao.erros.some((e) => e.includes("titulo")));
  assert.ok(validacao.erros.some((e) => e.includes("punhado")));
  assert.equal(validarReceita("não é objeto").receita, null);
  assert.equal(validarReceita(null).receita, null);
});

test("busca ignora acento e casa ingrediente", () => {
  assert.deepEqual(buscarReceitas(RECEITAS_EXEMPLO, "cenoura").map((r) => r.id), ["bolo-de-cenoura"]);
  assert.deepEqual(buscarReceitas(RECEITAS_EXEMPLO, "FEIJAO").map((r) => r.id), ["feijao-carioca"]);
  assert.deepEqual(buscarReceitas(RECEITAS_EXEMPLO, "queijo").map((r) => r.id), ["pao-de-queijo"]);
  assert.equal(buscarReceitas(RECEITAS_EXEMPLO, "óleo").length, 3);
  assert.equal(buscarReceitas(RECEITAS_EXEMPLO, "").length, 3);
  assert.equal(buscarReceitas(RECEITAS_EXEMPLO, "sushi").length, 0);
});

test("pasta exemplo/ espelha as fichas embutidas", () => {
  for (const receita of RECEITAS_EXEMPLO) {
    const arquivo = new URL(`../exemplo/${receita.id}.json`, import.meta.url);
    const dados = JSON.parse(readFileSync(arquivo, "utf-8"));
    assert.deepEqual(dados, receita);
    assert.deepEqual(validarReceita(dados).receita, receita);
  }
});
