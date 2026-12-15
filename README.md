# ARA 491 · Receituário

![Demonstração do ARA 491 Receituário: a ficha do bolo de cenoura escala de 12 para 18 porções, a lista da feira é riscada item a item e o cursor do timer atravessa as etapas](assets/demo.gif)

![Logo do ARA 491 Receituário](assets/logo.svg)

**A ficha da vó, com a conta feita.**

O Receituário é o fichário de receitas da família ARA 4xx: receitas
locais em arquivos JSON seus (mais três fichas embutidas para começar),
com **escala de porções**, **conversão de medidas de cozinha**
(xícara/colher/ml/g), **lista de compras agregada** de várias receitas
e **timer de etapas**. Tudo roda na sua máquina, em português, sem
mandar receita nenhuma para a nuvem — não há rede, conta nem cadastro:
o servidor escuta só em `127.0.0.1:4910` e nenhum arquivo seu sai
daqui.

![Print do fichário manchado de farinha com os valores da demo](assets/print.png)

![Gráfico de tempo por etapa do bolo de cenoura](assets/grafico.svg)

## A demo, com os números conferidos

`./bin/ara491 demo` abre a gaveta e faz a conta inteira. Valores reais
da saída:

- **3 fichas embutidas**: Bolo de cenoura com cobertura (Doces, 12
  porções, 10 ingredientes, 5 etapas, **1 h 18 min**), Pão de queijo
  mineiro (Mineira, 20 porções, 6 ingredientes, **1 h**) e Feijão
  carioca de panela (Panela, 8 porções, 8 ingredientes, **8 h 42 min**
  contando as 8 h de molho).
- **Escala do bolo de 12 para 18 porções (× 1,5)**: 4 1/2 cenouras,
  6 ovos, 1 1/2 xícara de óleo, 3 xícaras de açúcar, **3 3/4 xícaras
  de farinha de trigo**, 1 1/2 colher de sopa de fermento, 3/4 xícara
  de chocolate em pó, 3 colheres de sopa de manteiga, 3/4 xícara de
  leite e 1 1/2 pitada de sal — frações escritas como na ficha, não
  como planilha.
- **Conversões anotadas na margem**: 1 xícara de farinha de trigo
  **≈ 124,8 g**; 1 xícara de açúcar **≈ 204 g**; 1 colher de sopa
  **= 15 ml** (exato); 2 1/2 xícaras de farinha **≈ 312 g**; 500 g de
  polvilho azedo **≈ 3,79 xícaras**. O `≈` é sério: cruzar volume e
  massa usa densidade aproximada de cozinha, sempre rotulada.
- **Lista de compras** do bolo em 18 + pão de queijo em 20 + feijão em
  8: **19 itens** agregados, com **510 ml de óleo** (somado das três
  fichas), **420 ml de leite**, **8 ovos**, ≈ 468 g de farinha,
  ≈ 612 g de açúcar, ≈ 12 g de sal das colheres de chá — e a pitada de
  sal do bolo separada, porque pitada não vira grama na marra.
- **Timer do bolo**: bater 10 min → misturar 5 → **assar 40** →
  cobertura 8 → esfriar 15 = **78 min** no total.

## O que ele faz

- **Escala de porções** com frações de cozinha (1/4, 1/3, 1/2, 2/3,
  3/4) e vírgula decimal pt-BR. A ficha original nunca é alterada.
- **Conversão de medidas**: xícara = 240 ml, colher de sopa = 15 ml,
  colher de chá = 5 ml, litro, grama, quilo — exatas pela definição.
  Volume ↔ massa só com densidade conhecida do ingrediente, e o
  resultado sai rotulado como aproximado, com a densidade usada.
  Contagem (unidade, dente, pitada, fatia, folha) não finge virar
  grama: o conversor explica e recusa.
- **Lista de compras agregada**: várias receitas em porções diferentes
  viram uma lista só, com a origem de cada item. Massa soma em gramas
  (kg acima de 1 kg); ingrediente seco medido em xícara soma em gramas
  aproximados; líquido de compra (leite, óleo, água…) continua em
  ml/litros, como se compra; contagem soma na própria unidade.
- **Timer de etapas**: plano acumulado (início → fim de cada etapa) na
  CLI e na API, e contagem regressiva com pausa e apito na interface.
- **Suas receitas em JSON**: validação com erro apontado campo a campo,
  aliases em português (`"xícara"`, `"colher de sopa"`, `"litros"`…)
  e busca sem acento por título, categoria ou ingrediente.

### Densidades aproximadas usadas (g/ml)

| Ingrediente | Densidade | 1 xícara ≈ |
| --- | ---: | ---: |
| farinha de trigo (solta) | 0,52 | 124,8 g |
| açúcar | 0,85 | 204 g |
| chocolate/cacau em pó | 0,50 | 120 g |
| polvilho | 0,55 | 132 g |
| queijo ralado solto | 0,45 | 108 g |
| sal fino | 1,20 | 288 g |
| óleo | 0,92 | 220,8 g |
| manteiga | 0,96 | 230,4 g |
| leite | 1,03 | 247,2 g |
| água | 1,00 | 240 g |
| mel | 1,42 | 340,8 g |

A tabela completa (aveia, fubá, amido de milho, arroz, feijão, café,
cheiro-verde…) está em `src/receituario.ts`. São valores de referência
doméstica: a sua xícara de farinha assentada pesa mais que a solta, e
é por isso que tudo que passa por densidade leva `≈`.

## Como rodar

Pré-requisito: **Node ≥ 22.18** (TypeScript com type stripping
nativo). Zero dependências, sem etapa de build, sem `npm install`.

```sh
./bin/ara491 demo              # a conta inteira, determinística
./bin/ara491 demo --json       # a mesma demo em JSON
./bin/ara491 serve             # fichário web em http://127.0.0.1:4910/
./bin/ara491 scan exemplo      # valida as fichas JSON da pasta exemplo/
./bin/ara491 scan ~/minhas-receitas --porcoes 18
./bin/ara491 lista bolo-de-cenoura:18 pao-de-queijo:40
./bin/ara491 converter 1 xicara g farinha de trigo
./bin/ara491 converter 2 "colher de sopa" ml
./bin/ara491 timer bolo-de-cenoura
./bin/ara491 grafico           # imprime assets/grafico.svg
./bin/ara491 help
```

Também há `make demo`, `make serve`, `make test`, `make grafico`,
`make assets` e `make check` (testes + gráfico conferido byte a byte
+ demo + scan do exemplo).

O `scan` lê `.json` recursivamente (um objeto por arquivo, ou uma
lista de receitas), valida cada ficha e sai com código **1** se alguma
for inválida e **2** em erro de uso/leitura. `--json` devolve o
relatório estruturado e `--porcoes N` mostra cada receita escalada.

## Suas receitas em JSON

```json
{
  "titulo": "Sopa de abóbora",
  "categoria": "Panela",
  "porcoes": 4,
  "ingredientes": [
    { "nome": "abóbora", "quantidade": 800, "unidade": "g" },
    { "nome": "água", "quantidade": 1, "unidade": "litro" },
    { "nome": "sal", "quantidade": 1, "unidade": "colher de chá" }
  ],
  "etapas": [
    { "texto": "Cozinhar até desmanchar", "minutos": 30 },
    { "texto": "Bater no liquidificador", "minutos": 5 }
  ]
}
```

- `titulo` e `porcoes` (maior que zero, até 1000) são obrigatórios;
  `categoria` e `id` são opcionais (o id nasce do título sem acento).
- Unidades aceitas: `xícara`, `colher de sopa`, `colher de chá`, `ml`,
  `litro`, `g`, `kg`, `unidade`, `pitada`, `dente`, `fatia`, `folha`
  — com ou sem acento, no singular ou plural, ou nas formas canônicas
  (`xicara`, `colher_sopa`, `colher_cha`, `l`).
- Etapa pode ser só texto (sem timer) ou `{texto, minutos}`.
- Ingrediente aceita `nota` opcional ("peneirada", "para a cobertura").

As três fichas embutidas estão também em [`exemplo/`](exemplo/) nesse
formato, para copiar e adaptar.

## Web e API JSON

`./bin/ara491 serve` abre o fichário em `http://127.0.0.1:4910/` —
só nesta máquina. A interface é um fichário de receitas manchado de
farinha sobre a mesa: fichas pautadas com margem vermelha e furos,
caligrafia de fontes cursivas do sistema, abas de divisória por
categoria (Doces, Mineira, Panela), clipe de papel, manchas e
respingos desenhados à mão. Sem fontes nem CDN externos: funciona
offline. Nela dá para buscar ficha, girar as porções com +/−, ver
equivalências de cada ingrediente, ligar o timer de cada etapa,
converter medidas no cartão da margem e somar a lista da feira
riscando item a item com um clique.

| Rota | O que faz |
| --- | --- |
| `GET /` | a ficha (página) |
| `GET /api/saude` | `{ok, servico, versao, porta, receitasEmbutidas}` |
| `GET /api/receitas` | resumo das fichas embutidas |
| `GET /api/receitas/:id?porcoes=18` | ficha escalada, com equivalências e timer |
| `GET /api/busca?q=queijo` | busca sem acento (título/categoria/ingrediente) |
| `GET /api/timer/:id` | plano de timer acumulado |
| `POST /api/converter` | `{quantidade, de, para, ingrediente}` |
| `POST /api/lista` | `{itens: [{id, porcoes}]}` ou `{itens: [{receita, porcoes}]}` |
| `POST /api/validar` | `{receita: {...}}` → receita normalizada ou erros |

Respostas em JSON com **200** no sucesso, **400** em pedido malformado
(inclusive receita inválida, com a lista de erros), **404** em rota ou
ficha inexistente e **405** em método errado para a rota (com cabeçalho
`Allow`). Exemplo:

```sh
curl -s -X POST http://127.0.0.1:4910/api/converter \
  -H 'content-type: application/json' \
  -d '{"quantidade":1,"de":"xicara","para":"g","ingrediente":"farinha de trigo"}'
# {"valor":124.8,"de":"xicara","para":"g","aproximado":true,
#  "nota":"aproximado: densidade de farinha de trigo solta, sem apertar ≈ 0,52 g/ml", ...}
```

## Testes

```sh
node --test tests/*.test.ts    # ou: make test
```

**36 testes**, todos passando: núcleo (escala, conversões exatas e
aproximadas, densidades, lista agregada, timer, validação, busca,
formatação), CLI (demo e seus valores-âncora, demo `--json`
determinística, scan válido/inválido com códigos de saída, lista,
conversor, timer, gráfico byte a byte contra `assets/grafico.svg`) e
servidor/API em porta efêmera (200/400/404/405, escala pela query,
conversor, lista por id e por receita do usuário, validação). O CI
(`.github/workflows/ci.yml`, ubuntu-24.04, Node 22) roda testes, demo,
scan do exemplo e confere o gráfico gerado contra o do repositório.

`assets/print.png` e `assets/demo.gif` (820×460) são gerados por
`tools/gerar_assets.py` (Pillow) a partir da saída real de
`bin/ara491 demo --json` — nenhum número é digitado à mão no desenho.

## Estrutura

```
ara491/
├── bin/ara491                  lançador (Node 22+, sem build)
├── src/
│   ├── receituario.ts          núcleo puro: escala, conversão, lista, timer, validação
│   ├── exemplo.ts              as 3 fichas embutidas
│   ├── grafico.ts              gera assets/grafico.svg (determinístico)
│   ├── pagina.ts               o fichário web (HTML/CSS/JS à mão, offline)
│   ├── servidor.ts             HTTP só em 127.0.0.1 + API JSON
│   └── main.ts                 CLI: demo/scan/lista/converter/timer/serve/grafico/help
├── exemplo/                    as 3 fichas em JSON, para copiar e adaptar
├── tests/                      núcleo, CLI e servidor (36 testes)
├── tools/gerar_assets.py       print.png + demo.gif a partir da demo real
├── assets/                     logo.svg, grafico.svg, print.png, demo.gif
├── Makefile · package.json · CHANGELOG.md · LICENSE
```

## Limitações honestas

- **Densidade é aproximação.** Farinha, açúcar mascavo e queijo ralado
  variam com o modo de encher a xícara; os valores são referências
  domésticas rotuladas com `≈`, não metrologia. Para confeitaria
  séria, pese.
- **A tabela de densidades é curta** (umas duas dúzias de ingredientes
  comuns). Fora dela, o conversor recusa volume ↔ massa em vez de
  chutar — e diz isso.
- **Escala é linear.** Dobrar a receita dobra tudo; fermento, sal e
  tempo de forno na vida real não obedecem tão bem. O timer não muda
  com as porções, de propósito.
- **Contagem não converte.** "3 cenouras" não vira grama sem saber o
  tamanho da cenoura; a lista mantém unidades, dentes, pitadas e
  folhas como estão.
- **Sem edição pela web.** A interface lê as fichas embutidas e soma
  listas; receita sua entra por arquivo JSON (`scan`) ou pela API
  (`/api/lista`, `/api/validar`). Nada é gravado em disco pelo
  servidor.
- **Timer é do navegador.** Fechar a aba encerra a contagem; o apito
  usa WebAudio e só toca depois do seu clique, como os navegadores
  mandam.

## Privacidade

100% local e privado: sem rede externa, sem telemetria, sem conta. O
servidor escuta apenas em `127.0.0.1` e a página não busca fonte,
script ou imagem fora da máquina. Suas receitas são arquivos seus,
lidos do disco que você apontar.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE). Faz parte da família
ARA 4xx, ferramentas de dev locais e privadas: cada número, um agente
especialista que roda na sua máquina.
