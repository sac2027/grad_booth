"""Cut a studio photo (white background) into an RGBA PNG.
Usage: python3 tools/cutout.py in.webp out.png
Seeds GrabCut with: near-white pixels flood-connected to the left/right/bottom edges = background,
dark or saturated pixels = foreground, everything else = probable."""
import sys
import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
img = cv2.imread(src, cv2.IMREAD_COLOR)
h, w = img.shape[:2]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
v = hsv[..., 2].astype(int)
s = hsv[..., 1].astype(int)
mn = img.min(axis=2).astype(int)

# Local background brightness model: the studio wall is a smooth gradient, estimate it per row from the outer columns.
edge = np.concatenate([img[:, :12].reshape(h, -1, 3), img[:, -12:].reshape(h, -1, 3)], axis=1).min(axis=2)
row_bg = np.median(edge, axis=1).astype(int)  # (h,)
bgref = np.repeat(row_bg[:, None], w, axis=1)
near_bg = (mn >= bgref - 3) & (s < 18)

# Flood from left/right/bottom borders only (the headwear touches the top edge).
cand = near_bg.astype(np.uint8)
n, lab = cv2.connectedComponents(cand, connectivity=4)
border_labels = set(np.unique(np.concatenate([lab[:, 0], lab[:, -1], lab[-1, :]]))) - {0}
# Top edge: only the outer thirds where there is no headwear.
top = lab[0, :]
for x in list(range(0, int(w * 0.22))) + list(range(int(w * 0.78), w)):
    if top[x]:
        border_labels.add(top[x])
bg = np.isin(lab, list(border_labels))

mask = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
mask[cv2.erode(bg.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = cv2.GC_BGD
fg = (v < 120) | (s > 60)
mask[cv2.erode(fg.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0] = cv2.GC_FGD

bgm = np.zeros((1, 65), np.float64)
fgm = np.zeros((1, 65), np.float64)
cv2.grabCut(img, mask, None, bgm, fgm, 6, cv2.GC_INIT_WITH_MASK)
alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# Keep the largest component, fill holes, soften the edge by ~1px.
n, lab, stats, _ = cv2.connectedComponentsWithStats(alpha, connectivity=8)
if n > 1:
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    alpha = np.where(lab == big, 255, 0).astype(np.uint8)
inv = 255 - alpha
n2, lab2, stats2, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
for i in range(1, n2):
    x, y, ww, hh, area = stats2[i]
    touches = x == 0 or y == 0 or x + ww == w or y + hh == h
    if not touches and area < 4000:
        alpha[lab2 == i] = 255
alpha = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)

out = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
out[..., 3] = alpha
cv2.imwrite(dst, out)
print("ok", dst, (alpha > 128).mean())
