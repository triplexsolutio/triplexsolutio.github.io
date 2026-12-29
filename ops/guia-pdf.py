"""Build the offline guide from content/aula.json. Run python ops/guia-pdf.py.

The published file always uses triplexsolutio.dev. Pass --local-links to
generate a separate localhost copy for QA. Neither mode deploys files.
Requires Python 3.10+, Pillow and ReportLab.
"""
import argparse
import json
import os
import re
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

import reportlab
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "content/aula.json"
TARGET = ROOT / "muestras/guia-ia.pdf"
LOCAL_TARGET = ROOT / "outputs/qa/guia-ia-local.pdf"
GUIDE_PATH = "/guia-gratuita-de-ia"
W, H = A4
LEFT = 38
RIGHT = W - LEFT
INNER = RIGHT - LEFT
NIGHT, PANEL, RULE = "#070E20", "#10233C", "#254159"
WHITE, ICE, MUTED, CYAN = "#F5FAFF", "#D5E4F2", "#A9BDCF", "#56E2FF"
REGULAR, BOLD = "TS-Regular", "TS-Bold"
EDIT_GROUP = "Montaje y publicación"
STRIPS = {
    1: [("espada", "Protagonistas"), ("portales", "Habilidades"), ("salto", "Escenario")],
    2: [
        ("ficha-heracles", "Ficha de Berserker"),
        ("ficha-gilgamesh", "Ficha de Gilgamesh"),
    ],
    4: [("lanzamiento", "Ataque"), ("apoyo", "Respuesta"), ("cruce", "Avance")],
    5: [
        ("muelle", "Plano general"),
        ("angulo", "Contrapicado"),
        ("detalle", "Detalle"),
        ("esquiva", "Primer plano"),
    ],
    7: [
        ("rayo-horizontal", "Vídeo horizontal   /   16:9"),
        ("portada-ichigo", "Portada ilustrada   /   9:16"),
    ],
}


def register_fonts():
    system = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    fallback = Path(reportlab.__file__).parent / "fonts"
    for role, name, alt in ((REGULAR, "Regular", "Vera"), (BOLD, "Bold", "VeraBd")):
        font = system / f"Inter-{name}-slnt=0.ttf"
        pdfmetrics.registerFont(TTFont(role, str(font if font.exists() else fallback / (alt + ".ttf"))))


@lru_cache(maxsize=24)
def photo(src):
    """Keep local source images untouched. Use a JPEG stream for the email PDF."""
    path = (ROOT / src.lstrip("/")).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError(f"Image outside the site: {src}")
    with Image.open(path) as im:
        if im.format == "JPEG":
            return ImageReader(str(path))
        if im.mode == "RGBA":
            return ImageReader(im.copy())
        stream = BytesIO()
        im.convert("RGB").save(stream, "JPEG", quality=89, optimize=True)
        return ImageReader(stream)


def lines(text, size, width, font=REGULAR):
    wrapped = simpleSplit(text, font, size, width)
    if any(pdfmetrics.stringWidth(s, font, size) > width + .1 for s in wrapped):
        raise ValueError(f"Unbreakable text wider than {width:g}pt in {text!r}")
    return wrapped


class Guide:
    def __init__(self, content, output, *, public_links=True):
        self.content = content
        origin = "https://triplexsolutio.dev" if public_links else "http://localhost:8077"
        self.guide_url = origin+GUIDE_PATH
        self.pack_url = self.guide_url+"#pack"
        self.pdf = Canvas(output, pagesize=A4, invariant=1, pageCompression=1, lang="es")
        self.pdf.setTitle("Crea imágenes y vídeos con IA en 7 pasos")
        self.pdf.setAuthor("TriplexSolutio")
        self.pdf.setSubject("Guía práctica de creación visual con IA")
        self.skills = {s["id"]: s for s in content["skills"]}
        self.higgsfield = content["higgsfield"]
        self.windsor = content["windsor"]
        for href, host in ((self.higgsfield, "higgsfield.ai"), (self.windsor, "windsor.ai")):
            address = urlsplit(href)
            if address.scheme != "https" or address.netloc != host:
                raise ValueError(f"Invalid {host} link in guide.")

    def rect(self, x, top, width, height, color):
        self.pdf.setFillColor(HexColor(color))
        self.pdf.rect(x, H-top-height, width, height, fill=1, stroke=0)

    def line(self, text, x, top, size=12, color=WHITE, font=REGULAR, *, right=False):
        width = pdfmetrics.stringWidth(text, font, size)
        x = x - width if right else x
        if x < 0 or x + width > W or top + size > H:
            raise ValueError(f"Outside paper: {text!r}")
        self.pdf.setFont(font, size)
        self.pdf.setFillColor(HexColor(color))
        self.pdf.drawString(x, H-top-size*.82, text)
        return x + width

    def paragraph(self, rows, x, top, size, leading, color=ICE, font=REGULAR):
        for text in rows:
            self.line(text, x, top, size, color, font)
            top += leading
        return top

    def picture(self, src, x, top, width, height):
        reader = photo(src)
        iw, ih = reader.getSize()
        scale = max(width/iw, height/ih)
        y = H - top - height
        self.pdf.saveState()
        frame = self.pdf.beginPath()
        frame.rect(x, y, width, height)
        self.pdf.clipPath(frame, stroke=0)
        self.pdf.drawImage(reader, x+(width-iw*scale)/2, y+(height-ih*scale)/2,
                           iw*scale, ih*scale, mask="auto")
        self.pdf.restoreState()

    def link(self, key, start, top, end, height):
        self.pdf.linkRect("", key, (start, H-top-height, end, H-top), relative=0, thickness=0)

    def external(self, label, href, x, top, size=10.5, *, right=False):
        if right:
            x -= pdfmetrics.stringWidth(label, BOLD, size)
        end = self.line(label, x, top, size, CYAN, BOLD)
        self.rect(x, top+size+2, end-x, .5, CYAN)
        self.pdf.linkURL(href, (x, H-top-size-8, end, H-top+6), thickness=0)

    def page(self, key, title, section):
        c = self.pdf
        c.bookmarkPage(key)
        c.addOutlineEntry(title, key)
        self.rect(0, 0, W, H, NIGHT)
        self.picture("art/triplexsolutio.webp", LEFT, 23, 23, 23)
        start = self.line("Triplex", LEFT+29, 28, 14, WHITE, BOLD)
        self.line("Solutio", start, 28, 14, CYAN, BOLD)
        self.line(section, RIGHT, 29, 10, MUTED, BOLD, right=True)
        self.rect(LEFT, 59, INNER, .65, RULE)
        self.rect(LEFT, H-48, INNER, .65, RULE)
        if key == "start":
            self.external("Abrir la guía en la web", self.guide_url, LEFT, H-35)
        else:
            self.line("Volver al índice", LEFT, H-35, 10, CYAN, BOLD)
            self.link("start", LEFT, H-44, LEFT+96, 27)
        if key == "s3":
            self.line("Ver vídeo y fondo de pantalla", LEFT+130, H-35, 10, CYAN, BOLD)
            self.link("s3options", LEFT+130, H-44, LEFT+284, 27)
        if key in ("skills", "edicion"):
            self.external("Ver el pack en la web", self.pack_url, RIGHT-40, H-35, right=True)
        elif key != "start":
            self.external("Abrir la guía en la web", self.guide_url, RIGHT-40, H-35, right=True)
        self.line(f"{c.getPageNumber():02d}", RIGHT, H-36, 12, WHITE, BOLD, right=True)

    def cover(self):
        self.page("start", "Portada e índice", "GUÍA PRÁCTICA     /     IMAGEN + VÍDEO")
        self.picture("/muestras/aula/choque.webp", LEFT, 76, INNER, INNER*9/16)
        self.line("FOTOGRAMA DE UN REEL DE TRIPLEXSOLUTIO", LEFT, 379, 10, MUTED, BOLD)
        self.line("Crea imágenes y", LEFT, 414, 46, WHITE, BOLD)
        self.line("vídeos con IA", LEFT, 465, 46, WHITE, BOLD)
        self.line("en 7 pasos.", LEFT, 516, 46, CYAN, BOLD)
        text = ("En el paso 3 tendrás una imagen. Sigue hasta el 7 para publicar "
                "tu vídeo y analizar cómo funciona. Pulsa los nombres con $ para ver el pack completo.")
        self.paragraph(lines(text, 14, INNER), LEFT, 585, 14, 19.5)
        self.line("IR A UN PASO", LEFT, 655, 10, CYAN, BOLD)
        names = [s["title"] for s in self.content["steps"]] + ["Skills del pack"]
        size = min(11.5, (INNER/2-41) / max(pdfmetrics.stringWidth(t, BOLD, 1) for t in names))
        for i, name in enumerate(names):
            x = LEFT + (i // 4) * (INNER/2+12)
            y = 677 + (i % 4) * 26
            self.rect(x, y, INNER/2-12, .5, RULE)
            self.line(f"{i+1:02d}" if i < 7 else "+", x, y+7, 11.5, CYAN, BOLD)
            self.line(name, x+29, y+7, size, WHITE, BOLD)
            if i < 7:
                self.link(f"s{i+1}", x, y, x+INNER/2-12, 25)
            else:
                self.pdf.linkURL(self.pack_url, (x, H-y-25, x+INNER/2-12, H-y), thickness=0)
        self.pdf.showPage()

    def settings(self, top, width, height):
        self.rect(LEFT, top, width, height, PANEL)
        self.line("MIS AJUSTES", LEFT+14, top+15, 10.5, CYAN, BOLD)
        self.external("Abrir Higgsfield", self.higgsfield, LEFT+width-14, top+15, right=True)
        fields = [
            ("Modelo", "Kling 4.5 Preview"),
            ("Modo", "Precision"),
            ("Entrada", "Solo texto"),
            ("Duración", "32 segundos"),
            ("Prueba", "480p Draft"),
            ("Formato", "16:9 horizontal"),
            ("Resultados", "1"),
        ]
        y = top+39
        leading = (height-45)/len(fields)
        for label, value in fields:
            self.rect(LEFT+14, y, width-28, .5, RULE)
            self.line(label, LEFT+14, y+7, 13, ICE)
            self.line(value, LEFT+width-14, y+7, 13, WHITE, BOLD, right=True)
            y += leading

    def prompt(self, rows, x, top, size, leading, color=WHITE):
        """Link skill names to the pack and Windsor.ai to the partner URL."""
        for row in rows:
            start = 0
            text = self.pdf.beginText(x, H-top-size*.82)
            text.setFont(REGULAR, size)
            text.setFillColor(HexColor(color))
            for match in re.finditer(r"\$([a-z0-9-]+)|\bWindsor\.ai\b", row):
                slug = match[1]
                if slug and slug not in self.skills:
                    raise ValueError(f"Unknown skill in prompt: {slug}")
                text.textOut(row[start:match.start()])
                left = text.getX()
                text.setFillColor(HexColor(CYAN))
                text.textOut(match[0])
                text.setFillColor(HexColor(color))
                right = text.getX()
                self.rect(left, top+size+2, right-left, .5, CYAN)
                self.pdf.linkURL(self.pack_url if slug else self.windsor,
                                 (left, H-top-size-4, right, H-top+2), thickness=0)
                start = match.end()
            text.textOut(row[start:])
            self.pdf.drawText(text)
            top += leading
        return top

    def progress(self, n):
        for i in range(7):
            self.rect(LEFT+i*(INNER+4)/7, 59, (INNER+4)/7-4, 2, CYAN if i < n else RULE)

    def image_rows(self, n, step):
        if n == 3:
            frames = [(step["image"], "")]
        else:
            frames = [(f"/muestras/aula/{name}.webp", label) for name, label in STRIPS.get(n, [])]
        if n in (1, 4):
            groups = [frames[:1], frames[1:]]
        elif n == 5:
            groups = [frames[:2], frames[2:]]
        else:
            groups = [frames] if frames else []
        rows = []
        for group in groups:
            ratios = []
            for path, _ in group:
                iw, ih = photo(path).getSize()
                ratios.append(iw/ih)
            max_h = (INNER-8*(len(group)-1))/sum(ratios)
            rows.append((group, ratios, max_h))
        return rows

    def draw_rows(self, rows, y, scale):
        """Keep whole images visible, even when portrait sheets are paired."""
        for group, ratios, max_h in rows:
            h = max_h*scale
            x = (W-h*sum(ratios)-8*(len(group)-1))/2
            for (src, label), ratio in zip(group, ratios):
                width = ratio*h
                self.picture(src, x, y, width, h)
                if label:
                    size = min(11.5, width/pdfmetrics.stringWidth(label, BOLD, 1))
                    self.line(label, x, y+h+7, size, MUTED, BOLD)
                else:
                    for j, style in enumerate(("Anime", "Fotorrealismo", "CGI 3D")):
                        center = x+width*(j+.5)/3
                        left = center-pdfmetrics.stringWidth(style, BOLD, 11.5)/2
                        self.line(style, left, y+h+7, 11.5, MUTED, BOLD)
                x += width+8
            y += h+30

    def prompt_panel(self, label, rows, y, size, leading, *, higgsfield=False, width=INNER):
        height = 55+len(rows)*leading
        inset = 18 if width == INNER else 14
        self.rect(LEFT, y, width, height, PANEL)
        self.rect(LEFT, y, 3, height, CYAN)
        self.line(label, LEFT+inset, y+14, 15, CYAN, BOLD)
        if higgsfield:
            self.external("Abrir Higgsfield", self.higgsfield, RIGHT-18, y+17, right=True)
        self.prompt(rows, LEFT+inset, y+41, size, leading)
        return y+height

    def publication(self, row, prompt, start):
        # Keep both paragraphs together so they can be selected in one pass.
        frame_h = row[2]
        image_h = frame_h+30
        for size in (16, 15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12):
            leading = size*1.35
            paragraphs = [lines(p, size, INNER-36) for p in prompt.split("\n\n")]
            panel_h = 64+leading*sum(map(len, paragraphs))+11*(len(paragraphs)-1)
            gap = (H-67-start-image_h-panel_h)/2
            if gap >= 16:
                break
        else:
            raise ValueError("The publication prompt is too long to fit.")
        self.draw_rows([row], start+gap, 1)
        top = start+image_h+2*gap
        self.rect(LEFT, top, INNER, panel_h, PANEL)
        self.rect(LEFT, top, 3, panel_h, CYAN)
        self.line("Prompt de ejemplo", LEFT+18, top+17, 15, CYAN, BOLD)

        label = "Analizar en Windsor.ai"
        width = pdfmetrics.stringWidth(label, BOLD, 12)+24
        x = RIGHT-16-width
        self.rect(x, top+10, width, 30, CYAN)
        self.line(label, x+12, top+19, 12, NIGHT, BOLD)
        self.pdf.linkURL(self.windsor, (x, H-top-40, x+width, H-top-10), thickness=0)
        y = top+51
        for paragraph in paragraphs:
            y = self.prompt(paragraph, LEFT+18, y, size, leading)+11

    def step(self, n, step):
        self.page(f"s{n}", f"{n}. {step['title']}", f"PASO   {n:02d}   /   07")
        self.progress(n)
        title_size = min(34, INNER / pdfmetrics.stringWidth(step["title"], BOLD, 1))
        self.line(step["title"], LEFT, 80, title_size, WHITE, BOLD)
        intro = step.get("intro", "")
        intro_rows = lines(intro, 16, INNER) if intro else []
        start = self.prompt(intro_rows, LEFT, 94+title_size, 16, 22, ICE)
        rows = self.image_rows(n, step)
        if n == 7:
            self.publication(rows[0], step["prompt"], start)
            self.pdf.showPage()
            return
        alternate = step["options"][0] if n == 2 else None
        for size in (17, 16.5, 16, 15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12, 11.5):
            leading = size*1.36
            prompt = lines(step["prompt"], size, INNER-36)
            extra = lines(alternate["prompt"], size, INNER-36) if alternate else []
            excerpt = lines(step["excerpt"], size, INNER-36) if step.get("excerpt") else []
            panels = 55+len(prompt)*leading
            if extra:
                panels += 83+len(extra)*leading
            if excerpt:
                panels += 66+len(excerpt)*leading
            room = H-67-start-panels
            if rows:
                max_h = sum(h for _, _, h in rows)
                captions = 30*len(rows)
                scale = min(1, (room-34-captions)/max_h)
                if scale < {1: .75, 2: .60, 3: .97, 4: .75}.get(n,.85):
                    continue
                height = max_h*scale+captions
            else:
                height = 235
            gap = (room-height)/2
            if gap >= 16:
                break
        else:
            raise ValueError(f"Step {n}: reduce the copy to keep a legible layout.")
        if rows:
            self.draw_rows(rows, start+gap, scale)
        else:
            self.settings(start+gap, INNER, height)
        label = {2: "Con imágenes", 3: "Prompt para un carrusel"}.get(n, "Prompt de ejemplo")
        y = self.prompt_panel(label, prompt, start+gap*2+height, size, leading, higgsfield=n == 3)
        if extra:
            self.rect(LEFT, y+14, INNER, .65, RULE)
            self.prompt_panel(alternate["label"], extra, y+28, size, leading)
        if excerpt:
            self.line("Fragmento original para Kling · 2,5 a 5,5 s", LEFT, y+23, 14, CYAN, BOLD)
            self.paragraph(excerpt, LEFT, y+50, size, leading, ICE)
        self.pdf.showPage()

    def image_options(self, step):
        self.page("s3options", "3. Vídeo y fondo de pantalla", "PASO   03   /   07")
        self.progress(3)
        options = step["options"]
        if len(options) != 2:
            raise ValueError("Expected two additional image prompts in step 3.")
        row_h = (H-67-88-32)/2
        for i, option in enumerate(options):
            y = 88+i*(row_h+32)
            if i:
                self.rect(LEFT, y-16, INNER, .65, RULE)
            iw, ih = photo(option["image"]).getSize()
            width = row_h*iw/ih
            x = LEFT+width+18
            col = RIGHT-x
            for size in (17, 16.5, 16, 15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12):
                leading = size*1.36
                prompt = lines(option["prompt"], size, col-30)
                prompt_h = 30+len(prompt)*leading
                if prompt_h+44 <= row_h:
                    break
            else:
                raise ValueError(f"Image prompt {i+1} is too long.")
            self.picture(option["image"], LEFT, y, width, row_h)
            y += (row_h-44-prompt_h)/2
            self.line(option["label"], x, y, 22, WHITE, BOLD)
            y += 44
            self.rect(x, y, col, prompt_h, PANEL)
            self.rect(x, y, 3, prompt_h, CYAN)
            self.prompt(prompt, x+15, y+15, size, leading)
        self.pdf.showPage()

    def directory(self):
        skills = self.content["skills"]
        groups = [
            ("Imagen y dirección",
             "Una skill es un conjunto de instrucciones que Codex puede reutilizar. "
             "Si tu personaje cambia de aspecto al girar, por ejemplo, usa Character "
             "Sheet para fijar sus rasgos antes de generar otro plano.",
             "Para crear una escena de acción, empieza por Character Sheet, organiza los "
             "movimientos con Anime Combat Director y revisa el resultado con Prompt Review.",
             [s for s in skills if s["group"] != EDIT_GROUP]),
            ("Montaje y publicación",
             "Ya tienes los clips. Ahora toca buscar el fotograma que conecta las tomas, "
             "elegir el corte y adaptar la escena para que se entienda en una pantalla vertical.",
             f"La guía es gratuita. En la web puedes comprar las {len(skills)} skills en un único ZIP "
             "con un solo pago. Los generadores de imágenes y vídeos pueden cobrar por cada uso.",
             [s for s in skills if s["group"] == EDIT_GROUP]),
        ]
        for page, (title, subtitle, note, selected) in enumerate(groups):
            self.page("skills" if not page else "edicion", title, f"PACK DE SKILLS     /     {page+1} DE 2")
            self.line(title, LEFT, 83, 33, WHITE, BOLD)
            y = self.paragraph(lines(subtitle, 13.5, INNER), LEFT, 138, 13.5, 18.5) + 22
            bottom = 579 if page else 693
            for size in (13, 12.5, 12, 11.5, 11, 10.5):
                details = [[lines(s["name"], size, 176, BOLD), lines(s["detail"], size, INNER-195)] for s in selected]
                heights = [max(len(a),len(b))*size*1.33 for a,b in details]
                gap = (bottom-y-sum(heights))/len(details)
                if gap >= 16:
                    break
            if gap < 6:
                raise ValueError("Skill descriptions are too long to fit.")
            for (name, detail), height in zip(details, heights):
                self.rect(LEFT, y, INNER, .65, RULE)
                self.paragraph(name, LEFT, y+gap/2, size, size*1.33, CYAN, BOLD)
                self.paragraph(detail, LEFT+195, y+gap/2, size, size*1.33)
                self.pdf.linkURL(self.pack_url, (LEFT, H-y-height-gap, RIGHT, H-y), thickness=0)
                y += height + gap
            if page:
                self.rect(LEFT, y, INNER, .65, RULE)
                self.line("Cómo usar las skills", LEFT, 603, 17, WHITE, BOLD)
                for n, text in enumerate((
                    "Instala las skills del ZIP y abre tu proyecto en Codex.",
                    "Copia el prompt del paso que te interesa, incluido el nombre con $.",
                    "Adjunta tus referencias o clips y adapta la petición a tu escena.",
                )):
                    self.line(str(n+1), LEFT, 634+22*n, 12, CYAN, BOLD)
                    self.line(text, LEFT+22, 634+22*n, 12, ICE)
            self.rect(LEFT, 711, INNER, 66, PANEL)
            self.paragraph(lines(note, 11.5, INNER-34), LEFT+17, 725, 11.5, 16, ICE)
            self.pdf.showPage()

    def render(self):
        if len(self.content["steps"]) != 7 or not self.skills:
            raise ValueError("The guide needs seven steps and a skill directory.")
        self.cover()
        for number, step in enumerate(self.content["steps"], start=1):
            self.step(number, step)
            if number == 3:
                self.image_options(step)
        self.directory()
        self.pdf.save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    links = parser.add_mutually_exclusive_group()
    links.add_argument("--public-links", action="store_true", help="Link to triplexsolutio.dev (default).")
    links.add_argument("--local-links", dest="public_links", action="store_false",
                       help="Write a localhost copy in outputs/qa.")
    parser.set_defaults(public_links=True)
    args = parser.parse_args()
    register_fonts()
    output = BytesIO()
    Guide(json.loads(DATA.read_text(encoding="utf-8-sig")), output, public_links=args.public_links).render()
    binary = output.getvalue()
    if len(binary) > 5_000_000:
        raise ValueError("The guide exceeds the email attachment limit.")
    target = TARGET if args.public_links else LOCAL_TARGET
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(binary)
    print(f"{target.relative_to(ROOT)} · {len(binary):,} bytes")
