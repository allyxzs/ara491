// pagina.ts — a interface-objeto do ARA 491: um fichário de receitas
// manchado de farinha sobre a mesa da cozinha.
//
// Fichas pautadas com margem vermelha e furos de fichário, caligrafia
// (fontes cursivas do sistema), abas de divisória coloridas, clipe de
// papel desenhado em SVG, manchas e respingos de farinha em gradientes.
// Zero fontes/CDN externos: tudo desenhado à mão, funciona offline.
// Os dados vêm da API JSON local do próprio servidor (127.0.0.1).

export function paginaHtml(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 491 · Receituário</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 28px 14px 44px; color: #4a3421;
    font-family: Georgia, "Times New Roman", serif;
    background:
      radial-gradient(ellipse 900px 500px at 50% -80px, rgba(255,214,150,.35), transparent 70%),
      repeating-linear-gradient(90deg, #8a5a33 0 118px, #7d512c 118px 122px, #96683c 122px 240px, #7d512c 240px 244px),
      #8a5a33;
  }
  .capa {
    max-width: 1080px; margin: 0 auto; padding: 18px;
    background: linear-gradient(160deg, #5d6b3c, #48542c 60%, #3e4a26);
    border-radius: 14px 22px 22px 14px;
    box-shadow: 0 24px 50px rgba(30,16,4,.55), inset 0 0 0 3px rgba(0,0,0,.18);
    position: relative;
  }
  .capa::before {
    content: ""; position: absolute; inset: 9px; border: 2px dashed rgba(240,230,190,.45);
    border-radius: 10px 18px 18px 10px; pointer-events: none;
  }
  .ficha {
    position: relative; border-radius: 4px; padding: 30px 34px 30px 74px;
    background:
      radial-gradient(ellipse 190px 60px at 88% 6%, rgba(255,255,255,.85), rgba(255,255,255,0) 70%),
      radial-gradient(ellipse 130px 44px at 96% 15%, rgba(255,255,255,.7), rgba(255,255,255,0) 70%),
      radial-gradient(ellipse 150px 40px at 12% 97%, rgba(255,255,255,.75), rgba(255,255,255,0) 70%),
      radial-gradient(circle 5px at 82% 22%, rgba(255,255,255,.9) 98%, transparent),
      radial-gradient(circle 3px at 90% 30%, rgba(255,255,255,.85) 98%, transparent),
      radial-gradient(circle 4px at 20% 88%, rgba(255,255,255,.8) 98%, transparent),
      repeating-linear-gradient(#fdf6e3 0 27px, #b9c8dd 27px 28px),
      #fdf6e3;
    box-shadow: 0 6px 18px rgba(30,16,4,.35);
  }
  .ficha::before {
    content: ""; position: absolute; top: 0; bottom: 0; left: 54px; width: 2px;
    background: rgba(201,90,90,.65);
  }
  .furos { position: absolute; left: 16px; top: 0; bottom: 0; display: flex;
    flex-direction: column; justify-content: space-evenly; }
  .furos span { width: 20px; height: 20px; border-radius: 50%;
    background: #48542c; box-shadow: inset 0 2px 5px rgba(0,0,0,.6), 0 0 0 3px #e7d9b4; }
  .clipe { position: absolute; top: -16px; right: 54px; transform: rotate(14deg);
    filter: drop-shadow(2px 3px 2px rgba(60,40,10,.35)); }
  h1 {
    margin: 0; font-size: 44px; line-height: 1.05; color: #43301c;
    font-family: "Segoe Script", "Bradley Hand", "Comic Sans MS", cursive;
    transform: rotate(-1deg);
  }
  .slogan { margin: 4px 0 0 6px; font-style: italic; color: #7a5c3e; font-size: 17px; }
  .selo { float: right; margin-top: 6px; padding: 5px 12px; border: 2px solid #a33b2e;
    color: #a33b2e; border-radius: 4px; font-size: 12.5px; letter-spacing: 1.5px;
    text-transform: uppercase; transform: rotate(3deg); opacity: .85; }
  .busca-linha { margin: 20px 0 4px; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
  .busca-linha label { font-style: italic; color: #7a5c3e; }
  input[type="search"], input[type="text"], input[type="number"], select {
    font-family: inherit; font-size: 15.5px; color: #43301c;
    background: rgba(255,255,255,.55); border: none; border-bottom: 2px dotted #b08d57;
    padding: 4px 6px; border-radius: 3px 3px 0 0; outline: none;
  }
  input:focus, select:focus { border-bottom-color: #c96f2e; background: rgba(255,255,255,.9); }
  .abas { display: flex; gap: 6px; flex-wrap: wrap; margin: 18px 0 0; }
  .aba {
    border: none; cursor: pointer; padding: 9px 18px 12px; font-family: inherit;
    font-size: 16px; font-style: italic; color: #43301c; border-radius: 10px 14px 0 0;
    box-shadow: 0 -2px 6px rgba(60,40,10,.18); transform: translateY(4px);
  }
  .aba:hover { transform: translateY(1px); }
  .aba.ativa { transform: translateY(0); font-weight: 700; box-shadow: 0 -3px 8px rgba(60,40,10,.25); }
  .aba .cat { display: block; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; opacity: .65; }
  .grade { display: grid; grid-template-columns: 1.55fr 1fr; gap: 26px; margin-top: 22px; }
  @media (max-width: 820px) { .grade { grid-template-columns: 1fr; } h1 { font-size: 34px; } }
  h2 {
    margin: 0 0 2px; font-size: 30px; color: #43301c; line-height: 1.15;
    font-family: "Segoe Script", "Bradley Hand", "Comic Sans MS", cursive;
  }
  .meta { font-style: italic; color: #7a5c3e; margin: 0 0 12px; }
  .porcoes { display: flex; align-items: center; gap: 12px; margin: 10px 0 16px; flex-wrap: wrap; }
  .porcoes .rotulo { font-style: italic; }
  .passo {
    width: 36px; height: 36px; border-radius: 50%; cursor: pointer; font-size: 20px;
    border: 2px solid #b08d57; background: #fff8e6; color: #8a4b1d; line-height: 1;
    box-shadow: 0 2px 0 #b08d57;
  }
  .passo:active { transform: translateY(2px); box-shadow: none; }
  .porcoes .numero { font-size: 26px; font-weight: 700; min-width: 44px; text-align: center; }
  .porcoes .fator { font-style: italic; color: #a33b2e; }
  h3 { margin: 20px 0 8px; font-size: 15px; letter-spacing: 2.5px; text-transform: uppercase;
    color: #8a4b1d; border-bottom: 1px solid rgba(176,141,87,.5); padding-bottom: 4px; }
  ul.ingredientes { list-style: none; margin: 0; padding: 0; }
  ul.ingredientes li {
    padding: 5px 2px 5px 26px; position: relative; font-size: 17.5px; line-height: 1.35;
    font-family: "Segoe Script", "Bradley Hand", "Comic Sans MS", cursive;
  }
  ul.ingredientes li::before { content: "·"; position: absolute; left: 8px; font-weight: 700; color: #c96f2e; }
  ul.ingredientes .equiv { font-family: Georgia, serif; font-size: 13px; font-style: italic; color: #7a5c3e; }
  ol.etapas { margin: 0; padding-left: 30px; }
  ol.etapas li { padding: 7px 0; font-size: 16.5px; line-height: 1.4; }
  ol.etapas li::marker { font-weight: 700; color: #c96f2e; }
  .timer { display: inline-flex; align-items: center; gap: 8px; margin-left: 10px; vertical-align: middle; }
  .timer .relogio {
    font-family: "Courier New", monospace; font-weight: 700; font-size: 16px;
    background: #43301c; color: #ffd98a; padding: 3px 10px; border-radius: 5px; letter-spacing: 1px;
  }
  .timer .relogio.tocando { background: #a33b2e; color: #fff; }
  .botao {
    cursor: pointer; font-family: inherit; font-size: 14.5px; font-style: italic;
    padding: 6px 14px; border-radius: 20px; border: 2px solid #8a4b1d;
    background: #fff3d6; color: #8a4b1d; box-shadow: 0 2px 0 #8a4b1d;
  }
  .botao:active { transform: translateY(2px); box-shadow: none; }
  .botao.cheio { background: #c96f2e; color: #fff8e6; border-color: #8a4b1d; }
  .cartao {
    position: relative; background:
      radial-gradient(ellipse 120px 36px at 92% 4%, rgba(255,255,255,.8), rgba(255,255,255,0) 70%),
      repeating-linear-gradient(#fffdf4 0 25px, #cfd9e8 25px 26px), #fffdf4;
    border-radius: 3px; padding: 22px 20px 18px; margin-bottom: 26px;
    box-shadow: 0 5px 14px rgba(60,40,10,.28);
  }
  .cartao::before {
    content: ""; position: absolute; top: -12px; left: 50%; width: 110px; height: 24px;
    transform: translateX(-50%) rotate(-2deg);
    background: rgba(240,220,150,.75); box-shadow: 0 1px 3px rgba(60,40,10,.25);
  }
  .cartao.giro { transform: rotate(-1.1deg); }
  .cartao.giro2 { transform: rotate(.8deg); }
  .cartao h3 { margin-top: 2px; }
  .conv-linha { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 8px 0; }
  .conv-linha input[type="number"] { width: 76px; }
  .conv-linha input[type="text"] { width: 150px; }
  .resultado { font-size: 18px; margin-top: 10px; min-height: 28px; }
  .resultado .nota { display: block; font-size: 13px; font-style: italic; color: #7a5c3e; }
  .erro { color: #a33b2e; font-style: italic; }
  .lista-pedido { display: flex; align-items: center; gap: 8px; padding: 5px 0; font-size: 15.5px; }
  .lista-pedido input[type="number"] { width: 58px; }
  .lista-pedido label { flex: 1; cursor: pointer; }
  ul.compras { list-style: none; margin: 12px 0 0; padding: 0; }
  ul.compras li { padding: 4px 0 4px 4px; font-size: 16px; cursor: pointer; }
  ul.compras li .qtd { font-weight: 700; color: #8a4b1d; }
  ul.compras li .origem { font-size: 12.5px; font-style: italic; color: #7a5c3e; }
  ul.compras li.riscado { text-decoration: line-through wavy rgba(163,59,46,.75) 2px; opacity: .55; }
  .rodape { margin-top: 26px; font-size: 13.5px; font-style: italic; color: #7a5c3e; line-height: 1.55; }
  .escondido { display: none; }
</style>
</head>
<body>
<div class="capa">
  <main class="ficha">
    <div class="furos" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    <svg class="clipe" width="34" height="86" viewBox="0 0 34 86" aria-hidden="true">
      <rect x="4" y="3" width="26" height="80" rx="13" fill="none" stroke="#9aa3ad" stroke-width="4"/>
      <rect x="13" y="16" width="11" height="52" rx="5.5" fill="none" stroke="#9aa3ad" stroke-width="4"/>
    </svg>
    <span class="selo">100% local</span>
    <h1>Receituário</h1>
    <p class="slogan">A ficha da vó, com a conta feita. — ARA 491</p>

    <div class="busca-linha">
      <label for="busca">procurar na gaveta:</label>
      <input type="search" id="busca" placeholder="cenoura, queijo, panela…" size="26">
      <span id="busca-msg" class="meta"></span>
    </div>

    <nav class="abas" id="abas" aria-label="Fichas de receitas"></nav>

    <div class="grade">
      <section aria-label="Receita aberta">
        <h2 id="titulo">…</h2>
        <p class="meta" id="meta"></p>
        <div class="porcoes">
          <span class="rotulo">rende</span>
          <button class="passo" id="menos" aria-label="Diminuir porções">−</button>
          <span class="numero" id="porcoes-num">–</span>
          <button class="passo" id="mais" aria-label="Aumentar porções">+</button>
          <span class="rotulo">porções</span>
          <span class="fator" id="fator"></span>
        </div>
        <h3>Ingredientes</h3>
        <ul class="ingredientes" id="ingredientes"></ul>
        <h3>Modo de fazer · timer de cada etapa</h3>
        <ol class="etapas" id="etapas"></ol>
      </section>

      <aside>
        <section class="cartao giro" aria-label="Conversor de medidas">
          <h3>Conversor da margem</h3>
          <div class="conv-linha">
            <input type="number" id="conv-qtd" value="1" min="0" step="0.25">
            <select id="conv-de"></select>
            <span>→</span>
            <select id="conv-para"></select>
          </div>
          <div class="conv-linha">
            <label for="conv-ing">de</label>
            <input type="text" id="conv-ing" value="farinha de trigo">
            <button class="botao cheio" id="conv-btn">converter</button>
          </div>
          <p class="resultado" id="conv-resultado"></p>
        </section>

        <section class="cartao giro2" aria-label="Lista de compras">
          <h3>Lista de compras da feira</h3>
          <div id="lista-pedidos"></div>
          <p><button class="botao cheio" id="lista-btn">somar a lista</button></p>
          <ul class="compras" id="compras"></ul>
        </section>
      </aside>
    </div>

    <p class="rodape">
      Tudo roda nesta máquina, em 127.0.0.1:4910 — receita nenhuma sai daqui.
      Xícara = 240 ml, colher de sopa = 15 ml, colher de chá = 5 ml.
      Quando a conversão cruza volume e massa, ela usa densidade
      <strong>aproximada</strong> de cozinha e vem rotulada com ≈: farinha
      assentada pesa mais que farinha solta, e a ficha sabe disso.
      Clique num item da lista para riscar com a caneta.
    </p>
  </main>
</div>

<script>
"use strict";
var CORES = { "Doces": "#f2c4c4", "Mineira": "#f5df9e", "Panela": "#bcd3a8" };
var UNIDADES = [
  ["xicara", "xícara"], ["colher_sopa", "colher de sopa"], ["colher_cha", "colher de chá"],
  ["ml", "ml"], ["l", "litro"], ["g", "g"], ["kg", "kg"], ["unidade", "unidade"]
];
var receitas = [];
var atual = null;
var porcoes = 0;
var timers = {};

function el(id) { return document.getElementById(id); }
function texto(tag, conteudo, classe) {
  var no = document.createElement(tag);
  if (classe) no.className = classe;
  no.textContent = conteudo;
  return no;
}
function fmtNum(v) {
  var s = (Math.round(v * 100) / 100).toString().replace(".", ",");
  return s;
}
function fmtRelogio(segundos) {
  var h = Math.floor(segundos / 3600);
  var m = Math.floor((segundos % 3600) / 60);
  var s = segundos % 60;
  var mm = (m < 10 && h > 0 ? "0" : "") + m;
  var ss = (s < 10 ? "0" : "") + s;
  return (h > 0 ? h + ":" + mm : mm) + ":" + ss;
}
function api(caminho, opcoes) {
  return fetch(caminho, opcoes).then(function (resp) {
    return resp.json().then(function (dados) {
      if (!resp.ok) throw new Error(dados.erro || ("erro " + resp.status));
      return dados;
    });
  });
}

function desenharAbas(lista) {
  var nav = el("abas");
  nav.innerHTML = "";
  lista.forEach(function (r) {
    var aba = document.createElement("button");
    aba.className = "aba" + (atual && atual.id === r.id ? " ativa" : "");
    aba.style.background = CORES[r.categoria] || "#e8ddc0";
    aba.appendChild(texto("span", r.categoria, "cat"));
    aba.appendChild(document.createTextNode(r.titulo));
    aba.addEventListener("click", function () { abrir(r.id, r.porcoes); });
    nav.appendChild(aba);
  });
  if (lista.length === 0) nav.appendChild(texto("p", "nenhuma ficha com esse nome na gaveta…", "meta"));
}

function abrir(id, porcoesAlvo) {
  api("/api/receitas/" + encodeURIComponent(id) + "?porcoes=" + porcoesAlvo)
    .then(function (dados) {
      atual = dados.receita;
      porcoes = dados.receita.porcoes;
      desenharAbas(receitas);
      el("titulo").textContent = atual.titulo;
      el("meta").textContent = atual.categoria + " · ficha original para " +
        dados.porcoesOriginais + " porções · tempo total " + dados.tempoTotal;
      el("porcoes-num").textContent = porcoes;
      el("fator").textContent = dados.fator === 1 ? "" :
        "(× " + fmtNum(dados.fator) + " a ficha original)";
      var ul = el("ingredientes");
      ul.innerHTML = "";
      atual.ingredientes.forEach(function (ing) {
        var li = texto("li", ing.texto);
        if (ing.equivalencias && ing.equivalencias.length) {
          var eq = ing.equivalencias.map(function (e) {
            return (e.aproximado ? "≈ " : "") + fmtNum(e.valor) + " " + e.unidade;
          }).join(" · ");
          li.appendChild(texto("span", "  (" + eq + ")", "equiv"));
        }
        ul.appendChild(li);
      });
      desenharEtapas(dados.timer.etapas);
    })
    .catch(function (e) { el("meta").textContent = e.message; });
}

function desenharEtapas(etapas) {
  Object.keys(timers).forEach(function (k) { clearInterval(timers[k].intervalo); });
  timers = {};
  var ol = el("etapas");
  ol.innerHTML = "";
  etapas.forEach(function (etapa) {
    var li = texto("li", etapa.texto);
    if (etapa.minutos > 0) {
      var caixa = texto("span", "", "timer");
      var relogio = texto("span", fmtRelogio(Math.round(etapa.minutos * 60)), "relogio");
      var botao = texto("button", "ligar o timer", "botao");
      caixa.appendChild(relogio);
      caixa.appendChild(botao);
      li.appendChild(caixa);
      var estado = { restante: Math.round(etapa.minutos * 60), intervalo: null, rodando: false };
      timers[etapa.indice] = estado;
      botao.addEventListener("click", function () {
        if (estado.rodando) {
          clearInterval(estado.intervalo);
          estado.rodando = false;
          botao.textContent = "continuar";
          return;
        }
        if (estado.restante <= 0) {
          estado.restante = Math.round(etapa.minutos * 60);
          relogio.classList.remove("tocando");
        }
        estado.rodando = true;
        botao.textContent = "pausar";
        estado.intervalo = setInterval(function () {
          estado.restante -= 1;
          relogio.textContent = fmtRelogio(Math.max(0, estado.restante));
          if (estado.restante <= 0) {
            clearInterval(estado.intervalo);
            estado.rodando = false;
            botao.textContent = "de novo";
            relogio.classList.add("tocando");
            apitar();
          }
        }, 1000);
      });
    }
    ol.appendChild(li);
  });
}

function apitar() {
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(function (atraso) {
      var osc = ctx.createOscillator();
      var ganho = ctx.createGain();
      osc.frequency.value = 880;
      ganho.gain.value = 0.12;
      osc.connect(ganho);
      ganho.connect(ctx.destination);
      osc.start(ctx.currentTime + atraso);
      osc.stop(ctx.currentTime + atraso + 0.25);
    });
  } catch (e) { /* sem som, o relógio vermelho avisa */ }
}

function montarConversor() {
  ["conv-de", "conv-para"].forEach(function (id) {
    var sel = el(id);
    UNIDADES.forEach(function (u) {
      var op = document.createElement("option");
      op.value = u[0];
      op.textContent = u[1];
      sel.appendChild(op);
    });
  });
  el("conv-de").value = "xicara";
  el("conv-para").value = "g";
  el("conv-btn").addEventListener("click", converter);
  converter();
}

function converter() {
  var corpo = {
    quantidade: Number(el("conv-qtd").value),
    de: el("conv-de").value,
    para: el("conv-para").value,
    ingrediente: el("conv-ing").value
  };
  api("/api/converter", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo)
  }).then(function (dados) {
    var caixa = el("conv-resultado");
    caixa.innerHTML = "";
    caixa.appendChild(document.createTextNode(
      (dados.aproximado ? "≈ " : "= ") + fmtNum(dados.valor) + " " + dados.rotuloPara));
    caixa.appendChild(texto("span", dados.nota, "nota"));
  }).catch(function (e) {
    var caixa = el("conv-resultado");
    caixa.innerHTML = "";
    caixa.appendChild(texto("span", e.message, "erro"));
  });
}

function montarLista() {
  var caixa = el("lista-pedidos");
  caixa.innerHTML = "";
  receitas.forEach(function (r) {
    var linha = texto("div", "", "lista-pedido");
    var check = document.createElement("input");
    check.type = "checkbox";
    check.checked = true;
    check.id = "lista-check-" + r.id;
    var rotulo = texto("label", r.titulo);
    rotulo.htmlFor = check.id;
    var num = document.createElement("input");
    num.type = "number";
    num.min = "1";
    num.value = r.id === "bolo-de-cenoura" ? 18 : r.porcoes;
    num.id = "lista-porcoes-" + r.id;
    num.setAttribute("aria-label", "Porções de " + r.titulo);
    linha.appendChild(check);
    linha.appendChild(rotulo);
    linha.appendChild(num);
    linha.appendChild(texto("span", "porções"));
    caixa.appendChild(linha);
  });
  el("lista-btn").addEventListener("click", somarLista);
  somarLista();
}

function somarLista() {
  var itens = [];
  receitas.forEach(function (r) {
    if (el("lista-check-" + r.id).checked) {
      itens.push({ id: r.id, porcoes: Number(el("lista-porcoes-" + r.id).value) });
    }
  });
  var ul = el("compras");
  if (itens.length === 0) {
    ul.innerHTML = "";
    ul.appendChild(texto("li", "marque pelo menos uma ficha…", "erro"));
    return;
  }
  api("/api/lista", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ itens: itens })
  }).then(function (dados) {
    ul.innerHTML = "";
    dados.itens.forEach(function (item) {
      var li = document.createElement("li");
      li.appendChild(texto("span", item.exibicao + " ", "qtd"));
      li.appendChild(document.createTextNode("de " + item.nome + " "));
      li.appendChild(texto("span", "(" + item.origens.join(" + ") + ")", "origem"));
      li.title = "clique para riscar";
      li.addEventListener("click", function () { li.classList.toggle("riscado"); });
      ul.appendChild(li);
    });
  }).catch(function (e) {
    ul.innerHTML = "";
    ul.appendChild(texto("li", e.message, "erro"));
  });
}

el("menos").addEventListener("click", function () {
  if (atual && porcoes > 1) abrir(atual.id, porcoes - 1);
});
el("mais").addEventListener("click", function () {
  if (atual && porcoes < 1000) abrir(atual.id, porcoes + 1);
});
el("busca").addEventListener("input", function () {
  var termo = el("busca").value.trim();
  if (!termo) {
    el("busca-msg").textContent = "";
    desenharAbas(receitas);
    return;
  }
  api("/api/busca?q=" + encodeURIComponent(termo)).then(function (dados) {
    el("busca-msg").textContent = dados.receitas.length + " ficha(s) na gaveta";
    desenharAbas(dados.receitas);
  }).catch(function (e) { el("busca-msg").textContent = e.message; });
});

api("/api/receitas").then(function (dados) {
  receitas = dados.receitas;
  montarConversor();
  montarLista();
  abrir("bolo-de-cenoura", 18);
}).catch(function (e) {
  el("titulo").textContent = "A gaveta não abriu";
  el("meta").textContent = e.message;
});
</script>
</body>
</html>
`;
}
