"""Make small storefront previews. Gallery originals remain untouched."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os, subprocess
root=Path("gallery")
def resize(file):
    thumb=file.with_suffix(".webp")
    if thumb.is_file() and thumb.stat().st_mtime>=file.stat().st_mtime: return
    subprocess.run(["convert",str(file),"-auto-orient","-thumbnail","500x500>","-strip","-quality","84",str(thumb)],env=dict(os.environ,MAGICK_THREAD_LIMIT="1"),check=True)
files=[p for p in root.glob("vy-*") if p.suffix in (".jpg",".png") and p.stem.endswith(("-0","-1"))]
with ThreadPoolExecutor(2) as pool:list(pool.map(resize,files))
print("Checked",len(files),"previews")
