#!/usr/bin/env python3
"""Generate the QR code for the canonical public record URL.

Usage:  python3 scripts/generate_qr.py [url]
Writes: assets/img/qr-pharmacy.svg  and  assets/img/qr-pharmacy.png
Requires: pip install segno

The URL must be the live canonical record URL (never a preview, local server
or file:// path). Both poster variants embed the same QR.
"""
import sys
from pathlib import Path

import segno

DEFAULT_URL = "https://subham460.github.io/design9/pharmacy/"
ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    url = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_URL
    if not url.startswith("https://"):
        raise SystemExit("Refusing to encode a non-https URL: " + url)
    qr = segno.make(url, error="h", micro=False)
    out = ROOT / "assets" / "img"
    out.mkdir(parents=True, exist_ok=True)

    qr.save(out / "qr-pharmacy.svg", kind="svg", dark="#111118", light="#ffffff", border=4, scale=10, xmldecl=False)
    qr.save(out / "qr-pharmacy.png", kind="png", dark="#111118", light="#ffffff", border=4, scale=12)
    print(f"QR ({qr.version}, error H) -> {url}")
    print("  wrote assets/img/qr-pharmacy.svg")
    print("  wrote assets/img/qr-pharmacy.png")


if __name__ == "__main__":
    main()
