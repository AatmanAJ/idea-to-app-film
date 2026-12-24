"""Builds the static fonts in assets/fonts: `npm run fonts`.

Each one is an instance of an open font at a fixed weight and optical size, cut down to the characters this film
needs, with its kerning copied into the simple table that opentype.js reads. Sources are downloaded from a pinned
revision, so the same script always makes the same fonts.
"""
import io
import pathlib
import urllib.parse
import urllib.request

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._k_e_r_n import KernTable_format_0
from fontTools.varLib.instancer import instantiateVariableFont

OUT = pathlib.Path(__file__).parent.parent / "assets" / "fonts"
GOOGLE_FONTS = "https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/"

# file name, source, axis values
FONTS = [
    ("Inter-Regular", "inter/Inter[opsz,wght].ttf", {"opsz": 32, "wght": 400}),
    # The closing words were set in a text cut, a little heavier than medium.
    ("Inter-Lockup", "inter/Inter[opsz,wght].ttf", {"opsz": 23, "wght": 520}),
    ("Inter-Medium", "inter/Inter[opsz,wght].ttf", {"opsz": 32, "wght": 500}),
    ("Arimo-Regular", "arimo/Arimo[wght].ttf", {"wght": 400}),
    ("Arimo-Bold", "arimo/Arimo[wght].ttf", {"wght": 700}),
]
LICENCES = {
    "Inter": "inter/OFL.txt",
    "Arimo": "arimo/OFL.txt",
}

CHARACTERS = range(0x20, 0x7F)

downloads: dict[str, bytes] = {}


def fetch(url: str) -> bytes:
    if url not in downloads:
        with urllib.request.urlopen(url) as response:
            downloads[url] = response.read()
    return downloads[url]


def source(path: str) -> TTFont:
    return TTFont(io.BytesIO(fetch(GOOGLE_FONTS + urllib.parse.quote(path))), recalcTimestamp=False)


def pair_adjustments(font: TTFont) -> dict[tuple[str, str], int]:
    """Every kerned pair in the font's GPOS table, for the glyphs that are left in it."""
    pairs: dict[tuple[str, str], int] = {}
    if "GPOS" not in font:
        return pairs
    table = font["GPOS"].table
    wanted = {i for f in table.FeatureList.FeatureRecord if f.FeatureTag == "kern" for i in f.Feature.LookupListIndex}
    for index in sorted(wanted):
        done: set[tuple[str, str]] = set()
        for subtable in table.LookupList.Lookup[index].SubTable:
            if subtable.LookupType == 9:
                subtable = subtable.ExtSubTable
            if subtable.LookupType != 2:
                continue
            for left, right, value in read_pairs(subtable, font.getGlyphOrder()):
                if (left, right) not in done:
                    done.add((left, right))
                    pairs[left, right] = pairs.get((left, right), 0) + value
    return {pair: value for pair, value in pairs.items() if value}


def read_pairs(subtable, glyphs):
    if subtable.Format == 1:
        for left, pair_set in zip(subtable.Coverage.glyphs, subtable.PairSet):
            for record in pair_set.PairValueRecord:
                yield left, record.SecondGlyph, getattr(record.Value1, "XAdvance", 0) or 0
        return
    for left in subtable.Coverage.glyphs:
        row = subtable.Class1Record[subtable.ClassDef1.classDefs.get(left, 0)].Class2Record
        for right in glyphs:
            value = row[subtable.ClassDef2.classDefs.get(right, 0)].Value1
            yield left, right, getattr(value, "XAdvance", 0) or 0


def simple_kerning(font: TTFont) -> None:
    """Moves the kerning into a `kern` table and drops the layout tables, which nothing here reads."""
    pairs = pair_adjustments(font)
    if pairs:
        table = KernTable_format_0()
        table.version, table.coverage, table.tupleIndex, table.kernTable = 0, 1, None, pairs
        font["kern"] = newTable("kern")
        font["kern"].version, font["kern"].kernTables = 0, [table]
    for tag in ("GPOS", "GSUB", "GDEF"):
        if tag in font:
            del font[tag]


for name, path, axes in FONTS:
    font = source(path)
    if "fvar" in font:
        font = instantiateVariableFont(font, axes)
    options = Options()
    options.layout_features = ["kern"]
    options.name_IDs = [0, 1, 2, 5, 13, 14]
    options.hinting = False
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=CHARACTERS)
    subsetter.subset(font)
    simple_kerning(font)
    font.save(OUT / f"{name}.ttf")
    print(f"{name}: {len(font.getGlyphOrder())} glyphs, {len(font['kern'].kernTables[0].kernTable) if 'kern' in font else 0} pairs")

for family, path in LICENCES.items():
    (OUT / f"OFL-{family}.txt").write_bytes(fetch(GOOGLE_FONTS + path))
