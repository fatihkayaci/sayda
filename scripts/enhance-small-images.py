"""Gives the small, washed-out project photos (old-site leftovers under 1000 px wide) a little more life:
stretches contrast, lifts colour a touch and sharpens lightly. Run once; the originals stay in git history.
Usage: python scripts/enhance-small-images.py [--dry] [--preview out.jpg]"""
import glob, os, sys
from PIL import Image, ImageEnhance, ImageFilter, ImageOps, ImageStat

MAX_W = 1000

def enhance(im):
    rgb = im.convert('RGB')
    out = ImageOps.autocontrast(rgb, cutoff=(0.6, 0.6), preserve_tone=True)
    sat = ImageStat.Stat(rgb.convert('HSV')).mean[1]
    # Dull photos get more colour; near-greyscale ones (renders, drawings) and already vivid ones barely any.
    boost = 1.0 if sat < 15 else 1.25 if sat < 50 else 1.15 if sat < 90 else 1.05
    out = ImageEnhance.Color(out).enhance(boost)
    out = ImageEnhance.Contrast(out).enhance(1.06)
    return out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=3))

files = [f for f in sorted(glob.glob('public/img/projects/*/*.webp')) if Image.open(f).size[0] < MAX_W]
print(len(files), 'files')
if '--preview' in sys.argv:
    out = sys.argv[sys.argv.index('--preview') + 1]
    sample = files[::max(1, len(files) // 8)][:8]
    W = 360
    sheet = Image.new('RGB', (W * 2, 0))
    tiles = []
    for f in sample:
        a = Image.open(f).convert('RGB'); a.thumbnail((W, W))
        b = enhance(Image.open(f)); b.thumbnail((W, W))
        tiles.append((a, b))
    H = sum(t[0].size[1] for t in tiles)
    sheet = Image.new('RGB', (W * 2, H), 'white'); y = 0
    for a, b in tiles:
        sheet.paste(a, (0, y)); sheet.paste(b, (W, y)); y += a.size[1]
    sheet.save(out, quality=85); sys.exit()
before = after = 0
for f in files:
    before += os.path.getsize(f)
    if '--dry' in sys.argv: continue
    enhance(Image.open(f)).save(f, 'WEBP', quality=84, method=6)
    after += os.path.getsize(f)
print('size', before // 1024, 'KB ->', after // 1024, 'KB')
