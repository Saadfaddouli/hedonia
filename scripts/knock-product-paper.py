"""Retire le papier de fond des photos produit pour qu'elles posent sur le papier de la colonne."""
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "public" / "catalogue" / "products"
DATA = ROOT / "data" / "catalogue-products.json"


def paper_mask(rgb: np.ndarray) -> np.ndarray:
    r = rgb[:, :, 0].astype(np.int16)
    g = rgb[:, :, 1].astype(np.int16)
    b = rgb[:, :, 2].astype(np.int16)
    return (r > 214) & (g > 200) & (b > 185) & (g <= r + 8) & (np.abs(r - g) < 30) & (np.abs(g - b) < 36)


def knock(jpg: Path) -> str:
    bgr = cv2.imread(str(jpg), cv2.IMREAD_COLOR)
    if bgr is None:
        return "read"
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    mask = paper_mask(rgb).astype(np.uint8)
    _, labels = cv2.connectedComponents(mask, connectivity=4)
    border = np.unique(np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]]))
    border = border[border != 0]
    if border.size == 0:
        return "no-paper"
    kill = np.isin(labels, border)
    pct = float(kill.mean())
    if pct < 0.12 or pct > 0.93:
        return f"skip {pct:.2f}"
    bgra = cv2.cvtColor(bgr, cv2.COLOR_BGR2BGRA)
    bgra[:, :, 3] = np.where(kill, 0, 255).astype(np.uint8)
    out = jpg.with_suffix(".png")
    cv2.imwrite(str(out), bgra, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    return "ok"


def main():
    for junk in FOLDER.glob("_knock-*"):
        junk.unlink()
    stems = []
    skipped = []
    for jpg in sorted(FOLDER.glob("*.jpg")):
        status = knock(jpg)
        if status == "ok":
            stems.append(jpg.stem)
        else:
            skipped.append(f"{jpg.name} {status}")
    text = DATA.read_text(encoding="utf-8")
    for stem in stems:
        text = text.replace(f"/catalogue/products/{stem}.jpg", f"/catalogue/products/{stem}.png")
    DATA.write_text(text, encoding="utf-8")
    print(f"png {len(stems)} skip {len(skipped)}")
    for line in skipped[:40]:
        print(" ", line)


if __name__ == "__main__":
    main()
