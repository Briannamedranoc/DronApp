from __future__ import annotations

import re
import textwrap
from pathlib import Path


PAGE_WIDTH = 595
PAGE_HEIGHT = 842
MARGIN_X = 52
TOP_Y = 790
BOTTOM_Y = 52


def clean_inline(text: str) -> str:
    text = text.replace("**", "")
    text = text.replace("“", '"').replace("”", '"').replace("’", "'").replace("–", "-")
    return text.strip()


def escape_pdf_text(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def wrap_line(text: str, width: int) -> list[str]:
    if not text:
        return [""]
    return textwrap.wrap(
        text,
        width=width,
        break_long_words=False,
        break_on_hyphens=False,
    ) or [text]


def markdown_to_runs(markdown: str) -> list[tuple[str, str]]:
    runs: list[tuple[str, str]] = []
    for raw in markdown.splitlines():
        line = raw.rstrip()
        if not line.strip():
            runs.append(("blank", ""))
            continue
        if line.startswith("# "):
            runs.append(("h1", clean_inline(line[2:])))
            continue
        if line.startswith("## "):
            runs.append(("h2", clean_inline(line[3:])))
            continue
        if line.startswith("### "):
            runs.append(("h3", clean_inline(line[4:])))
            continue
        if re.match(r"^\*\*.+\*\*$", line.strip()):
            runs.append(("h3", clean_inline(line)))
            continue
        if line.lstrip().startswith("- "):
            runs.append(("bullet", clean_inline(line.lstrip()[2:])))
            continue
        runs.append(("p", clean_inline(line)))
    return runs


def runs_to_plain_text(runs: list[tuple[str, str]]) -> str:
    lines: list[str] = []
    for kind, text in runs:
        if kind == "blank":
            if not lines or lines[-1] == "":
                continue
            lines.append("")
            continue
        if kind == "h1":
            lines.append(text.upper())
            lines.append("")
            continue
        if kind == "h2":
            lines.append(text)
            lines.append("")
            continue
        if kind == "h3":
            lines.append(text)
            continue
        if kind == "bullet":
            lines.append(f"- {text}")
            continue
        lines.append(text)
    return "\n".join(lines).strip() + "\n"


def paginate(runs: list[tuple[str, str]]) -> list[list[tuple[str, str, int, int]]]:
    specs = {
        "h1": ("F2", 18, 26, 68),
        "h2": ("F2", 14, 20, 78),
        "h3": ("F2", 12, 17, 88),
        "p": ("F1", 11, 15, 92),
        "bullet": ("F1", 11, 15, 84),
        "blank": ("F1", 11, 10, 92),
    }

    pages: list[list[tuple[str, str, int, int]]] = [[]]
    y = TOP_Y

    for kind, text in runs:
        font, size, leading, width = specs[kind]
        lines = [""] if kind == "blank" else wrap_line(("- " + text) if kind == "bullet" else text, width)

        needed = leading * len(lines)
        if y - needed < BOTTOM_Y:
            pages.append([])
            y = TOP_Y

        for line in lines:
            pages[-1].append((font, line, y, size))
            y -= leading

        if kind in {"h1", "h2", "h3"}:
            y -= 4

    return pages


def make_stream(page_runs: list[tuple[str, str, int, int]]) -> bytes:
    out: list[str] = []
    current_font = None
    current_size = None

    for font, text, y, size in page_runs:
        if not text:
            continue

        if current_font != font or current_size != size:
            out.append(f"BT /{font} {size} Tf ET")
            current_font = font
            current_size = size

        safe = escape_pdf_text(text)
        out.append(f"BT 1 0 0 1 {MARGIN_X} {y} Tm ({safe}) Tj ET")

    raw = "\n".join(out).encode("latin-1", "replace")
    return raw


def build_pdf(pages: list[bytes]) -> bytes:
    objects: list[bytes] = []

    def add_object(data: bytes) -> int:
        objects.append(data)
        return len(objects)

    catalog_id = add_object(b"")
    pages_id = add_object(b"")
    font1_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    font2_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")

    page_ids: list[int] = []

    for stream in pages:
        stream_id = add_object(f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1") + stream + b"\nendstream")
        page_obj = (
            f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 {PAGE_WIDTH} {PAGE_HEIGHT}] "
            f"/Resources << /Font << /F1 {font1_id} 0 R /F2 {font2_id} 0 R >> >> "
            f"/Contents {stream_id} 0 R >>"
        ).encode("latin-1")
        page_ids.append(add_object(page_obj))

    kids = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("latin-1")
    objects[pages_id - 1] = f"<< /Type /Pages /Count {len(page_ids)} /Kids [{kids}] >>".encode("latin-1")

    pdf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    xref = [0]
    for i, obj in enumerate(objects, start=1):
        xref.append(len(pdf))
        pdf.extend(f"{i} 0 obj\n".encode("latin-1"))
        pdf.extend(obj)
        pdf.extend(b"\nendobj\n")

    xref_pos = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in xref[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("latin-1"))

    pdf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("latin-1")
    )
    return bytes(pdf)


def main() -> None:
    root = Path(__file__).resolve().parent
    source = root / "Proyecto_AeroLaguna_ITL.md"
    target = root / "Proyecto_AeroLaguna_ITL.pdf"
    plain_text_target = root / "Proyecto_AeroLaguna_ITL_para_pdf.txt"

    markdown = source.read_text(encoding="utf-8")
    runs = markdown_to_runs(markdown)
    plain_text_target.write_text(runs_to_plain_text(runs), encoding="utf-8")
    pages = paginate(runs)
    streams = [make_stream(page) for page in pages]
    pdf = build_pdf(streams)
    target.write_bytes(pdf)
    print(target)


if __name__ == "__main__":
    main()
