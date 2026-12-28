"""Is this screenshot a finished view? Bright, full of colour, and (given a second picture) different from that one."""
import sys
from PIL import Image, ImageChops, ImageStat
a = Image.open(sys.argv[1]).convert("RGB"); s = a.resize((108, 240)); px = list(s.getdata())
colours = len(set((r // 16, g // 16, b // 16) for r, g, b in px)); dark = sum(max(p) < 24 for p in px) / len(px)
diff = 99 if len(sys.argv) < 3 else sum(ImageStat.Stat(ImageChops.difference(a, Image.open(sys.argv[2]).convert("RGB"))).mean) / 3
sys.exit(not (colours >= 150 and dark < .4 and diff > 8))
