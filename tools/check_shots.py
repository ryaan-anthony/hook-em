"""Checks the emulator screenshots: the scenery is drawn full screen, and the view changes as the test plays."""
import os, sys
from PIL import Image, ImageChops, ImageStat
D = sys.argv[1] if len(sys.argv) > 1 else "shots"
names = ["1-menu", "2-pond", "3-cast", "4-reel", "5-back-to-menu", "6-resumed", "8-river", "9-river-turned"]
im = {n: Image.open(f"{D}/{n}.png").convert("RGB") for n in names if os.path.exists(f"{D}/{n}.png")}
bad = [n + " is missing" for n in names if n not in im]
for n, i in im.items():
    w, h = i.size; s = i.resize((108, 240)); px = list(s.getdata())
    colours = len(set((r // 16, g // 16, b // 16) for r, g, b in px)); dark = sum(max(p) < 24 for p in px) / len(px)
    print(f"{n}: {w}x{h}, {colours} colours, {dark:.0%} black")
    if colours < 40 or dark > .5: bad.append(n + " looks blank")
def change(a, b): return sum(ImageStat.Stat(ImageChops.difference(im[a], im[b])).mean) / 3 if a in im and b in im else 0
print(f"menu to pond {change('1-menu', '2-pond'):.1f}, pond to cast {change('2-pond', '3-cast'):.1f}")
if change("1-menu", "2-pond") < 8: bad.append("the pond did not open")
if change("2-pond", "3-cast") < 1.5: bad.append("nothing happened after the cast")
if change("6-resumed", "8-river") < 8: bad.append("the river did not open")
if change("8-river", "9-river-turned") < 4: bad.append("swiping did not turn the view")
print("FAIL: " + "; ".join(bad) if bad else "PASS"); sys.exit(bool(bad))
