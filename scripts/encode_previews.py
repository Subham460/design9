#!/usr/bin/env python3
"""Resize poster screenshots to 1000x1414 WebP previews (called by make-assets.mjs)."""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TMP = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/awadh-poster-shots")
OUT = ROOT / "assets" / "img"

for code in ("en", "hi"):
    src = TMP / f"poster-{code}.png"
    im = Image.open(src).convert("RGB")
    # A4 ratio 1:1.414; crop any sub-pixel overflow then resize to a crisp preview.
    target = (1000, 1414)
    im = im.resize(target, Image.LANCZOS)
    dst = OUT / f"poster-preview-{code}.webp"
    im.save(dst, "WEBP", quality=86, method=6)
    print(f"  webp  {dst} ({dst.stat().st_size / 1024:.0f} kB)")
