#!/usr/bin/env python3
"""Idempotently inject Everforest (Light & Dark) presets into Antigravity main.js.

Locates syntax-highlight preset table (Drc-equivalent) and theme-seed table
(Jrc-equivalent) using stable theme property anchors so it works across
minified bundle versions where short identifiers change.
"""

import argparse
import re
import sys
from pathlib import Path

EVERFOREST_SYNTAX_LIGHT = (
    'Everforest:{comment:"#939F91",punctuation:"#829181",property:"#3A94C5",'
    'deleted:"#F85552",inserted:"#8DA101",tag:"#F57D26",constant:"#DF69BA",'
    'number:"#DF69BA",string:"#8DA101",attrName:"#DFA000",builtin:"#35A77C",'
    'operator:"#F57D26",variable:"#5C6A72",attrValue:"#8DA101",keyword:"#F85552",'
    'function:"#8DA101",className:"#DFA000",regex:"#35A77C"}'
)

EVERFOREST_SYNTAX_DARK = (
    'Everforest:{comment:"#859289",punctuation:"#9DA9A0",property:"#7FBBB3",'
    'deleted:"#E67E80",inserted:"#A7C080",tag:"#E69875",constant:"#D699B6",'
    'number:"#D699B6",string:"#A7C080",attrName:"#DBBC7F",builtin:"#83C092",'
    'operator:"#E69875",variable:"#D3C6AA",attrValue:"#A7C080",keyword:"#E67E80",'
    'function:"#A7C080",className:"#DBBC7F",regex:"#83C092"}'
)

EVERFOREST_SEED_LIGHT = (
    'Everforest:{background:"#F8F0DC",foregroundOverride:"#5C6A72",primary:"#4E7525"}'
)

EVERFOREST_SEED_DARK = (
    'Everforest:{background:"#2D353B",foregroundOverride:"#D3C6AA",'
    'primary:"#A7C080",primaryForegroundOverride:"#2D353B",codeForegroundOverride:"#A7C080"}'
)

SPECS = [
    (
        "Syntax Light (Drc.light)",
        r'("Solarized Light":\{comment:"#93A1A1",[^}]+\})(\},dark:\{)',
        EVERFOREST_SYNTAX_LIGHT,
        'Everforest:{comment:"#939F91"',
    ),
    (
        "Syntax Dark (Drc.dark)",
        r'(Vesper:\{comment:"#7C7C7C",[^}]+\})(\}\};)',
        EVERFOREST_SYNTAX_DARK,
        'Everforest:{comment:"#859289"',
    ),
    (
        "Seed Light (Jrc.light)",
        r'("Solarized Light":\{background:"#FAF4E5",[^}]+\})(\},dark:\{)',
        EVERFOREST_SEED_LIGHT,
        'Everforest:{background:"#F8F0DC"',
    ),
    (
        "Seed Dark (Jrc.dark)",
        r'(Vesper:\{background:"#101010",foregroundOverride:"#FFFFFF",primary:"#FFC799"\})(\}\};)',
        EVERFOREST_SEED_DARK,
        'Everforest:{background:"#2D353B"',
    ),
]


def inject_after_anchor(text: str, pattern: str, insertion: str, label: str, marker: str):
    if marker in text:
        print(f"[SKIP] {label}: already present")
        return text, False
    matches = list(re.finditer(pattern, text, flags=re.DOTALL))
    if len(matches) != 1:
        raise RuntimeError(f"[ERR] {label}: expected 1 anchor match, found {len(matches)}")
    m = matches[0]
    new_text = text[: m.end(1)] + "," + insertion + text[m.start(2) :]
    print(f"[OK]   {label}: injected at offset {m.end(1)}")
    return new_text, True


def main():
    parser = argparse.ArgumentParser(description="Inject Everforest theme presets into main.js")
    parser.add_argument("main_js", help="Path to generated/main.js")
    parser.add_argument("--dry-run", action="store_true", help="Validate anchors without writing")
    args = parser.parse_args()

    p = Path(args.main_js)
    text = p.read_text(encoding="utf-8")
    changed = False

    for label, pattern, insertion, marker in SPECS:
        text, c = inject_after_anchor(text, pattern, insertion, label, marker)
        changed = changed or c

    if args.dry_run:
        print("[DRY-RUN] Validation complete")
        return 0

    if changed:
        p.write_text(text, encoding="utf-8")
        print(f"[DONE] Updated {p}")
    else:
        print("[DONE] No changes needed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
