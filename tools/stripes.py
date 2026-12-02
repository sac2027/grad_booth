"""Build the recolourable satin-stripe layer for a cut-out body.
Usage: python3 tools/stripes.py cut.png out-stripes.png male|female
Output RGBA: RGB = normalised satin shading (white = highlight), A = stripe mask.
At runtime the kiosk multiplies this by the student's college colour."""
import sys
import cv2
import numpy as np

src, dst, kind = sys.argv[1], sys.argv[2], sys.argv[3]
img = cv2.imread(src, cv2.IMREAD_UNCHANGED)
bgr, a = img[..., :3], img[..., 3]
h, w = a.shape
hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
s, v = hsv[..., 1].astype(int), hsv[..., 2].astype(int)
m = (s < 32) & (v > 95) & (v < 236) & (a > 200)

# Spatial limits: only the sleeve/shoulder satin panels, never the white thobe or ghutra.
allow = np.zeros_like(m)
if kind == "male":
    allow[100:900, 40:250] = True   # left sleeve band (viewer's left)
    allow[90:460, 560:740] = True   # right shoulder band
else:
    allow[90:880, 40:240] = True    # left sleeve band
    allow[280:700, 420:740] = True  # right sleeve band
m &= allow

mask = m.astype(np.uint8) * 255
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
# Drop specks.
n, lab, st, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
keep = np.zeros_like(mask)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 1500:
        keep[lab == i] = 255
mask = cv2.GaussianBlur(keep, (5, 5), 0)

lum = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
ref = np.percentile(lum[keep > 0], 92) if (keep > 0).any() else 200
shade = np.clip(lum / ref, 0, 1.15) / 1.15 * 255
out = np.dstack([shade, shade, shade, mask]).astype(np.uint8)
cv2.imwrite(dst, out)
print("ok", dst, "coverage", round((keep > 0).mean(), 4))
