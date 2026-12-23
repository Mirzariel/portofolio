"""Checks the media of the site and makes the small photos.

Run this after adding a photo or video:  python tools/prepare_media.py

- Every file named in content/ and index.html must exist in img/.
- Each photo gets a copy of at most 800 pixels wide in img/small/. Cards, strips and
  galleries show that copy; the large original is only loaded when a picture is opened.
"""
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

SITE = Path(__file__).resolve().parent.parent
IMAGES = SITE / "img"
SMALL = IMAGES / "small"
MAX_WIDTH = 800


def files_in_content():
    """Paths inside img/ of every photo and video named in content/, and the logos."""
    text = "\n".join(path.read_text(encoding="utf-8") for path in (SITE / "content").glob("*.js"))
    paths = set()
    for name in re.findall(r'"([\w-]+\.(?:jpg|png|svg|mp4))"', text):
        if (IMAGES / "logo" / name).exists():
            paths.add(f"logo/{name}")
        elif name.endswith(".mp4"):
            paths |= {f"klip/{name}", f"klip/{name[:-4]}.jpg"}
        else:
            paths.add(name)
    paths |= {f"logo/{name}.png" for name in re.findall(r'\blogo: "([\w-]+)"', text)}
    page = (SITE / "index.html").read_text(encoding="utf-8")
    return paths | set(re.findall(r"""img/([\w./-]+\.(?:jpg|png|svg|mp4))""", text + page))


def make_small(path):
    """Returns True when a new copy was needed."""
    source = IMAGES / path
    target = SMALL / Path(path).with_suffix(".webp")
    if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
        return False
    target.parent.mkdir(parents=True, exist_ok=True)
    image = ImageOps.exif_transpose(Image.open(source))
    if image.width > MAX_WIDTH:
        image = image.resize((MAX_WIDTH, round(image.height * MAX_WIDTH / image.width)), Image.LANCZOS)
    image.convert("RGB").save(target, quality=84, method=6)
    return True


def main():
    paths = files_in_content()
    missing = sorted(path for path in paths if not (IMAGES / path).exists())
    if missing:
        sys.exit("Missing in img/: " + ", ".join(missing))
    photos = [path for path in paths if path.endswith(".jpg") or (path.endswith(".png") and not path.startswith("logo/"))]
    with ThreadPoolExecutor(4) as pool:
        made = sum(pool.map(make_small, photos))
    size = sum(file.stat().st_size for file in SMALL.rglob("*.webp")) / 1e6
    print(f"{len(paths)} files checked, {made} small photos made, {len(photos)} in total, {size:.1f} MB")


if __name__ == "__main__":
    main()
