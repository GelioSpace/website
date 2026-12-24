"""Draws the door stickers without their QR code; the bot puts the code in, made from its own name.

Run from the repository root after `pnpm install`, with rsvg-convert on the PATH:

    uv run --with fonttools --with brotli apps/bot/stickers/make.py

Text is drawn as outlines, so printing does not depend on fonts. Writes a PDF and a PNG for each
sticker, and layout.json with where the code goes.
"""

import json
import re
import subprocess
import tempfile
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
FONTS = HERE.parent / 'node_modules/@fontsource-variable/handjet/files'
ICON = ROOT / 'apps/web/src/app/icon.svg'

SIZE = 800  # The sticker is 80 mm square, so a unit is a tenth of a millimetre.
PNG_WIDTH = 2000
QR_BOX, QR_QUIET = 340, 24
QR_TOP = SIZE - 70 - QR_BOX
INK = {'color': '#2b2b2b', 'bw': '#000000'}

STICKERS = {
    'here': [('Есть кто внутри?', 62), ('Anyone inside?', 62), ('Ներսում մարդ կա՞', 62)],
    'bye': [
        ('Уходите? Снимите отметку', 50),
        ('Leaving? Remove your mark', 50),
        ('Գնո՞ւմ եք։ Հանեք նշումը', 50),
    ],
}


def load_fonts():
    fonts = []
    for subset in ['latin', 'latin-ext', 'cyrillic', 'armenian']:
        font = TTFont(FONTS / f'handjet-{subset}-full-normal.woff2')
        # The same look as the headings on the website.
        font = instantiateVariableFont(font, {'wght': 600, 'ELSH': 8, 'ELGR': 1})
        fonts.append((font.getBestCmap(), font.getGlyphSet(), font['head'].unitsPerEm))
    return fonts


def number(value):
    return f'{value:.1f}'.rstrip('0').rstrip('.')


def outline(fonts, text, size, x, y, anchor='middle'):
    """The text as one SVG path, and how wide it is."""
    placed, advance = [], 0.0
    for char in text:
        found = next(((g, c[ord(char)], s) for c, g, s in fonts if ord(char) in c), None)
        if found is None:
            raise SystemExit(f'No glyph for {char!r} in "{text}"')
        glyphs, name, units = found
        scale = size / units
        placed.append((glyphs, name, advance, scale))
        advance += glyphs[name].width * scale
    start = x - advance / 2 if anchor == 'middle' else x
    commands = []
    for glyphs, name, offset, scale in placed:
        pen = SVGPathPen(glyphs, ntos=number)
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, start + offset, y)))
        commands.append(pen.getCommands())
    return ''.join(commands), advance


def sticker(fonts, icon, lines, variant):
    ink = INK[variant]
    if variant == 'bw':
        # White paper, and the frame is where to cut.
        parts = [
            f'<rect x="4" y="4" width="{SIZE - 8}" height="{SIZE - 8}" rx="40" fill="#fff" '
            'stroke="#000" stroke-width="6"/>'
        ]
    else:
        parts = [f'<rect width="{SIZE}" height="{SIZE}" rx="40" fill="#fc0"/>']
    parts.append(
        f'<g transform="translate(56 50) scale({80 / 590}) translate(-255 -105)">'
        f'<path fill="{ink}" fill-rule="evenodd" d="{icon}"/></g>'
    )
    path, _ = outline(fonts, 'Geliospace', 58, 200, 112, anchor='start')
    parts.append(f'<path fill="{ink}" d="{path}"/>')
    y = 215
    for text, size in lines:
        path, width = outline(fonts, text, size, SIZE / 2, y)
        if width > SIZE - 100:
            raise SystemExit(f'Too wide: "{text}"')
        parts.append(f'<path fill="{ink}" d="{path}"/>')
        y += size
    if y - 40 > QR_TOP:
        raise SystemExit('The text runs into the code')
    parts.append(
        f'<rect x="{(SIZE - QR_BOX) / 2}" y="{QR_TOP}" width="{QR_BOX}" height="{QR_BOX}" '
        'rx="16" fill="#fff"/>'
    )
    path, _ = outline(fonts, '@GeliOSpaceBot', 40, SIZE / 2, SIZE - 26)
    parts.append(f'<path fill="{ink}" d="{path}"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="80mm" height="80mm" '
        f'viewBox="0 0 {SIZE} {SIZE}">\n' + '\n'.join(parts) + '\n</svg>\n'
    )


def main():
    fonts = load_fonts()
    icon = re.search(r'<path fill="#2b2b2b" fill-rule="evenodd" d="([^"]+)"', ICON.read_text())
    if icon is None:
        raise SystemExit(f'No mark in {ICON}')
    with tempfile.TemporaryDirectory() as scratch:
        for name, lines in STICKERS.items():
            for variant, ink in INK.items():
                svg = Path(scratch) / f'{name}-{variant}.svg'
                svg.write_text(sticker(fonts, icon.group(1), lines, variant))
                out = HERE / f'{name}-{variant}'
                subprocess.run(['rsvg-convert', '-f', 'pdf', svg, '-o', f'{out}.pdf'], check=True)
                background = '#ffffff' if variant == 'bw' else '#00000000'
                subprocess.run(
                    ['rsvg-convert', '-w', str(PNG_WIDTH), '-b', background, svg, '-o', f'{out}.png'],
                    check=True,
                )
    quiet = QR_QUIET
    layout = {
        'size': SIZE,
        'millimetres': 80,
        'code': {'x': (SIZE - QR_BOX) / 2 + quiet, 'y': QR_TOP + quiet, 'size': QR_BOX - 2 * quiet},
        'ink': INK,
    }
    (HERE / 'layout.json').write_text(json.dumps(layout, indent=2) + '\n')


if __name__ == '__main__':
    main()
