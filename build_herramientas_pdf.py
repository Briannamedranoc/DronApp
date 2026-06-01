from __future__ import annotations

import re
import textwrap
from pathlib import Path

# Reutiliza el motor PDF del reporte principal y añade tablas.
from build_project_pdf import (
    BOTTOM_Y,
    MARGIN_X,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    TOP_Y,
    build_pdf,
    clean_inline,
    escape_pdf_text,
    wrap_line,
)


TABLE_COL_GAP = 8
TABLE_ROW_PAD = 4
TABLE_FONT_SIZE = 9
TABLE_HEADER_SIZE = 9
TABLE_LEADING = 12
CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN_X


def parse_table_row(line: str) -> list[str]:
    parts = [p.strip() for p in line.strip().strip("|").split("|")]
    return [clean_inline(p) for p in parts]


def is_table_separator(line: str) -> bool:
    return bool(re.match(r"^\|[\s\-:|]+\|\s*$", line.strip()))


def parse_markdown_blocks(markdown: str) -> list[tuple[str, object]]:
    """Bloques: ('run', kind, text) | ('table', rows: list[list[str]])."""
    blocks: list[tuple[str, object]] = []
    lines = markdown.splitlines()
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            i += 1
            continue

        if line.strip() == "---":
            blocks.append(("hr", None))
            i += 1
            continue

        if line.strip().startswith("|") and i + 1 < len(lines) and is_table_separator(lines[i + 1]):
            header = parse_table_row(line)
            i += 2
            body: list[list[str]] = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                if not is_table_separator(lines[i]):
                    body.append(parse_table_row(lines[i]))
                i += 1
            blocks.append(("table", [header] + body))
            continue

        if line.startswith("# "):
            blocks.append(("run", ("h1", clean_inline(line[2:]))))
        elif line.startswith("## "):
            blocks.append(("run", ("h2", clean_inline(line[3:]))))
        elif line.startswith("### "):
            blocks.append(("run", ("h3", clean_inline(line[4:]))))
        elif line.lstrip().startswith("- "):
            blocks.append(("run", ("bullet", clean_inline(line.lstrip()[2:]))))
        elif re.match(r"^\*\*.+\*\*$", line.strip()):
            blocks.append(("run", ("h3", clean_inline(line))))
        else:
            blocks.append(("run", ("p", clean_inline(line))))
        i += 1
    return blocks


def column_widths(rows: list[list[str]], ncols: int) -> list[int]:
    """Anchos en caracteres aproximados por columna."""
    max_chars = [8] * ncols
    for row in rows:
        for c in range(ncols):
            cell = row[c] if c < len(row) else ""
            max_chars[c] = max(max_chars[c], min(42, len(cell)))
    total = sum(max_chars) + TABLE_COL_GAP * (ncols - 1)
    if total <= 92:
        return max_chars
    scale = 92 / total
    return [max(6, int(w * scale)) for w in max_chars]


def table_row_height(num_lines_per_cell: list[int]) -> int:
    return TABLE_LEADING * max(num_lines_per_cell) + TABLE_ROW_PAD * 2


def layout_table(rows: list[list[str]]) -> list[dict]:
    """Convierte tabla en operaciones de dibujo por página."""
    if not rows:
        return []
    ncols = max(len(r) for r in rows)
    widths = column_widths(rows, ncols)
    ops: list[dict] = []
    for ridx, row in enumerate(rows):
        padded = [(row[c] if c < len(row) else "") for c in range(ncols)]
        wrapped = [wrap_line(cell, widths[c]) for c, cell in enumerate(padded)]
        line_counts = [max(1, len(w)) for w in wrapped]
        h = table_row_height(line_counts)
        ops.append(
            {
                "type": "table_row",
                "header": ridx == 0,
                "height": h,
                "cells": wrapped,
                "widths": widths,
            }
        )
    return ops


def paginate_blocks(blocks: list[tuple[str, object]]) -> list[list[dict]]:
    specs = {
        "h1": ("F2", 18, 26, 68),
        "h2": ("F2", 14, 20, 78),
        "h3": ("F2", 12, 17, 88),
        "p": ("F1", 11, 15, 92),
        "bullet": ("F1", 11, 15, 84),
        "blank": ("F1", 11, 10, 92),
    }

    pages: list[list[dict]] = [[]]
    y = TOP_Y

    def new_page() -> None:
        nonlocal y
        pages.append([])
        y = TOP_Y

    def ensure_space(need: int) -> None:
        nonlocal y
        if y - need < BOTTOM_Y:
            new_page()

    for kind, payload in blocks:
        if kind == "hr":
            ensure_space(18)
            pages[-1].append({"type": "hr", "y": y})
            y -= 18
            continue

        if kind == "table":
            for op in layout_table(payload):  # type: ignore[arg-type]
                ensure_space(op["height"] + 6)
                pages[-1].append({**op, "y": y})
                y -= op["height"] + 2
            y -= 6
            continue

        if kind == "run":
            rkind, text = payload  # type: ignore[misc]
            font, size, leading, width = specs[rkind]
            lines = [""] if rkind == "blank" else wrap_line(("- " + text) if rkind == "bullet" else text, width)
            needed = leading * len(lines)
            ensure_space(needed)
            for line in lines:
                pages[-1].append(
                    {"type": "text", "font": font, "text": line, "y": y, "size": size}
                )
                y -= leading
            if rkind in {"h1", "h2", "h3"}:
                y -= 4

    return pages


def char_x_positions(widths: list[int]) -> list[int]:
    xs = [MARGIN_X]
    for w in widths[:-1]:
        xs.append(xs[-1] + int(w * 4.9) + TABLE_COL_GAP)
    return xs


def make_page_stream(ops: list[dict]) -> bytes:
    out: list[str] = []

    def draw_line(x1, y1, x2, y2, gray=0.75):
        out.append(f"{gray} G 1 w")
        out.append(f"{x1} {y1} m {x2} {y2} l S")
        out.append("0 G")

    for op in ops:
        t = op["type"]
        if t == "hr":
            y = op["y"]
            draw_line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y, 0.82)
            continue

        if t == "table_row":
            y_top = op["y"]
            h = op["height"]
            y_bottom = y_top - h
            widths = op["widths"]
            xs = char_x_positions(widths)
            x_right = PAGE_WIDTH - MARGIN_X

            if op["header"]:
                out.append("0.93 0.95 0.99 rg")
                out.append(f"{MARGIN_X} {y_bottom} {CONTENT_WIDTH} {h} re f")
                out.append("0 g")

            draw_line(MARGIN_X, y_bottom, x_right, y_bottom, 0.88)
            draw_line(MARGIN_X, y_top, x_right, y_top, 0.88)

            font = "F2" if op["header"] else "F1"
            size = TABLE_HEADER_SIZE if op["header"] else TABLE_FONT_SIZE
            out.append(f"BT /{font} {size} Tf ET")

            for c, lines in enumerate(op["cells"]):
                x = xs[c] if c < len(xs) else MARGIN_X
                cy = y_top - TABLE_ROW_PAD - size
                for line in lines:
                    if not line:
                        cy -= TABLE_LEADING
                        continue
                    safe = escape_pdf_text(line)
                    out.append(f"BT 1 0 0 1 {x} {cy} Tm ({safe}) Tj ET")
                    cy -= TABLE_LEADING
            continue

        if t == "text":
            font = op["font"]
            text = op["text"]
            y = op["y"]
            size = op["size"]
            if not text:
                continue
            safe = escape_pdf_text(text)
            out.append(f"BT /{font} {size} Tf ET")
            out.append(f"BT 1 0 0 1 {MARGIN_X} {y} Tm ({safe}) Tj ET")

    return "\n".join(out).encode("latin-1", "replace")


def main() -> None:
    root = Path(__file__).resolve().parent
    source = root / "Herramientas_Tecnologicas_AeroLaguna_ITL.md"
    target = root / "Herramientas_Tecnologicas_AeroLaguna_ITL.pdf"

    markdown = source.read_text(encoding="utf-8")
    blocks = parse_markdown_blocks(markdown)
    pages = paginate_blocks(blocks)
    streams = [make_page_stream(page) for page in pages]
    pdf = build_pdf(streams)
    target.write_bytes(pdf)
    print(f"PDF generado: {target}")
    print(f"Páginas: {len(pages)}")


if __name__ == "__main__":
    main()
