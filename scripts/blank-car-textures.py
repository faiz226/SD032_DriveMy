"""Paint over the maker's marks in the simulator car's textures.

  - Sticker texture: the logo on the dashboard screen's "Studio" app tile;
  - HeadLight texture: the model name printed on the number plates.
Each area sits at a fixed fraction of its texture. Each row of the area is filled with the colour just beside it on
that row (the backgrounds are flat or vertical gradients), and the texture is written back into the .glb as WebP,
replacing the old image in place.
    python -I scripts/blank-car-textures.py public/sim/cars/swift-2022/*/body.glb
"""
import io, json, struct, sys
from PIL import Image

# material: (area in texture fractions x0, y0, x1, y1), column the fill colour is read from
JOBS = {
    "Sticker": ((0.271, 0.849, 0.296, 0.869), 0.267),
    "HeadLight": ((0.055, 0.012, 0.300, 0.082), 0.304),
}

def src(t):
    return t.get("source", t.get("extensions", {}).get("EXT_texture_webp", {}).get("source"))

for path in sys.argv[1:]:
    b = open(path, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl]); binstart = 20 + jl
    bl = struct.unpack("<I", b[binstart:binstart + 4])[0]; old = b[binstart + 8:binstart + 8 + bl]
    replaced = {}
    for name, (box, sample_x) in JOBS.items():
        mat = next((m for m in j["materials"] if m["name"] == name), None)
        if not mat:
            print(path, name, "not found: skipped"); continue
        tex = j["textures"][mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]]
        view = j["images"][src(tex)]["bufferView"]; tv = j["bufferViews"][view]
        im = Image.open(io.BytesIO(old[tv.get("byteOffset", 0):tv.get("byteOffset", 0) + tv["byteLength"]])).convert("RGBA")
        W, H = im.size
        x0, y0, x1, y1 = int(box[0] * W), int(box[1] * H), int(box[2] * W) + 1, int(box[3] * H) + 1
        sx = int(sample_x * W)
        for y in range(y0, y1):
            c = im.getpixel((sx, y))
            for x in range(x0, x1): im.putpixel((x, y), c)
        out = io.BytesIO(); im.save(out, "WEBP", quality=92); replaced[view] = out.getvalue()
        print(path, name, f"filled {x0},{y0}-{x1},{y1} of {W}x{H}")
    # rebuild the binary chunk, buffer views in offset order, swapping in the new images
    views = sorted(range(len(j["bufferViews"])), key=lambda i: j["bufferViews"][i].get("byteOffset", 0))
    bin_ = bytearray()
    for i in views:
        v = j["bufferViews"][i]; start = v.get("byteOffset", 0)
        data = replaced.get(i, old[start:start + v["byteLength"]])
        while len(bin_) % 4: bin_.append(0)
        v["byteOffset"] = len(bin_); v["byteLength"] = len(data); bin_ += data
    while len(bin_) % 4: bin_.append(0)
    j["buffers"][0]["byteLength"] = len(bin_)
    js = json.dumps(j, separators=(",", ":")).encode()
    while len(js) % 4: js += b" "
    glb = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_))
    glb += struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(bin_), b"BIN" + bytes(1)) + bytes(bin_)
    open(path, "wb").write(glb)
    print(path, f"{len(b)} -> {len(glb)} bytes")
