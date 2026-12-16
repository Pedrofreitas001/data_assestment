"""Gera docs/marketing/Moulis-Apresentacao.pptx — apresentação comercial (16:9) do Diagnóstico.

Uso: python3 scripts/build-deck.py
Requer python-pptx e Pillow. Usa as capturas de docs/guia/img.
"""
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "docs/guia/img"
OUT = ROOT / "docs/marketing/Moulis-Apresentacao.pptx"

W, H = Inches(13.333), Inches(7.5)
FONT = "Arial"
NIGHT, PAPER, INK = "07070B", "F3F2EE", "0D0D12"
ACC_D, ACC_L = "7D8DFF", "3A55FF"  # destaque sobre fundo escuro / claro
BLUE, VIOLET, CYAN = "2F6BFF", "8B5CF6", "22D3EE"
G1, G2, G3 = "B8B8C8", "8D8DA0", "44444C"


def rgb(h):
    return RGBColor.from_string(h)


# ----------------------------------------------------------------- fundos
def background(dark=True, blobs=()):
    """Fundo 1920×1080 com manchas de luz desfocadas (igual em qualquer programa)."""
    base = Image.new("RGB", (1920, 1080), "#07070b" if dark else "#f3f2ee")
    for x, y, r, color, alpha in blobs:
        layer = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse([x - r, y - r, x + r, y + r], fill=color + (alpha,))
        layer = layer.filter(ImageFilter.GaussianBlur(r * 0.55))
        base.paste(layer, (0, 0), layer)
    buf = BytesIO()
    base.save(buf, "PNG")
    buf.seek(0)
    return buf


BL, VI, CY = (47, 107, 255), (139, 92, 246), (34, 211, 238)


def new_slide(prs, dark=True, blobs=(), notes=""):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    s.shapes.add_picture(background(dark, blobs), 0, 0, W, H)
    if notes:
        s.notes_slide.notes_text_frame.text = notes
    return s


# ----------------------------------------------------------------- texto e formas
def text(s, x, y, w, h, parts, size=18, color="FFFFFF", bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.05):
    """parts: str, ou lista de parágrafos; cada parágrafo é str ou lista de (texto, {opções})."""
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    paras = parts if isinstance(parts, list) else [parts]
    for i, para in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        runs = para if isinstance(para, list) else [(para, {})]
        for t, o in runs:
            r = p.add_run()
            r.text = t
            f = r.font
            f.name = FONT
            f.size = Pt(o.get("size", size))
            f.bold = o.get("bold", bold)
            f.color.rgb = rgb(o.get("color", color))
        if isinstance(para, list) and para and "space" in para[0][1]:
            p.space_after = Pt(para[0][1]["space"])
    return tb


def box(s, x, y, w, h, fill=None, line=None, radius=0.08, grad=None, shape=MSO_SHAPE.ROUNDED_RECTANGLE):
    sh = s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        sh.adjustments[0] = radius
    if grad:
        sh.fill.gradient()
        sh.fill.gradient_angle = grad[2] if len(grad) > 2 else 0
        st = sh.fill.gradient_stops
        st[0].color.rgb, st[0].position = rgb(grad[0]), 0
        st[1].color.rgb, st[1].position = rgb(grad[1]), 1.0
    elif fill:
        sh.fill.solid()
        sh.fill.fore_color.rgb = rgb(fill)
    else:
        sh.fill.background()
    if line:
        sh.line.color.rgb = rgb(line)
        sh.line.width = Pt(1)
    else:
        sh.line.fill.background()
    sh.shadow.inherit = False
    return sh


def kicker(s, x, y, t, color=G2):
    text(s, x, y, 8, 0.3, t.upper(), size=11, color=color, bold=True)


def tag(s, x, y, t, dark=True, hot=False, w=None):
    w = w or max(1.2, 0.1 * len(t) + 0.45)
    if hot:
        b = box(s, x, y, w, 0.38, grad=(BLUE, CYAN), radius=0.5)
    else:
        b = box(s, x, y, w, 0.38, fill=None, line="3A3A44" if dark else "C9C9C2", radius=0.5)
    text(s, x, y, w, 0.38, t, size=11, color="FFFFFF" if (dark or hot) else INK, bold=hot, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    return w


def shot(s, name, x, y, w, side=False, rotation=0, frame=True, dark=True, crop_bottom=0.0):
    """Captura do app; side=False corta a barra lateral (372 de 2040 px)."""
    f = IMG / f"{name}.jpg"
    ratio_w = 2040 if side else 1668
    h = w * (1230 * (1 - crop_bottom)) / ratio_w
    if frame:
        pad = 0.07
        fr = box(s, x - pad, y - pad, w + 2 * pad, h + 2 * pad, fill="2A2A33" if dark else "FFFFFF", line="3A3A44" if dark else "DDDDD6", radius=0.04)
        fr.rotation = rotation
    pic = s.shapes.add_picture(str(f), Inches(x), Inches(y), Inches(w), Inches(h))
    if not side:
        pic.crop_left = 372 / 2040
    if crop_bottom:
        pic.crop_bottom = crop_bottom
    pic.rotation = rotation
    return h


def footer(s, n, dark=True):
    text(s, 0.6, 7.05, 6, 0.3, "Moulis Advisory · Diagnóstico de Maturidade de Dados", size=9, color="5E5E70" if dark else "9A9AA2")
    text(s, 11.9, 7.05, 0.8, 0.3, f"{n:02d}", size=9, color="5E5E70" if dark else "9A9AA2", align=PP_ALIGN.RIGHT)


def brand(s, x=0.6, y=0.5):
    b = box(s, x, y, 0.36, 0.36, fill="FFFFFF", radius=0.22)
    text(s, x, y, 0.36, 0.36, "M", size=13, color=INK, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.47, y - 0.01, 2, 0.4, "moulis", size=18, color="FFFFFF", bold=True, anchor=MSO_ANCHOR.MIDDLE)


# ----------------------------------------------------------------- slides
def build():
    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H

    # 1 · capa
    s = new_slide(prs, True, [(200, 120, 520, BL, 150), (1700, 640, 460, VI, 120), (700, 1100, 360, CY, 70)],
                  "Abertura. A promessa em uma frase: o diagnóstico mostra onde os dados estão, o que trava o resultado e onde investir primeiro — em semanas, não em meses.")
    brand(s)
    text(s, 0.6, 1.45, 6.7, 3.2, [[("Pare de adivinhar", {})], [("por onde", {"color": ACC_D})], [("começar.", {"color": ACC_D})]], size=52, bold=True, spacing=0.92)
    text(s, 0.6, 4.35, 6.2, 1.2, "O Diagnóstico de Maturidade de Dados mostra onde os dados da empresa estão, o que trava o resultado e onde investir primeiro — em semanas.", size=16, color=G1, spacing=1.25)
    x = 0.6
    x += tag(s, x, 5.65, "Diagnóstico em ~40 min", hot=True, w=2.45) + 0.15
    x += tag(s, x, 5.65, "Ganho × esforço por área", w=2.55) + 0.15
    tag(s, x, 5.65, "Plano de 90 dias", w=1.85)
    shot(s, "14-priorizacao", 7.65, 2.0, 5.15, rotation=-4)

    # 2 · cenário
    s = new_slide(prs, False, [], "Contexto de mercado. Muita IA em uso e pouco retorno: a base de dados não acompanhou. Fontes no último slide; números de pesquisas diferentes não se somam.")
    kicker(s, 0.6, 0.55, "O cenário", "6B6B75")
    text(s, 0.6, 0.95, 12, 1.6, [[("A IA chegou. ", {}), ("A base de dados, não.", {"color": ACC_L})]], size=44, color=INK, bold=True)
    stats = [("88%", "das empresas já usam IA em ao menos uma área — só 1 em 3 começou a escalar.¹"),
             ("25%", "das iniciativas de IA entregaram o retorno esperado.²"),
             ("60%", "dos projetos de IA sem dados preparados devem ser abandonados até 2026.³"),
             ("87%", "das empresas brasileiras estudadas não têm política de governança de IA.⁴")]
    for i, (n, t) in enumerate(stats):
        x = 0.6 + i * 3.1
        box(s, x, 2.45, 2.85, 0.04, fill=INK, radius=0, shape=MSO_SHAPE.RECTANGLE)
        text(s, x, 2.7, 2.9, 1.3, n, size=64, color=INK, bold=True)
        text(s, x, 4.05, 2.7, 1.6, t, size=14, color=G3, spacing=1.2)
    box(s, 0, 5.75, 13.333, 1.75, fill=NIGHT, radius=0, shape=MSO_SHAPE.RECTANGLE)
    text(s, 0.6, 5.95, 2.4, 1.2, "70%", size=56, color=ACC_D, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 3.0, 6.0, 9.7, 1.2, [[("dos desafios de IA são de pessoas e processos, não de algoritmo.⁵ ", {"color": "D4D4E0"}), ("Sem governança, a IA só acelera o erro.", {"bold": True})]], size=18, color="FFFFFF", anchor=MSO_ANCHOR.MIDDLE, spacing=1.2)

    # 3 · a ideia
    s = new_slide(prs, True, [(1700, 100, 480, VI, 110)], "A proposta em três verbos. Medir antes de investir; priorizar pelo ganho, não pelo atraso; executar com um plano do tamanho do time.")
    kicker(s, 0.6, 0.55, "A ideia")
    text(s, 0.6, 0.95, 12, 0.9, "Antes de investir em BI, automação ou IA, a empresa precisa saber três coisas.", size=26, color="FFFFFF", bold=True)
    cols = [("01", "Medir.", "Um diagnóstico objetivo mostra o nível de maturidade de 1 a 5 e o que impede o próximo nível.", ["Nível 1–5", "8 capacidades", "Qualidade por área"]),
            ("02", "Priorizar.", "A diretoria estima em faixas quanto cada área movimenta. O app cruza ganho e esforço e sugere a ordem.", ["Ganho × esforço", "Ordem de ataque"]),
            ("03", "Executar.", "Plano de 90 dias em três ondas, do tamanho do time, com responsável, entregável e prazo.", ["Plano de 90 dias", "Prioridades"])]
    for i, (k, v, d, tags) in enumerate(cols):
        x = 0.6 + i * 4.15
        box(s, x, 2.25, 3.85, 4.4, fill="121219", line="24242E", radius=0.05)
        box(s, x, 2.25, 3.85, 0.07, grad=(BLUE, CYAN), radius=0, shape=MSO_SHAPE.RECTANGLE)
        text(s, x + 0.35, 2.55, 3, 0.8, k, size=36, color="4A4A5C", bold=True)
        text(s, x + 0.35, 3.3, 3.3, 0.8, [[(v[:-1], {}), (".", {"color": ACC_D})]], size=38, color="FFFFFF", bold=True)
        text(s, x + 0.35, 4.2, 3.2, 1.5, d, size=14, color=G1, spacing=1.25)
        yy = 5.75
        xx = x + 0.35
        for t in tags:
            tw = 0.09 * len(t) + 0.45
            if xx + tw > x + 3.6:
                xx, yy = x + 0.35, yy + 0.45
            tag(s, xx, yy, t, w=tw)
            xx += tw + 0.1
    footer(s, 3)

    # 4 · entregas
    s = new_slide(prs, False, [], "O que a empresa leva para casa. Destaque o plano de 90 dias e a priorização: são o que a diretoria usa na semana seguinte.")
    kicker(s, 0.6, 0.55, "O que a empresa recebe", "6B6B75")
    text(s, 0.6, 0.95, 12, 1.0, [[("Seis entregas. ", {}), ("Uma decisão clara.", {"color": ACC_L})]], size=40, color=INK, bold=True)
    items = [("Nível de maturidade, de 1 a 5", "E o que impede o próximo nível, em linguagem de gestão."),
             ("Mapa do que está quebrado", "8 capacidades e a qualidade dos dados em cada área."),
             ("Plano de 90 dias", "Três ondas: o porquê, o responsável, o entregável e o prazo de cada passo."),
             ("Priorização das áreas", "Ganho estimado × esforço e a ordem de ataque decidida pela diretoria."),
             ("Responsável pela condução", "Quem conduz o diagnóstico na empresa, com o apoio de que precisa."),
             ("Glossário e assistente", "Uma definição por indicador, com dono, e um assistente que explica e redige.")]
    for i, (t, d) in enumerate(items):
        x = 0.6 + (i % 3) * 4.15
        y = 2.2 + (i // 3) * 2.35
        box(s, x, y, 3.9, 2.1, fill="FFFFFF", radius=0.06)
        box(s, x, y, 0.07, 2.1, grad=(BLUE, VIOLET, 90), radius=0, shape=MSO_SHAPE.RECTANGLE)
        text(s, x + 0.35, y + 0.28, 3, 0.4, f"{i + 1:02d}", size=12, color="9A9AA6", bold=True)
        text(s, x + 0.35, y + 0.6, 3.4, 0.6, t, size=16, color=INK, bold=True, spacing=1.0)
        text(s, x + 0.35, y + 1.32, 3.35, 0.75, d, size=12.5, color=G3, spacing=1.15)
    footer(s, 4, dark=False)

    # 5..8 · produto
    product = [
        ("05-perguntas", "Diagnóstico", "Perguntas que qualquer gestor responde.", ["Quatro níveis por pergunta, com exemplos do setor.", "“Não sei” vale: vira um ponto a investigar.", "Responder conversando: o assistente entrevista e marca as opções para revisar.", "Tudo salvo na hora; dá para fazer em partes."],
         "Mostre que o diagnóstico é para gestores, não para especialistas. O assistente pode conduzir em forma de conversa."),
        ("09-plano", "Relatório e plano", "Do resultado ao próximo passo, na mesma tela.", ["Nível atribuído e o que o limita.", "Leitura executiva escrita pelo assistente.", "Cada passo: onde estamos, por que importa, aonde chegar e como fazer.", "Exportação em PDF para a reunião."],
         "O relatório já sai com o plano. Cada passo explica o porquê em linguagem de negócio."),
        ("14-priorizacao", "Priorização", "A área mais atrasada nem sempre é a que traz mais resultado.", ["A diretoria estima o ganho em faixas — sem número exato.", "Gráfico ganho × esforço e recomendação de por onde começar.", "A decisão final é da diretoria: ela reordena e registra o porquê.", "Resumo pronto para a reunião."],
         "Diferencial principal. Junta a visão técnica do diagnóstico com a visão de negócio da diretoria. A ordem final é sempre da diretoria."),
        ("19-tour", "Autonomia", "Cada tela se explica sozinha.", ["Tour guiado: destaca cada parte da tela com um texto curto.", "Assistente de IA em todas as telas: explica, interpreta, redige.", "O nível é calculado por regras transparentes — a IA não decide.", "Cada empresa vê só os próprios dados."],
         "A empresa usa sem depender da consultoria a cada passo. A IA ajuda, mas não decide o resultado."),
    ]
    for i, (img, k, title, bullets, notes) in enumerate(product):
        n = 5 + i
        s = new_slide(prs, True, [(1750, 900, 520, BL if i % 2 == 0 else VI, 110)], notes)
        kicker(s, 0.6, 0.55, f"O produto · {k}")
        text(s, 0.6, 0.95, 4.9, 2.0, title, size=32, color="FFFFFF", bold=True, spacing=1.0)
        yy = 3.0
        for b in bullets:
            box(s, 0.6, yy + 0.11, 0.12, 0.12, grad=(BLUE, CYAN), radius=0.5, shape=MSO_SHAPE.OVAL)
            text(s, 0.92, yy, 4.4, 0.8, b, size=14, color=G1, spacing=1.2)
            yy += 0.82
        shot(s, img, 5.95, 1.15, 6.8, side=(img == "19-tour"), rotation=0)
        footer(s, n)

    # 9 · diferenciais
    s = new_slide(prs, False, [], "Por que escolher este produto. Use os três primeiros como mensagem principal: velocidade, foco no dinheiro e plano executável.")
    kicker(s, 0.6, 0.55, "Por que é diferente", "6B6B75")
    text(s, 0.6, 0.95, 12, 1.0, [[("Feito para ", {}), ("decidir", {"color": ACC_L}), (", não para enfeitar slide.", {})]], size=40, color=INK, bold=True)
    strengths = [("Semanas, não meses", "Diagnóstico objetivo de cerca de 40 minutos no lugar de meses de entrevistas."),
                 ("Onde está o dinheiro", "A primeira área a atacar é a que traz mais resultado, não a mais atrasada."),
                 ("Plano pronto para executar", "90 dias em três ondas, com responsável e prazo."),
                 ("IA que conduz, não decide", "O assistente explica e redige; o nível segue regras transparentes."),
                 ("Feito para empresas médias", "DAMA, DCAM, DGI e NIST adaptados a times de uma ou duas pessoas."),
                 ("Autonomia desde o 1º acesso", "Tour guiado em cada tela, sem manual."),
                 ("Fala a língua da diretoria", "Leitura executiva e resumo da priorização prontos."),
                 ("Seguro por padrão", "Cada empresa vê só os próprios dados; senhas bloqueadas no chat.")]
    for i, (t, d) in enumerate(strengths):
        x = 0.6 + (i % 4) * 3.1
        y = 2.2 + (i // 4) * 2.35
        box(s, x, y, 2.9, 2.15, fill="FFFFFF", radius=0.06)
        box(s, x, y, 2.9, 0.07, grad=(BLUE, CYAN), radius=0, shape=MSO_SHAPE.RECTANGLE)
        text(s, x + 0.28, y + 0.3, 2.4, 0.4, f"{i + 1:02d}", size=11, color="9A9AA6", bold=True)
        text(s, x + 0.28, y + 0.6, 2.45, 0.6, t, size=15, color=INK, bold=True, spacing=1.0)
        text(s, x + 0.28, y + 1.32, 2.4, 0.8, d, size=11.5, color=G3, spacing=1.12)
    footer(s, 9, dark=False)

    # 10 · como funciona
    s = new_slide(prs, True, [(150, 150, 480, VI, 110), (1800, 500, 420, CY, 70)], "Cronograma de um piloto. A empresa responde no próprio ritmo; a diretoria participa em dois momentos curtos: priorização e reunião de resultado.")
    kicker(s, 0.6, 0.55, "Como funciona")
    text(s, 0.6, 0.95, 12, 1.4, [[("De meses para ", {}), ("semanas.", {"color": ACC_D})]], size=52, color="FFFFFF", bold=True)
    box(s, 0.6, 3.05, 12.1, 0.05, grad=(BLUE, CYAN), radius=0, shape=MSO_SHAPE.RECTANGLE)
    steps = [("Semana 0", "Início", "30 minutos: acesso, tour guiado e contexto da empresa."),
             ("Semana 1", "Diagnóstico", "A empresa responde com as áreas, no próprio ritmo."),
             ("Semana 2", "Priorização", "A diretoria estima o ganho por área e decide a ordem."),
             ("Semana 3", "Plano", "Relatório, ordem de ataque e os primeiros passos com responsável.")]
    for i, (w, t, d) in enumerate(steps):
        x = 0.6 + i * 3.1
        box(s, x, 2.9, 0.34, 0.34, fill=NIGHT, line="FFFFFF", radius=0.5, shape=MSO_SHAPE.OVAL)
        text(s, x, 3.55, 2.8, 0.4, w.upper(), size=11, color="9C9CB4", bold=True)
        text(s, x, 3.95, 2.8, 0.6, t, size=24, color="FFFFFF", bold=True)
        text(s, x, 4.6, 2.75, 1.2, d, size=14, color=G1, spacing=1.2)
    footer(s, 10)

    # 11 · valor
    s = new_slide(prs, False, [], "Ordem de grandeza do que está em jogo. Não é promessa: é o tamanho do prêmio se dados melhores ajudarem a recuperar de 0,5% a 2% da receita (ruptura, desconto indevido, inadimplência, retrabalho).")
    kicker(s, 0.6, 0.55, "Ordem de grandeza", "6B6B75")
    text(s, 0.6, 0.95, 12, 1.0, [[("Quanto vale ", {}), ("1% da receita", {"color": ACC_L}), ("?", {})]], size=40, color=INK, bold=True)
    revs = [20e6, 50e6, 100e6, 200e6]
    pcts = [0.005, 0.01, 0.02]

    def brl(v):
        return f"R$ {v / 1e6:.1f} mi".replace(".0 mi", " mi").replace(".", ",") if v >= 1e6 else f"R$ {round(v / 1e3):.0f} mil"

    rows, cols = len(revs) + 1, len(pcts) + 1
    tbl = s.shapes.add_table(rows, cols, Inches(0.6), Inches(2.25), Inches(8.2), Inches(3.6)).table
    heads = ["Receita anual"] + [f"{p * 100:.1f}%".replace(".0%", "%").replace(".", ",") + " da receita" for p in pcts]
    for c, h in enumerate(heads):
        cell = tbl.cell(0, c)
        cell.text = h
        cell.fill.solid()
        cell.fill.fore_color.rgb = rgb(NIGHT)
    for r, v in enumerate(revs, start=1):
        vals = [brl(v)] + [brl(v * p) for p in pcts]
        for c, t in enumerate(vals):
            cell = tbl.cell(r, c)
            cell.text = t
            cell.fill.solid()
            cell.fill.fore_color.rgb = rgb("FFFFFF" if r % 2 else "F7F7F4")
    for r in range(rows):
        for c in range(cols):
            p = tbl.cell(r, c).text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if c == 0 else PP_ALIGN.RIGHT
            for run in p.runs:
                run.font.name = FONT
                run.font.size = Pt(15 if r else 12)
                run.font.bold = r == 0 or c == 0
                run.font.color.rgb = rgb("FFFFFF" if r == 0 else INK)
    box(s, 9.2, 2.25, 3.5, 3.6, fill=NIGHT, radius=0.06)
    text(s, 9.5, 2.55, 2.9, 3.0, [[("A Priorização mostra quanto está em jogo ", {}), ("em cada área", {"color": ACC_D}), (" — e por onde começar para chegar lá primeiro.", {})]], size=18, color="FFFFFF", bold=True, spacing=1.2)
    text(s, 0.6, 6.0, 12, 0.5, "O prêmio se dados melhores ajudarem a recuperar de 0,5% a 2% da receita. Exercício de ordem de grandeza, não promessa.", size=11, color="75757F")
    footer(s, 11, dark=False)

    # 12 · chamada
    s = new_slide(prs, True, [(300, 900, 560, BL, 140), (1650, 200, 520, VI, 130), (1100, 1000, 380, CY, 80)], "Fechamento: proposta de piloto de 3 semanas. Combine a data do início (30 minutos) e quem será o responsável pela condução na empresa.")
    brand(s)
    text(s, 0.6, 1.7, 12, 1.6, [[("Comece pelo ", {}), ("diagnóstico.", {"color": ACC_D})]], size=60, color="FFFFFF", bold=True)
    text(s, 0.6, 3.25, 9.5, 1.2, "Em três semanas a sua empresa sabe onde os dados estão, o que trava o resultado e onde investir primeiro — com um plano pronto para executar.", size=20, color=G1, spacing=1.25)
    b = box(s, 0.6, 4.85, 3.6, 0.62, grad=(BLUE, CYAN), radius=0.5)
    text(s, 0.6, 4.85, 3.6, 0.62, "Piloto de 3 semanas", size=16, color="FFFFFF", bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    box(s, 4.4, 4.85, 3.9, 0.62, fill=None, line="FFFFFF", radius=0.5)
    text(s, 4.4, 4.85, 3.9, 0.62, "Fale com a Moulis Advisory", size=16, color="FFFFFF", bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    footer(s, 12)

    # 13 · fontes
    s = new_slide(prs, True, [], "Fontes dos números citados.")
    kicker(s, 0.6, 0.55, "Fontes")
    src = ["1. McKinsey & Company, The state of AI in 2025 (nov/2025).",
           "2. IBM Institute for Business Value, 2025 CEO Study (mai/2025), 2.000 CEOs.",
           "3. Gartner, Lack of AI-Ready Data Puts AI Projects at Risk (fev/2025) — previsão.",
           "4. IBM / Ponemon Institute, Cost of a Data Breach Report 2025 — Brasil (jul/2025).",
           "5. BCG, AI Adoption in 2024: 74% of Companies Struggle to Achieve and Scale Value (out/2024).",
           "Pesquisas com populações e métodos diferentes; os números não se somam. Valores em reais são exercícios de ordem de grandeza."]
    text(s, 0.6, 1.1, 12, 5, [[(t, {"space": 10})] for t in src], size=15, color=G1, spacing=1.2)
    footer(s, 13)

    prs.save(OUT)
    print(f"{OUT.relative_to(ROOT)} gerado com {len(prs.slides)} slides")


if __name__ == "__main__":
    build()
