# Changelog

## 1.0.0 — 2026-12-14

- Primeira versão do ARA 491 Receituário, da família ARA 4xx de
  ferramentas locais e privadas.
- Três fichas embutidas (bolo de cenoura com cobertura, pão de queijo
  mineiro e feijão carioca de panela), as mesmas da pasta `exemplo/`
  em JSON.
- Escala de porções com frações de ficha (3 3/4 xícaras, 1 1/2 colher).
- Conversão de medidas de cozinha: xícara = 240 ml, colher de sopa =
  15 ml, colher de chá = 5 ml; volume ↔ massa com densidades
  aproximadas sempre rotuladas com ≈.
- Lista de compras agregada de várias receitas (líquidos de compra em
  ml/litros, secos em gramas aproximados, contagem na própria unidade).
- Timer de etapas com plano acumulado (CLI, API e contagem regressiva
  na interface, com apito).
- CLI `demo`/`scan`/`lista`/`converter`/`timer`/`serve`/`grafico`/`help`
  e API JSON local em 127.0.0.1:4910 (200/400/404/405).
- Interface-objeto: fichário de receitas manchado de farinha, com
  fichas pautadas, abas de divisória e clipe de papel — sem fontes ou
  CDN externos.
