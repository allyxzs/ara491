// grafico.ts — assets/grafico.svg gerado pelo próprio código.
//
// Uma ficha pautada com o tempo de cada etapa do bolo de cenoura da
// demo, manchas de farinha e as conversões-âncora anotadas no rodapé.
// Determinístico byte a byte: sem relógio, sem aleatório — o CI gera de
// novo e compara com o arquivo do repositório.

import { RECEITAS_EXEMPLO } from "./exemplo.ts";
import { converter, formatarDuracao, formatarNumero, planoTimer } from "./receituario.ts";

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function gerarGrafico(): string {
  const bolo = RECEITAS_EXEMPLO[0];
  const plano = planoTimer(bolo);
  const maior = Math.max(...plano.etapas.map((etapa) => etapa.minutos));
  const x0 = 330;
  const larguraMax = 380;
  const y0 = 168;
  const passo = 44;

  const pautas: string[] = [];
  for (let y = 120; y <= 428; y += 22) {
    pautas.push(`  <line x1="56" y1="${y}" x2="764" y2="${y}" stroke="#b9c8dd" stroke-width="1"/>`);
  }

  const barras = plano.etapas.map((etapa, indice) => {
    const y = y0 + indice * passo;
    const largura = Math.max(14, Math.round((etapa.minutos / maior) * larguraMax));
    const rotulo = etapa.texto.length > 30 ? `${etapa.texto.slice(0, 29)}…` : etapa.texto;
    return [
      `  <text x="84" y="${y + 16}" class="etapa">${escapar(rotulo)}</text>`,
      `  <rect x="${x0}" y="${y}" width="${largura}" height="20" rx="3" fill="#c96f2e" opacity="${(0.55 + indice * 0.1).toFixed(2)}"/>`,
      `  <text x="${x0 + largura + 10}" y="${y + 16}" class="valor">${etapa.minutos} min</text>`,
    ].join("\n");
  }).join("\n");

  const farinha = converter(1, "xicara", "g", "farinha de trigo");
  const acucar = converter(1, "xicara", "g", "açúcar");
  const oleo = converter(1, "colher_sopa", "ml");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460" role="img" aria-label="ARA 491 Receituário: ficha pautada com o tempo das etapas do bolo de cenoura, total ${plano.totalMin} minutos">
  <rect width="820" height="460" fill="#8a5a33"/>
  <rect x="0" y="112" width="820" height="4" fill="#7a4e2a"/>
  <rect x="0" y="300" width="820" height="4" fill="#7a4e2a"/>
  <rect x="40" y="26" width="740" height="408" rx="6" fill="#fdf6e3"/>
  <rect x="40" y="26" width="740" height="408" rx="6" fill="none" stroke="#e3d3ae" stroke-width="2"/>
${pautas.join("\n")}
  <line x1="76" y1="26" x2="76" y2="434" stroke="#d98a8a" stroke-width="2"/>
  <circle cx="58" cy="86" r="9" fill="#efe3c2" stroke="#c9b586" stroke-width="2"/>
  <circle cx="58" cy="230" r="9" fill="#efe3c2" stroke="#c9b586" stroke-width="2"/>
  <circle cx="58" cy="374" r="9" fill="#efe3c2" stroke="#c9b586" stroke-width="2"/>
  <g fill="#ffffff" opacity="0.55">
    <ellipse cx="700" cy="70" rx="52" ry="20"/>
    <ellipse cx="660" cy="92" rx="34" ry="14"/>
    <ellipse cx="150" cy="414" rx="44" ry="13"/>
    <circle cx="724" cy="118" r="5"/>
    <circle cx="688" cy="132" r="3"/>
    <circle cx="120" cy="392" r="4"/>
  </g>
  <g transform="rotate(18 742 44)" fill="none" stroke="#9aa3ad" stroke-width="4">
    <rect x="730" y="14" width="24" height="62" rx="12"/>
    <rect x="738" y="26" width="10" height="38" rx="5"/>
  </g>
  <style>
    .titulo { font: italic 700 30px Georgia, 'Times New Roman', serif; fill: #4a3421; }
    .subtitulo { font: italic 16px Georgia, serif; fill: #7a5c3e; }
    .etapa { font: italic 15px Georgia, serif; fill: #4a3421; }
    .valor { font: 700 15px Georgia, serif; fill: #8a4b1d; }
    .rodape { font: italic 14.5px Georgia, serif; fill: #7a5c3e; }
  </style>
  <text x="96" y="76" class="titulo">Bolo de cenoura — tempo de cada etapa</text>
  <text x="96" y="104" class="subtitulo">ficha da demo · ${bolo.porcoes} porções · total ${formatarDuracao(plano.totalMin)} (${plano.totalMin} min) contando o esfriar</text>
${barras}
  <text x="84" y="420" class="rodape">na margem: 1 xíc. de farinha ≈ ${formatarNumero(farinha.valor, 0)} g · 1 xíc. de açúcar ≈ ${formatarNumero(acucar.valor, 0)} g · 1 colher de sopa = ${formatarNumero(oleo.valor, 0)} ml</text>
</svg>
`;
}
