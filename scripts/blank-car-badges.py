"""Blank the maker's badges on the simulator's car (a neutral, unbranded car).

Each badge is a small separate piece of chrome, found by its material and bounds (metres, model space):
  - steering.glb, SW_Chrome: the wheel emblem, centred on the hub (|z| < 3 cm) and front-most (x < -1.5 cm);
  - body.glb, Chrome_Plast: the grille emblem, at the very front (x > 1.98) and centred (|z| < 6 cm);
  - body.glb, HeadLight: the rear emblem and the model-name script on the tailgate (behind x = -1.70, between
    y = 0.54 and 0.66, each under 15 cm wide); the number plates (lower down) are left alone.
Each piece's vertices are collapsed onto one point, so it no longer renders and the plain surface behind it shows.
Running it again changes nothing. Run once per model tier:
    python -I scripts/blank-car-badges.py public/sim/cars/swift-2022/*/steering.glb public/sim/cars/swift-2022/*/body.glb
"""

def is_badge(material, xs, zs, ys=()):
    if material == "SW_Chrome":
        return max(abs(z) for z in zs) < 0.03 and max(xs) < -0.015
    if material == "Chrome_Plast":
        return min(xs) > 1.98 and max(abs(z) for z in zs) < 0.06 and len(xs) > 20
    if material == "HeadLight":
        return max(xs) < -1.70 and min(ys) > 0.54 and max(ys) < 0.66 and max(zs) - min(zs) < 0.15
    return False

import json, struct, sys

def accessor(b, j, bin0, i):
    a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
    ct = {5126: "f", 5123: "H", 5125: "I"}[a["componentType"]]
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    size = struct.calcsize(ct) * n; stride = bv.get("byteStride", size)
    base = bin0 + bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    return [base + k * stride for k in range(a["count"])], ct, n

for path in sys.argv[1:]:
    b = bytearray(open(path, "rb").read())
    l = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + l]); bin0 = 20 + l + 8
    mats = [m["name"] for m in j["materials"]]
    done = 0
    for mesh in j["meshes"]:
        for p in mesh["primitives"]:
            material = mats[p["material"]]
            if material not in ("SW_Chrome", "Chrome_Plast", "HeadLight"):
                continue
            offs, _, _ = accessor(b, j, bin0, p["attributes"]["POSITION"])
            P = [struct.unpack_from("<3f", b, o) for o in offs]
            ioffs, ict, _ = accessor(b, j, bin0, p["indices"])
            idx = [struct.unpack_from("<" + ict, b, o)[0] for o in ioffs]
            parent = list(range(len(P)))
            def find(x):
                while parent[x] != x:
                    parent[x] = parent[parent[x]]; x = parent[x]
                return x
            seen = {}
            for i, v in enumerate(P):
                k = tuple(round(c, 5) for c in v)
                if k in seen: parent[find(i)] = find(seen[k])
                else: seen[k] = i
            for t in range(0, len(idx), 3):
                a, c, d = idx[t:t + 3]; parent[find(a)] = find(c); parent[find(c)] = find(d)
            comps = {}
            for i in range(len(P)): comps.setdefault(find(i), []).append(i)
            for ids in comps.values():
                xs = [P[i][0] for i in ids]; zs = [P[i][2] for i in ids]
                if is_badge(material, xs, zs, [P[i][1] for i in ids]) and max(xs) - min(xs) > 1e-6:
                    cx = sum(xs) / len(xs); cy = sum(P[i][1] for i in ids) / len(ids); cz = sum(zs) / len(zs)
                    for i in ids: struct.pack_into("<3f", b, offs[i], cx, cy, cz)
                    done += len(ids)
    open(path, "wb").write(bytes(b))
    print(path, "badge vertices collapsed:", done)
