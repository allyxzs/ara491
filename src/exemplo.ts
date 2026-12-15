// exemplo.ts — as três fichas embutidas do Receituário.
//
// São as mesmas receitas da pasta exemplo/ em JSON (o teste de CLI
// confere que as duas cópias não divergem). Servem para a demo, para o
// gráfico e para quem abre a interface pela primeira vez — receita de
// verdade do usuário mora nos arquivos JSON dele, na máquina dele.

import type { Receita } from "./receituario.ts";

export const RECEITAS_EXEMPLO: Receita[] = [
  {
    id: "bolo-de-cenoura",
    titulo: "Bolo de cenoura com cobertura",
    categoria: "Doces",
    porcoes: 12,
    ingredientes: [
      { nome: "cenoura", quantidade: 3, unidade: "unidade", nota: "médias, sem casca" },
      { nome: "ovos", quantidade: 4, unidade: "unidade" },
      { nome: "óleo", quantidade: 1, unidade: "xicara" },
      { nome: "açúcar", quantidade: 2, unidade: "xicara" },
      { nome: "farinha de trigo", quantidade: 2.5, unidade: "xicara", nota: "peneirada" },
      { nome: "fermento em pó", quantidade: 1, unidade: "colher_sopa" },
      { nome: "chocolate em pó", quantidade: 0.5, unidade: "xicara", nota: "para a cobertura" },
      { nome: "manteiga", quantidade: 2, unidade: "colher_sopa", nota: "para a cobertura" },
      { nome: "leite", quantidade: 0.5, unidade: "xicara", nota: "para a cobertura" },
      { nome: "sal", quantidade: 1, unidade: "pitada" },
    ],
    etapas: [
      { texto: "Bater cenoura, ovos, óleo e açúcar no liquidificador", minutos: 10 },
      { texto: "Misturar a farinha e o fermento à mão, sem bater", minutos: 5 },
      { texto: "Assar em forma untada a 180 °C", minutos: 40 },
      { texto: "Ferver a cobertura até engrossar e despejar quente", minutos: 8 },
      { texto: "Esfriar antes de cortar (se aguentar)", minutos: 15 },
    ],
  },
  {
    id: "pao-de-queijo",
    titulo: "Pão de queijo mineiro",
    categoria: "Mineira",
    porcoes: 20,
    ingredientes: [
      { nome: "polvilho azedo", quantidade: 500, unidade: "g" },
      { nome: "leite", quantidade: 1, unidade: "xicara" },
      { nome: "óleo", quantidade: 0.5, unidade: "xicara" },
      { nome: "ovos", quantidade: 2, unidade: "unidade" },
      { nome: "queijo minas curado ralado", quantidade: 300, unidade: "g" },
      { nome: "sal", quantidade: 1, unidade: "colher_cha" },
    ],
    etapas: [
      { texto: "Ferver leite, óleo e sal", minutos: 5 },
      { texto: "Escaldar o polvilho e esperar amornar", minutos: 10 },
      { texto: "Sovar com ovos e queijo até desgrudar da tigela", minutos: 8 },
      { texto: "Modelar bolinhas com a mão untada", minutos: 12 },
      { texto: "Assar a 200 °C até dourar por baixo", minutos: 25 },
    ],
  },
  {
    id: "feijao-carioca",
    titulo: "Feijão carioca de panela",
    categoria: "Panela",
    porcoes: 8,
    ingredientes: [
      { nome: "feijão carioca", quantidade: 500, unidade: "g", nota: "cru, escolhido" },
      { nome: "água", quantidade: 1.5, unidade: "l" },
      { nome: "alho", quantidade: 4, unidade: "dente", nota: "amassado" },
      { nome: "cebola", quantidade: 1, unidade: "unidade", nota: "picada" },
      { nome: "óleo", quantidade: 2, unidade: "colher_sopa" },
      { nome: "louro", quantidade: 2, unidade: "folha" },
      { nome: "sal", quantidade: 1, unidade: "colher_cha" },
      { nome: "cheiro-verde", quantidade: 0.5, unidade: "xicara", nota: "picado, no fim" },
    ],
    etapas: [
      { texto: "Deixar o feijão de molho (trocar a água depois)", minutos: 480 },
      { texto: "Cozinhar na pressão com o louro", minutos: 25 },
      { texto: "Refogar alho e cebola no óleo e juntar ao feijão", minutos: 7 },
      { texto: "Apurar o caldo amassando alguns grãos", minutos: 10 },
    ],
  },
];

export function receitaExemplo(id: string): Receita | null {
  return RECEITAS_EXEMPLO.find((receita) => receita.id === id) ?? null;
}
