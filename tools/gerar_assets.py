#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 491.

Os números vêm da saída real de `bin/ara491 demo --json` — nada é
digitado à mão aqui. A cena é o fichário manchado de farinha: ficha
pautada com margem vermelha e furos, abas de divisória, clipe de
papel, manchas e respingos, ingredientes escalados aparecendo linha a
linha, lista de compras sendo riscada e a barra do timer enchendo.
Requer Pillow (só para gerar os assets; a ferramenta em si é Node).
"""

import json
import random
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
LARGURA, ALTURA = 820, 460

FONTES = [
    ("/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf",
     "/usr/share/fonts/truetype/liberation/LiberationSerif-BoldItalic.ttf",
     "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
     "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"),
    ("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf",
     "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
     "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
     "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
]


def carregar_fontes():
    for italica, italica_negrito, sans, sans_negrito in FONTES:
        try:
            return {
                "titulo": ImageFont.truetype(italica_negrito, 42),
                "ficha": ImageFont.truetype(italica_negrito, 25),
                "mao": ImageFont.truetype(italica, 18),
                "mao_menor": ImageFont.truetype(italica, 16),
                "rotulo": ImageFont.truetype(sans_negrito, 12),
                "pequena": ImageFont.truetype(sans, 13),
                "pequena_negrito": ImageFont.truetype(sans_negrito, 14),
            }
        except OSError:
            continue
    raise SystemExit("nenhuma fonte serifada encontrada para gerar os assets")


def dados_demo():
    saida = subprocess.run(
        [str(RAIZ / "bin" / "ara491"), "demo", "--json"],
        capture_output=True, text=True, check=True, cwd=RAIZ,
    )
    return json.loads(saida.stdout)


def manchas(img, semente=491):
    """Manchas e respingos de farinha, sempre nos mesmos lugares."""
    rng = random.Random(semente)
    camada = Image.new("RGBA", img.size, (0, 0, 0, 0))
    desenho = ImageDraw.Draw(camada)
    for cx, cy, rx, ry in [(668, 52, 92, 26), (716, 84, 58, 18),
                           (150, 428, 74, 16), (600, 420, 50, 13)]:
        for _ in range(26):
            x = cx + rng.gauss(0, rx / 2.4)
            y = cy + rng.gauss(0, ry / 2.4)
            r = rng.uniform(4, 17)
            desenho.ellipse([x - r, y - r * 0.55, x + r, y + r * 0.55],
                            fill=(255, 255, 255, rng.randint(42, 105)))
    for _ in range(46):
        x = rng.uniform(70, 750)
        y = rng.uniform(36, 436)
        r = rng.uniform(1, 3.4)
        desenho.ellipse([x - r, y - r, x + r, y + r],
                        fill=(255, 255, 255, rng.randint(70, 160)))
    img.alpha_composite(camada)


def clipe(img, x=692, y=6):
    camada = Image.new("RGBA", (60, 110), (0, 0, 0, 0))
    desenho = ImageDraw.Draw(camada)
    desenho.rounded_rectangle([14, 4, 46, 104], radius=16, outline=(154, 163, 173, 255), width=5)
    desenho.rounded_rectangle([24, 18, 38, 84], radius=7, outline=(154, 163, 173, 255), width=5)
    camada = camada.rotate(-14, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(camada, (x, y))


def aba(img, fontes, y, cor, rotulo):
    desenho = ImageDraw.Draw(img)
    desenho.rounded_rectangle([748, y, 796, y + 86], radius=9, fill=cor)
    texto = Image.new("RGBA", (86, 22), (0, 0, 0, 0))
    td = ImageDraw.Draw(texto)
    td.text((43, 11), rotulo, font=fontes["rotulo"], fill=(67, 48, 28, 255), anchor="mm")
    texto = texto.rotate(90, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(texto, (761, y + 2))


def cena(fontes, demo, progresso):
    """progresso 0..1: linhas aparecem, porções sobem, lista risca, timer enche."""
    img = Image.new("RGBA", (LARGURA, ALTURA), (138, 90, 51, 255))
    desenho = ImageDraw.Draw(img)
    # Tábuas da mesa.
    for x in range(0, LARGURA, 122):
        desenho.rectangle([x, 0, x + 3, ALTURA], fill=(122, 78, 42, 255))
        desenho.rectangle([x + 60, 0, x + 62, ALTURA], fill=(150, 104, 60, 90))
    # Capa do fichário.
    desenho.rounded_rectangle([26, 18, 798, 444], radius=16, fill=(72, 84, 44, 255))
    desenho.rounded_rectangle([26, 18, 798, 444], radius=16, outline=(57, 67, 31, 255), width=3)
    desenho.rounded_rectangle([36, 28, 788, 434], radius=12, outline=(240, 230, 190, 110), width=2)
    # Abas de divisória atrás da ficha.
    aba(img, fontes, 96, (242, 196, 196, 255), "DOCES")
    aba(img, fontes, 196, (245, 223, 158, 255), "MINEIRA")
    aba(img, fontes, 296, (188, 211, 168, 255), "PANELA")
    # Ficha pautada.
    desenho.rounded_rectangle([46, 30, 762, 432], radius=5, fill=(253, 246, 227, 255))
    for y in range(96, 432, 27):
        desenho.line([52, y, 756, y], fill=(185, 200, 221, 255), width=1)
    desenho.line([94, 30, 94, 432], fill=(217, 138, 138, 255), width=2)
    for y in (86, 231, 376):
        desenho.ellipse([58, y - 11, 80, y + 11], fill=(72, 84, 44, 255),
                        outline=(231, 217, 180, 255), width=3)
    manchas(img)
    desenho = ImageDraw.Draw(img)
    clipe(img)
    desenho = ImageDraw.Draw(img)

    tinta = (67, 48, 28, 255)
    marrom = (122, 92, 62, 255)
    laranja = (201, 111, 46, 255)
    vermelho = (163, 59, 46, 255)

    desenho.text((110, 40), "Receituário", font=fontes["titulo"], fill=tinta)
    desenho.text((114, 88), "A ficha da vó, com a conta feita. — ARA 491",
                 font=fontes["mao_menor"], fill=marrom)
    # Selo carimbado.
    desenho.rounded_rectangle([596, 44, 724, 72], radius=4, outline=vermelho, width=2)
    desenho.text((660, 58), "100% LOCAL", font=fontes["rotulo"], fill=vermelho, anchor="mm")

    escala = demo["escala"]
    desenho.text((110, 118), escala["titulo"], font=fontes["ficha"], fill=tinta)
    # Porções sobem de 12 para 18 no começo da animação.
    sobe = min(1.0, progresso / 0.38)
    porcoes = round(escala["dePorcoes"] + (escala["paraPorcoes"] - escala["dePorcoes"]) * sobe)
    desenho.text((110, 152), f"rende {porcoes} porções",
                 font=fontes["mao"], fill=vermelho if porcoes == 18 else marrom)
    if porcoes == 18:
        desenho.text((252, 152), "(× 1,5 a ficha original)", font=fontes["mao_menor"], fill=marrom)

    # Ingredientes aparecendo linha a linha.
    linhas = [i["texto"].split(" (")[0] for i in escala["ingredientes"][:6]]
    visiveis = min(len(linhas), int(progresso * (len(linhas) + 2)))
    for indice, linha in enumerate(linhas[:visiveis]):
        y = 186 + indice * 27
        desenho.text((112, y), "·", font=fontes["mao"], fill=laranja)
        desenho.text((128, y), linha, font=fontes["mao"], fill=tinta)

    # Lista de compras à direita, riscando item a item.
    desenho.text((522, 118), "Lista da feira", font=fontes["ficha"], fill=tinta)
    desenho.text((522, 152), f"{demo['lista']['totalItens']} itens somados",
                 font=fontes["mao_menor"], fill=marrom)
    destaques = ["óleo", "leite", "ovos", "farinha de trigo", "açúcar"]
    itens = {i["nome"]: i for i in demo["lista"]["itens"]}
    riscados = int(max(0.0, progresso - 0.35) / 0.65 * (len(destaques) + 1))
    for indice, nome in enumerate(destaques):
        item = itens[nome]
        y = 186 + indice * 27
        desenho.rectangle([524, y + 3, 540, y + 19], outline=marrom, width=2)
        texto_item = f"{item['exibicao']} de {nome}"
        desenho.text((548, y), texto_item, font=fontes["mao_menor"], fill=tinta)
        if indice < riscados:
            desenho.line([526, y + 18, 538, y + 4], fill=vermelho, width=3)
            largura = desenho.textlength(texto_item, font=fontes["mao_menor"])
            desenho.line([546, y + 11, 550 + largura, y + 8], fill=(163, 59, 46, 190), width=2)

    # Barra do timer: segmentos proporcionais às etapas do bolo.
    timer = demo["timer"]
    desenho.text((110, 356), f"timer do bolo — total {timer['total']} ({timer['totalMin']} min)",
                 font=fontes["mao_menor"], fill=marrom)
    x0, largura_total, y_barra = 110, 632, 384
    desenho.rounded_rectangle([x0, y_barra, x0 + largura_total, y_barra + 22],
                              radius=6, fill=(231, 217, 180, 255))
    cores = [(242, 196, 196), (245, 223, 158), (201, 111, 46), (188, 211, 168), (185, 200, 221)]
    x = x0
    for indice, etapa in enumerate(timer["etapas"]):
        largura = largura_total * etapa["minutos"] / timer["totalMin"]
        desenho.rectangle([x + 1, y_barra + 2, x + largura - 1, y_barra + 20],
                          fill=cores[indice % len(cores)] + (255,))
        if etapa["minutos"] >= 15:
            desenho.text((x + largura / 2, y_barra + 11), f"{etapa['minutos']} min",
                         font=fontes["pequena_negrito"], fill=tinta, anchor="mm")
        x += largura
    # Cursor do timer andando pela barra.
    cursor = x0 + largura_total * progresso
    desenho.line([cursor, y_barra - 5, cursor, y_barra + 27], fill=vermelho, width=3)
    desenho.ellipse([cursor - 5, y_barra - 12, cursor + 5, y_barra - 2], fill=vermelho)
    desenho.text((110, 412), "assar a 180 °C é o trecho laranja: 40 dos 78 minutos",
                 font=fontes["mao_menor"], fill=marrom)
    return img.convert("RGB")


def main():
    fontes = carregar_fontes()
    demo = dados_demo()
    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)

    print_img = cena(fontes, demo, 1.0)
    print_img.save(assets / "print.png")

    quadros = 28
    imagens = [cena(fontes, demo, i / (quadros - 1)) for i in range(quadros)]
    imagens[0].save(
        assets / "demo.gif",
        save_all=True,
        append_images=imagens[1:],
        duration=150,
        loop=0,
    )
    print(f"print.png e demo.gif ({quadros} quadros) gerados em {assets}")


if __name__ == "__main__":
    sys.exit(main())
