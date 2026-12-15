// receituario.ts — núcleo do ARA 491 Receituário.
//
// Receitas locais em JSON: escala de porções, conversão de medidas de
// cozinha (xícara/colher/ml/g), lista de compras agregada e plano de
// timer por etapa. Tudo puro e determinístico: nada de relógio, nada de
// rede, nada de disco aqui dentro.
//
// Conversões de volume e massa são exatas pelas definições adotadas
// (xícara = 240 ml, colher de sopa = 15 ml, colher de chá = 5 ml).
// Conversão entre volume e massa usa densidades APROXIMADAS de cozinha,
// sempre rotuladas como aproximação no resultado — farinha assentada,
// açúcar cristal e queijo ralado variam de verdade na xícara.

export type Unidade =
  | "xicara"
  | "colher_sopa"
  | "colher_cha"
  | "ml"
  | "l"
  | "g"
  | "kg"
  | "unidade"
  | "pitada"
  | "dente"
  | "fatia"
  | "folha";

export type TipoMedida = "volume" | "massa" | "contagem";

export interface Ingrediente {
  nome: string;
  quantidade: number;
  unidade: Unidade;
  nota?: string;
}

export interface Etapa {
  texto: string;
  minutos: number;
}

export interface Receita {
  id: string;
  titulo: string;
  categoria: string;
  porcoes: number;
  ingredientes: Ingrediente[];
  etapas: Etapa[];
}

export interface InfoUnidade {
  singular: string;
  plural: string;
  tipo: TipoMedida;
  /** ml por unidade (volume) ou g por unidade (massa); 1 na contagem. */
  base: number;
}

export const UNIDADES: Record<Unidade, InfoUnidade> = {
  xicara: { singular: "xícara", plural: "xícaras", tipo: "volume", base: 240 },
  colher_sopa: { singular: "colher de sopa", plural: "colheres de sopa", tipo: "volume", base: 15 },
  colher_cha: { singular: "colher de chá", plural: "colheres de chá", tipo: "volume", base: 5 },
  ml: { singular: "ml", plural: "ml", tipo: "volume", base: 1 },
  l: { singular: "litro", plural: "litros", tipo: "volume", base: 1000 },
  g: { singular: "g", plural: "g", tipo: "massa", base: 1 },
  kg: { singular: "kg", plural: "kg", tipo: "massa", base: 1000 },
  unidade: { singular: "unidade", plural: "unidades", tipo: "contagem", base: 1 },
  pitada: { singular: "pitada", plural: "pitadas", tipo: "contagem", base: 1 },
  dente: { singular: "dente", plural: "dentes", tipo: "contagem", base: 1 },
  fatia: { singular: "fatia", plural: "fatias", tipo: "contagem", base: 1 },
  folha: { singular: "folha", plural: "folhas", tipo: "contagem", base: 1 },
};

const ALIASES: Record<string, Unidade> = {
  "xicara": "xicara", "xicaras": "xicara", "xic": "xicara",
  "colher de sopa": "colher_sopa", "colheres de sopa": "colher_sopa",
  "colher sopa": "colher_sopa", "cs": "colher_sopa",
  "colher de cha": "colher_cha", "colheres de cha": "colher_cha",
  "colher cha": "colher_cha", "cc": "colher_cha",
  "ml": "ml", "mililitro": "ml", "mililitros": "ml",
  "l": "l", "litro": "l", "litros": "l",
  "g": "g", "grama": "g", "gramas": "g",
  "kg": "kg", "quilo": "kg", "quilos": "kg",
  "unidade": "unidade", "unidades": "unidade", "un": "unidade",
  "pitada": "pitada", "pitadas": "pitada",
  "dente": "dente", "dentes": "dente",
  "fatia": "fatia", "fatias": "fatia",
  "folha": "folha", "folhas": "folha",
};

/** Minúsculas, sem acento, espaços colapsados: "Açúcar  Cristal" → "acucar cristal". */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizarUnidade(texto: unknown): Unidade | null {
  if (typeof texto !== "string") return null;
  return ALIASES[normalizarTexto(texto)] ?? null;
}

export function slug(texto: string): string {
  return normalizarTexto(texto).replace(/[^a-z0-9 ]/g, "").replace(/ /g, "-") || "receita";
}

export function arredondar(valor: number, casas = 4): number {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

// ---------------------------------------------------------------------------
// Densidades aproximadas (g/ml) para cruzar volume ↔ massa.
// Valores de referência de cozinha doméstica; a xícara real varia com o
// modo de encher, por isso todo resultado que usa isto sai rotulado.
// ---------------------------------------------------------------------------

export interface Densidade {
  chaves: string[];
  gPorMl: number;
  rotulo: string;
}

export const DENSIDADES: Densidade[] = [
  { chaves: ["farinha de trigo"], gPorMl: 0.52, rotulo: "farinha de trigo solta, sem apertar" },
  { chaves: ["acucar cristal"], gPorMl: 0.85, rotulo: "açúcar cristal" },
  { chaves: ["acucar mascavo"], gPorMl: 0.8, rotulo: "açúcar mascavo apertado" },
  { chaves: ["acucar"], gPorMl: 0.85, rotulo: "açúcar" },
  { chaves: ["chocolate em po", "cacau"], gPorMl: 0.5, rotulo: "chocolate/cacau em pó" },
  { chaves: ["fermento em po", "fermento"], gPorMl: 0.9, rotulo: "fermento em pó" },
  { chaves: ["amido de milho", "maisena"], gPorMl: 0.55, rotulo: "amido de milho" },
  { chaves: ["polvilho"], gPorMl: 0.55, rotulo: "polvilho" },
  { chaves: ["fuba"], gPorMl: 0.6, rotulo: "fubá" },
  { chaves: ["aveia"], gPorMl: 0.4, rotulo: "aveia em flocos" },
  { chaves: ["cafe em po", "cafe"], gPorMl: 0.4, rotulo: "café em pó" },
  { chaves: ["arroz"], gPorMl: 0.85, rotulo: "arroz cru" },
  { chaves: ["feijao"], gPorMl: 0.8, rotulo: "feijão cru" },
  { chaves: ["queijo ralado", "queijo minas", "queijo"], gPorMl: 0.45, rotulo: "queijo ralado solto" },
  { chaves: ["cheiro verde", "salsinha", "coentro"], gPorMl: 0.3, rotulo: "cheiro-verde picado" },
  { chaves: ["sal"], gPorMl: 1.2, rotulo: "sal fino" },
  { chaves: ["oleo"], gPorMl: 0.92, rotulo: "óleo" },
  { chaves: ["azeite"], gPorMl: 0.91, rotulo: "azeite" },
  { chaves: ["manteiga"], gPorMl: 0.96, rotulo: "manteiga" },
  { chaves: ["leite"], gPorMl: 1.03, rotulo: "leite" },
  { chaves: ["agua"], gPorMl: 1.0, rotulo: "água" },
  { chaves: ["mel"], gPorMl: 1.42, rotulo: "mel" },
  { chaves: ["farinha"], gPorMl: 0.52, rotulo: "farinha (genérica)" },
];

/** Densidade aproximada do ingrediente, ou null se não conhecemos. */
export function densidadeDe(nomeIngrediente: string): Densidade | null {
  const nome = normalizarTexto(nomeIngrediente);
  let melhor: Densidade | null = null;
  let melhorTamanho = -1;
  for (const densidade of DENSIDADES) {
    for (const chave of densidade.chaves) {
      if (nome.includes(chave) && chave.length > melhorTamanho) {
        melhor = densidade;
        melhorTamanho = chave.length;
      }
    }
  }
  return melhor;
}

// ---------------------------------------------------------------------------
// Conversão de medidas
// ---------------------------------------------------------------------------

export interface Conversao {
  valor: number;
  de: Unidade;
  para: Unidade;
  /** true quando a densidade aproximada entrou na conta. */
  aproximado: boolean;
  nota: string;
}

export function converter(
  quantidade: number,
  de: Unidade,
  para: Unidade,
  ingrediente?: string,
): Conversao {
  if (!Number.isFinite(quantidade) || quantidade < 0) {
    throw new Error("quantidade precisa ser um número maior ou igual a zero");
  }
  const infoDe = UNIDADES[de];
  const infoPara = UNIDADES[para];
  if (de === para) {
    return { valor: arredondar(quantidade), de, para, aproximado: false, nota: "mesma unidade" };
  }
  if (infoDe.tipo === "contagem" || infoPara.tipo === "contagem") {
    throw new Error(
      `não dá para converter ${infoDe.singular} em ${infoPara.singular}: contagem não vira medida`,
    );
  }
  if (infoDe.tipo === infoPara.tipo) {
    const valor = (quantidade * infoDe.base) / infoPara.base;
    const base = infoDe.tipo === "volume" ? "ml" : "g";
    return {
      valor: arredondar(valor), de, para, aproximado: false,
      nota: `exato pela definição (1 ${infoDe.singular} = ${infoDe.base} ${base})`,
    };
  }
  // Volume ↔ massa: só com densidade conhecida do ingrediente.
  if (!ingrediente) {
    throw new Error(
      "converter volume em massa (ou o contrário) pede o ingrediente, para usar a densidade aproximada dele",
    );
  }
  const densidade = densidadeDe(ingrediente);
  if (!densidade) {
    throw new Error(
      `sem densidade conhecida para "${ingrediente}": pese na balança em vez de chutar a xícara`,
    );
  }
  const valor = infoDe.tipo === "volume"
    ? (quantidade * infoDe.base * densidade.gPorMl) / infoPara.base
    : (quantidade * infoDe.base) / densidade.gPorMl / infoPara.base;
  return {
    valor: arredondar(valor), de, para, aproximado: true,
    nota: `aproximado: densidade de ${densidade.rotulo} ≈ ${formatarNumero(densidade.gPorMl, 2)} g/ml`,
  };
}

export interface Equivalencia {
  rotulo: string;
  valor: number;
  unidade: Unidade;
  aproximado: boolean;
}

/** Equivalências úteis de um ingrediente: ml/g/xícara, o que fizer sentido. */
export function equivalencias(ingrediente: Ingrediente): Equivalencia[] {
  const info = UNIDADES[ingrediente.unidade];
  const saida: Equivalencia[] = [];
  if (info.tipo === "volume") {
    if (ingrediente.unidade !== "ml") {
      const ml = converter(ingrediente.quantidade, ingrediente.unidade, "ml");
      saida.push({ rotulo: "em ml", valor: ml.valor, unidade: "ml", aproximado: false });
    }
    const densidade = densidadeDe(ingrediente.nome);
    if (densidade) {
      const g = converter(ingrediente.quantidade, ingrediente.unidade, "g", ingrediente.nome);
      saida.push({ rotulo: "em gramas (aprox.)", valor: g.valor, unidade: "g", aproximado: true });
    }
  } else if (info.tipo === "massa") {
    const densidade = densidadeDe(ingrediente.nome);
    if (densidade) {
      const xic = converter(ingrediente.quantidade, ingrediente.unidade, "xicara", ingrediente.nome);
      saida.push({ rotulo: "em xícaras (aprox.)", valor: xic.valor, unidade: "xicara", aproximado: true });
    }
  }
  return saida;
}

// ---------------------------------------------------------------------------
// Formatação pt-BR: frações de cozinha e vírgula decimal
// ---------------------------------------------------------------------------

export function formatarNumero(valor: number, casas = 2): string {
  const arredondado = arredondar(valor, casas);
  let texto = arredondado.toFixed(casas);
  if (texto.includes(".")) texto = texto.replace(/0+$/, "").replace(/\.$/, "");
  return texto.replace(".", ",").replace("-0", "0");
}

const FRACOES: Array<[number, string]> = [
  [0.25, "1/4"], [1 / 3, "1/3"], [0.5, "1/2"], [2 / 3, "2/3"], [0.75, "3/4"],
];

/** "3 3/4", "1 1/2", "2/3", "6", "0,35" — como se escreve na ficha. */
export function formatarQuantidade(quantidade: number, unidade: Unidade): string {
  const info = UNIDADES[unidade];
  if (info.tipo !== "contagem" && (unidade === "g" || unidade === "ml" || unidade === "kg" || unidade === "l")) {
    return formatarNumero(quantidade, quantidade >= 100 ? 1 : 2);
  }
  const inteiro = Math.floor(quantidade);
  const resto = quantidade - inteiro;
  for (const [valor, texto] of FRACOES) {
    if (Math.abs(resto - valor) < 0.02) {
      return inteiro > 0 ? `${inteiro} ${texto}` : texto;
    }
  }
  if (resto < 0.02) return String(inteiro);
  if (resto > 0.98) return String(inteiro + 1);
  return formatarNumero(quantidade, 2);
}

export function rotuloUnidade(quantidade: number, unidade: Unidade): string {
  const info = UNIDADES[unidade];
  // "1 1/2 colher de sopa" soa como ficha de verdade; plural a partir de 2.
  return quantidade >= 2 || quantidade === 0 ? info.plural : info.singular;
}

export function formatarIngrediente(ingrediente: Ingrediente): string {
  const base = `${formatarQuantidade(ingrediente.quantidade, ingrediente.unidade)} ` +
    `${rotuloUnidade(ingrediente.quantidade, ingrediente.unidade)} de ${ingrediente.nome}`;
  return ingrediente.nota ? `${base} (${ingrediente.nota})` : base;
}

export function formatarDuracao(minutos: number): string {
  const totalSegundos = Math.round(minutos * 60);
  if (totalSegundos === 0) return "0 min";
  if (totalSegundos < 60) return `${totalSegundos} s`;
  const horas = Math.floor(totalSegundos / 3600);
  const mins = Math.floor((totalSegundos % 3600) / 60);
  const segs = totalSegundos % 60;
  if (horas > 0) return mins > 0 ? `${horas} h ${String(mins).padStart(2, "0")} min` : `${horas} h`;
  return segs > 0 ? `${mins} min ${String(segs).padStart(2, "0")} s` : `${mins} min`;
}

// ---------------------------------------------------------------------------
// Validação de receita vinda de JSON do usuário
// ---------------------------------------------------------------------------

export interface Validacao {
  receita: Receita | null;
  erros: string[];
}

function numeroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor) && valor > 0;
}

export function validarReceita(bruto: unknown): Validacao {
  const erros: string[] = [];
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
    return { receita: null, erros: ["a receita precisa ser um objeto JSON"] };
  }
  const obj = bruto as Record<string, unknown>;

  const titulo = typeof obj.titulo === "string" ? obj.titulo.trim() : "";
  if (!titulo) erros.push("titulo: texto não vazio é obrigatório");

  const porcoes = obj.porcoes;
  if (!numeroPositivo(porcoes) || porcoes > 1000) {
    erros.push("porcoes: número maior que zero (e até 1000) é obrigatório");
  }

  const categoria = typeof obj.categoria === "string" && obj.categoria.trim()
    ? obj.categoria.trim()
    : "Sem categoria";

  const ingredientes: Ingrediente[] = [];
  if (!Array.isArray(obj.ingredientes) || obj.ingredientes.length === 0) {
    erros.push("ingredientes: lista com pelo menos um item é obrigatória");
  } else {
    obj.ingredientes.forEach((item, indice) => {
      const onde = `ingredientes[${indice}]`;
      if (typeof item !== "object" || item === null) {
        erros.push(`${onde}: precisa ser objeto {nome, quantidade, unidade}`);
        return;
      }
      const ing = item as Record<string, unknown>;
      const nome = typeof ing.nome === "string" ? ing.nome.trim() : "";
      if (!nome) erros.push(`${onde}.nome: texto não vazio é obrigatório`);
      if (!numeroPositivo(ing.quantidade)) {
        erros.push(`${onde}.quantidade: número maior que zero é obrigatório`);
      }
      const unidade = normalizarUnidade(ing.unidade);
      if (!unidade) {
        erros.push(
          `${onde}.unidade: "${String(ing.unidade)}" não é medida conhecida ` +
          "(use xícara, colher de sopa, colher de chá, ml, l, g, kg, unidade, pitada, dente, fatia ou folha)",
        );
      }
      if (nome && numeroPositivo(ing.quantidade) && unidade) {
        const pronto: Ingrediente = { nome, quantidade: ing.quantidade, unidade };
        if (typeof ing.nota === "string" && ing.nota.trim()) pronto.nota = ing.nota.trim();
        ingredientes.push(pronto);
      }
    });
  }

  const etapas: Etapa[] = [];
  if (!Array.isArray(obj.etapas) || obj.etapas.length === 0) {
    erros.push("etapas: lista com pelo menos um passo é obrigatória");
  } else {
    obj.etapas.forEach((item, indice) => {
      const onde = `etapas[${indice}]`;
      if (typeof item === "string" && item.trim()) {
        etapas.push({ texto: item.trim(), minutos: 0 });
        return;
      }
      if (typeof item !== "object" || item === null) {
        erros.push(`${onde}: precisa ser texto ou objeto {texto, minutos}`);
        return;
      }
      const etapa = item as Record<string, unknown>;
      const texto = typeof etapa.texto === "string" ? etapa.texto.trim() : "";
      if (!texto) erros.push(`${onde}.texto: texto não vazio é obrigatório`);
      const minutos = etapa.minutos === undefined ? 0 : etapa.minutos;
      if (typeof minutos !== "number" || !Number.isFinite(minutos) || minutos < 0 || minutos > 10080) {
        erros.push(`${onde}.minutos: número entre 0 e 10080 (uma semana)`);
      }
      if (texto && typeof minutos === "number" && Number.isFinite(minutos) && minutos >= 0) {
        etapas.push({ texto, minutos });
      }
    });
  }

  if (erros.length > 0) return { receita: null, erros };
  const id = typeof obj.id === "string" && obj.id.trim() ? slug(obj.id) : slug(titulo);
  return {
    receita: {
      id, titulo, categoria,
      porcoes: porcoes as number,
      ingredientes, etapas,
    },
    erros: [],
  };
}

// ---------------------------------------------------------------------------
// Escala, busca, lista de compras e timer
// ---------------------------------------------------------------------------

export function escalarReceita(receita: Receita, porcoesAlvo: number): Receita {
  if (!numeroPositivo(porcoesAlvo) || porcoesAlvo > 1000) {
    throw new Error("porções alvo precisa ser número maior que zero (e até 1000)");
  }
  const fator = porcoesAlvo / receita.porcoes;
  return {
    ...receita,
    porcoes: porcoesAlvo,
    ingredientes: receita.ingredientes.map((ing) => ({
      ...ing,
      quantidade: arredondar(ing.quantidade * fator),
    })),
    etapas: receita.etapas.map((etapa) => ({ ...etapa })),
  };
}

export function buscarReceitas(receitas: Receita[], termo: string): Receita[] {
  const busca = normalizarTexto(termo);
  if (!busca) return [...receitas];
  return receitas.filter((receita) => {
    const texto = normalizarTexto(
      [receita.titulo, receita.categoria, ...receita.ingredientes.map((i) => i.nome)].join(" "),
    );
    return busca.split(" ").every((palavra) => texto.includes(palavra));
  });
}

export interface ItemLista {
  nome: string;
  quantidade: number;
  unidade: Unidade;
  exibicao: string;
  /** true se alguma parcela veio de densidade aproximada. */
  aproximado: boolean;
  origens: string[];
}

export interface PedidoLista {
  receita: Receita;
  porcoes: number;
}

/**
 * Agrega a lista de compras de várias receitas (já escaladas ou não):
 * massa soma em gramas; volume de ingrediente seco soma em gramas quando
 * a densidade é conhecida (rotulado aproximado); líquido de compra
 * (leite, óleo, água…) continua em ml/litros, como se compra; contagem
 * soma na própria unidade (dente com dente, pitada com pitada).
 */
const LIQUIDOS_DE_COMPRA = ["leite", "oleo", "azeite", "agua", "vinagre", "suco", "caldo"];

export function agregarLista(pedidos: PedidoLista[]): ItemLista[] {
  const mapa = new Map<string, ItemLista & { chaveNome: string }>();
  for (const pedido of pedidos) {
    const escalada = escalarReceita(pedido.receita, pedido.porcoes);
    for (const ing of escalada.ingredientes) {
      const info = UNIDADES[ing.unidade];
      let quantidade: number;
      let unidade: Unidade;
      let aproximado = false;
      if (info.tipo === "massa") {
        quantidade = ing.quantidade * info.base;
        unidade = "g";
      } else if (info.tipo === "volume") {
        const densidade = densidadeDe(ing.nome);
        const liquido = LIQUIDOS_DE_COMPRA.some((chave) =>
          normalizarTexto(ing.nome).includes(chave));
        if (densidade && !liquido) {
          quantidade = ing.quantidade * info.base * densidade.gPorMl;
          unidade = "g";
          aproximado = true;
        } else {
          quantidade = ing.quantidade * info.base;
          unidade = "ml";
        }
      } else {
        quantidade = ing.quantidade;
        unidade = ing.unidade;
      }
      const chaveNome = normalizarTexto(ing.nome);
      const chave = `${chaveNome}|${unidade}`;
      const existente = mapa.get(chave);
      if (existente) {
        existente.quantidade = arredondar(existente.quantidade + quantidade);
        existente.aproximado = existente.aproximado || aproximado;
        if (!existente.origens.includes(escalada.titulo)) existente.origens.push(escalada.titulo);
      } else {
        mapa.set(chave, {
          nome: ing.nome,
          quantidade: arredondar(quantidade),
          unidade,
          exibicao: "",
          aproximado,
          origens: [escalada.titulo],
          chaveNome,
        });
      }
    }
  }
  const itens = [...mapa.values()].sort((a, b) =>
    a.chaveNome.localeCompare(b.chaveNome, "pt-BR") || a.unidade.localeCompare(b.unidade));
  return itens.map(({ chaveNome: _chave, ...item }) => ({
    ...item,
    exibicao: exibirItemLista(item),
  }));
}

function exibirItemLista(item: Omit<ItemLista, "exibicao">): string {
  const prefixo = item.aproximado ? "≈ " : "";
  if (item.unidade === "g" && item.quantidade >= 1000) {
    return `${prefixo}${formatarNumero(item.quantidade / 1000, 2)} kg`;
  }
  if (item.unidade === "ml" && item.quantidade >= 1000) {
    return `${prefixo}${formatarNumero(item.quantidade / 1000, 2)} litros`;
  }
  return `${prefixo}${formatarQuantidade(item.quantidade, item.unidade)} ` +
    rotuloUnidade(item.quantidade, item.unidade);
}

export interface EtapaTimer {
  indice: number;
  texto: string;
  minutos: number;
  inicioMin: number;
  fimMin: number;
}

export interface PlanoTimer {
  etapas: EtapaTimer[];
  totalMin: number;
}

export function planoTimer(receita: Receita): PlanoTimer {
  let acumulado = 0;
  const etapas = receita.etapas.map((etapa, indice) => {
    const inicioMin = acumulado;
    acumulado = arredondar(acumulado + etapa.minutos);
    return { indice, texto: etapa.texto, minutos: etapa.minutos, inicioMin, fimMin: acumulado };
  });
  return { etapas, totalMin: acumulado };
}

export interface ResumoReceita {
  id: string;
  titulo: string;
  categoria: string;
  porcoes: number;
  ingredientes: number;
  etapas: number;
  tempoTotalMin: number;
}

export function resumirReceita(receita: Receita): ResumoReceita {
  return {
    id: receita.id,
    titulo: receita.titulo,
    categoria: receita.categoria,
    porcoes: receita.porcoes,
    ingredientes: receita.ingredientes.length,
    etapas: receita.etapas.length,
    tempoTotalMin: planoTimer(receita).totalMin,
  };
}
