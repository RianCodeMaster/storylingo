"""The PDF of the public practice exam (/<edition>/dtz/modelltest-b1), printed from the page itself by Edge or Chrome.

Run it after a change of the first practice exam, with the site running (npm run build, then npm start):
    python exampdf.py http://localhost:3000
Build with NEXT_PUBLIC_SITE_URL set to the real address: it is printed in the PDF.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

OUT = Path(__file__).parent.parent / "web/public/exams"
EDITIONS = {"ar": "almanya", "en": "german", "nl": "duits"}  # base language -> an edition with the DTZ
BROWSERS = [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
]


def main(site: str):
    browser = next((b for b in BROWSERS if Path(b).exists()), None)
    if not browser:
        sys.exit("No Edge or Chrome found.")
    for base, edition in EDITIONS.items():
        out = OUT / f"dtz-modelltest-b1-{base}.pdf"
        out.unlink(missing_ok=True)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
            subprocess.run(
                [browser, "--headless=new", "--disable-gpu", f"--user-data-dir={profile}", "--no-pdf-header-footer",
                 "--virtual-time-budget=15000", f"--print-to-pdf={out}", f"{site}/{edition}/dtz/modelltest-b1"],
                check=True, capture_output=True, timeout=120)
        print(f"  {out.name}: {out.stat().st_size // 1024} kB")


if __name__ == "__main__":
    main(sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://localhost:3000")
