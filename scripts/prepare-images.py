"""Create web-sized copies of selected originals; never modifies image/.

Run manually with Python + Pillow. Vercel builds use the generated assets directly.
"""
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ORIGINALS = ROOT / "image"
OUTPUT = ROOT / "wp-content" / "photos"
MANIFEST = json.loads((ROOT / "scripts" / "site-images.json").read_text(encoding="utf-8"))


def load_photo(filename):
    source = (ORIGINALS / filename).resolve()
    originals = ORIGINALS.resolve()
    if source != originals and originals not in source.parents:
        raise ValueError(f"Invalid source: {filename}")
    with Image.open(source) as original:
        profile_data = original.info.get("icc_profile")
        photo = ImageOps.exif_transpose(original).convert("RGB")
        if profile_data:
            profile = ImageCms.ImageCmsProfile(io.BytesIO(profile_data))
            if "srgb" not in ImageCms.getProfileDescription(profile).lower():
                photo = ImageCms.profileToProfile(photo, profile, ImageCms.createProfile("sRGB"), outputMode="RGB")
    # Output files deliberately omit EXIF (including any GPS information).
    photo.info.clear()
    return photo


def write_photo(photo, destination, options):
    if "crop" in options:
        x1, y1, x2, y2 = options["crop"]
        photo = photo.crop((round(x1 * photo.width), round(y1 * photo.height),
                            round(x2 * photo.width), round(y2 * photo.height)))
    if "width" in options:
        photo = ImageOps.fit(photo, (options["width"], options["height"]),
                             method=Image.Resampling.LANCZOS,
                             centering=tuple(options.get("focus", [0.5, 0.5])))
    else:
        photo = ImageOps.contain(photo, (options["maxSize"], options["maxSize"]),
                                 method=Image.Resampling.LANCZOS)
    if destination.suffix == ".jpg":
        photo.save(destination, quality=86, optimize=True, progressive=True)
    elif destination.suffix == ".png":
        photo.save(destination, optimize=True)
    else:
        photo.save(destination, quality=82, method=5)
    return destination.stat().st_size


def prepare_role(item):
    name, options = item
    suffix = options.get("format", "webp")
    return write_photo(load_photo(options["source"]), OUTPUT / f"{name}.{suffix}", options)


def prepare_gallery(filename):
    photo = load_photo(filename)
    stem = Path(filename).stem.lower()
    full = write_photo(photo, OUTPUT / f"{stem}.webp", {"maxSize": 2400})
    thumb = write_photo(photo, OUTPUT / f"{stem}-thumb.webp",
                        {"width": 640, "height": 800, "focus": [0.5, 0.35]})
    return full + thumb


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    sources = {item["source"] for item in MANIFEST["roles"].values()} | set(MANIFEST["gallery"])
    missing = sorted(name for name in sources if not (ORIGINALS / name).is_file())
    if missing:
        raise FileNotFoundError(f"Missing originals: {', '.join(missing)}")
    with ThreadPoolExecutor(max_workers=2) as pool:
        sizes = list(pool.map(prepare_role, MANIFEST["roles"].items()))
        sizes += list(pool.map(prepare_gallery, MANIFEST["gallery"]))
    sizes.append(write_photo(load_photo(MANIFEST["roles"]["hero"]["source"]),
                             ROOT / "wp-content" / "pic" / "favicon.png",
                             {"width": 512, "height": 512, "focus": [0.6, 0.3]}))
    print(f"Prepared {len(MANIFEST['roles'])} image roles, {len(MANIFEST['gallery'])} gallery photos and favicon.")
    print(f"Generated assets: {sum(sizes) / 1024 / 1024:.2f} MB. Originals remain untouched.")


if __name__ == "__main__":
    main()
