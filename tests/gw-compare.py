#!/usr/bin/env python3
"""v3.10.1: side-by-side proportion check. Ours (left) next to the shared template sheet / hero (right).
Usage: python3 tests/gw-compare.py [shotsGW] [shotsWorld] [outDir]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
GW = sys.argv[1] if len(sys.argv) > 1 else 'shots-harness/v3.10.1/gw'
WD = sys.argv[2] if len(sys.argv) > 2 else 'shots-harness/v3.10.1/world'
OUT = sys.argv[3] if len(sys.argv) > 3 else 'shots-harness/v3.10.1/compare'
REF = '/workspace/shared-characters/george-washington/'
os.makedirs(OUT, exist_ok=True)
sheet = Image.open(REF + 'gw-template-sheet.jpg').convert('RGB')      # 1280x720
hero = Image.open(REF + 'gw-hero.jpg').convert('RGB')
def label(im, text):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, im.width, 34], fill=(20, 24, 40)); d.text((10, 8), text, fill=(255, 255, 255)); return im
def fit(im, h): return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
def crop_c(im, cx, cy, w, h): return im.crop((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2))
H = 560
# 1 turnaround: our front / side / back above the template's front / side / back
ours = [fit(crop_c(Image.open(f'{GW}/gw-{v}-ipadL.png').convert('RGB'), 1024, 770, 760, 1130), H) for v in ('front', 'side', 'back')]
ref = [fit(sheet.crop(b), H) for b in ((70, 15, 360, 700), (400, 15, 610, 700), (660, 15, 940, 700))]
W = sum(i.width for i in ours); W2 = sum(i.width for i in ref); Wm = max(W, W2)
im = Image.new('RGB', (Wm, 2 * H + 70), (235, 238, 242)); x = 0
for i in ours: im.paste(i, (x, 34)); x += i.width
x = 0
for i in ref: im.paste(i, (x, H + 70)); x += i.width
label(im.crop((0, 0, Wm, 34)), 'OURS (v3.10.1 shared GW builder): front / side / back'); 
d = ImageDraw.Draw(im); d.rectangle([0, 0, Wm, 34], fill=(20, 24, 40)); d.text((10, 8), 'OURS (v3.10.1 shared GW builder): front / side / back', fill=(255, 255, 255))
d.rectangle([0, H + 36, Wm, H + 70], fill=(20, 24, 40)); d.text((10, H + 44), 'gw-template-sheet.jpg: front / side / back', fill=(255, 255, 255))
im.save(f'{OUT}/gw-compare-turnaround.png')
# 2 hero close-up: our face close-up (builder alone) | in-scene close-up | template hero
a = fit(Image.open(f'{GW}/gw-hero-ipadL.png').convert('RGB'), H)
b = fit(Image.open(f'{WD}/s9-gw-closeup-ipadL.png').convert('RGB'), H)
c = fit(hero, H); w = a.width + b.width + c.width
im = Image.new('RGB', (w, H + 34), (235, 238, 242)); x = 0
for i in (a, b, c): im.paste(i, (x, 34)); x += i.width
d = ImageDraw.Draw(im); d.rectangle([0, 0, w, 34], fill=(20, 24, 40)); d.text((10, 8), 'OURS hero close-up (builder, iPad L)   |   OURS in Cambridge scene (s9, iPad L)   |   gw-hero.jpg (shared template)', fill=(255, 255, 255))
im.save(f'{OUT}/gw-compare-hero-closeup.png')
# 3 full body in the world next to the template front
for sid, nm in (('s9', 'Cambridge Common, 1775 (shared design)'), ('s7', 'Great Meadows, 1754 (Virginia Regiment red)')):
    f = f'{WD}/{sid}-gw-full-ipadL.png'
    if not os.path.exists(f): continue
    a = fit(Image.open(f).convert('RGB'), H); r = fit(sheet.crop((70, 15, 360, 700)), H); w = a.width + r.width
    im = Image.new('RGB', (w, H + 34), (235, 238, 242)); im.paste(a, (0, 34)); im.paste(r, (a.width, 34))
    d = ImageDraw.Draw(im); d.rectangle([0, 0, w, 34], fill=(20, 24, 40)); d.text((10, 8), f'OURS full body, {nm}  |  template front', fill=(255, 255, 255))
    im.save(f'{OUT}/gw-compare-fullbody-{sid}.png')
print('compare PNGs in', OUT)
