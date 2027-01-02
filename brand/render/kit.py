# kit.py - the press kit's two downloads, from the files in brand/
# (from the repository root: python3 brand/render/kit.py)
import glob, os, zipfile
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SIZES = ["1920x1080", "1080x1080", "1200x630", "1500x500", "1584x396"]
KITS = {
    "mulvium-brand-kit.zip": [
        "mulvium-wordmark-ink.svg", "mulvium-wordmark-ink.png", "mulvium-wordmark-white.svg", "mulvium-wordmark-white.png",
        "mulvium-sphere-transparent-1024.png", "mulvium-sphere-rings-transparent.png",
        "mulvium-sphere-1024.png", "mulvium-sphere-400.png"],
    "mulvium-images.zip": ["mulvium-sphere-rings-transparent.png", "mulvium-sphere-blue-transparent.png"]
        + [f"mulvium-{s}-{z}{x}.png" for s in ("wordmark", "cosmos") for z in SIZES for x in ("", "@2x")],
}
for name, files in KITS.items():
    with zipfile.ZipFile(name, "w", zipfile.ZIP_STORED) as z:
        for f in files:
            i = zipfile.ZipInfo(name[:-4] + "/" + f)  # a fixed date, so the same files make the same zip
            i.external_attr = 0o644 << 16
            z.writestr(i, open(f, "rb").read())
    print(name, len(files), os.path.getsize(name) // 1024, "KB")
