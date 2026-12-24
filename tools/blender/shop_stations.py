# Round 4 (FINAL-JUDGE-R3 "one gap"): each of the six stations is a Cycles close-up that switches on, rendered as a
# 16-frame dark-to-lit sequence the page scrubs by scroll. The live lightmap room could not hold close-up detail
# (12 of 12 pairs picked), so each station is its own small set built for a 30-90 cm camera, not a crop of the room.
#   Blender -b --factory-startup --python tools/blender/shop_stations.py -- --station 2 --out DIR [--pct 25 --samples 8 --frames 0,15]
# Writes DIR/st{n}-{1280|390}-{ff}.png and DIR/st{n}-meta.json (screen centres per frame); shop_frames_encode.py
# turns them into assets/frames/shop-st{n}-*.webp, the contact strip and assets/frames/shop-stations.json.
# Reuses shop.py's material helpers (exec'd without its main()) so the close-ups share the room's palette.
# No figures anywhere: the ledger is ruled and blank, labels are abstract bars (CONCEPT check 13).
import bpy, bmesh, math, os, sys, json, time, argparse
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "shop.py")).read()
_src = _src[:_src.rstrip().rfind("main()")]
L = {"__file__": os.path.join(HERE, "shop.py"), "__name__": "shop_lib"}
exec(compile(_src, os.path.join(HERE, "shop.py"), "exec"), L)
srgb, mat_new, setin, setp, box, cyl, curve_tube = (L[k] for k in ("srgb", "mat_new", "setin", "setp", "box", "cyl", "curve_tube"))
noise, maprange, mix_rgb, bump, wood, painted, link_obj, brick, gpu_on, MARK_GLB = (
    L[k] for k in ("noise", "maprange", "mix_rgb", "bump", "wood", "painted", "link_obj", "brick", "gpu_on", "MARK_GLB"))
BLUE_500, BLUE_LIGHT = L["BLUE_500"], L["BLUE_LIGHT"]

S_BLUE = (0.12, 0.36, 1.0)       # the S light colour: the house blue (#4E8CE8 family) pushed to a light source
WARM = (1.0, 0.66, 0.34)          # 2700 K-ish tungsten for the station lamps, so blue S + warm lamp read as two sources
STREET = (0.55, 0.66, 0.9)        # cool street glow through the shop glass: the only light in frame 0
FRAMES = 16
PUSH = 0.06                       # brief: a gentle push-in of about 6 percent over the 16 frames


# ---------- small node helpers ----------
def op(nt, kind, a, b=None, clamp=False):
    m = nt.nodes.new("ShaderNodeMath")
    m.operation = kind
    m.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            m.inputs[i].default_value = v
        else:
            nt.links.new(v, m.inputs[i])
    return m.outputs[0]


def mixc(nt, fac, a, b):
    m = nt.nodes.new("ShaderNodeMix")
    m.data_type = "RGBA"
    for sock, v in ((m.inputs[6], a), (m.inputs[7], b)):
        if isinstance(v, tuple):
            sock.default_value = v
        else:
            nt.links.new(v, sock)
    if isinstance(fac, (int, float)):
        m.inputs["Factor"].default_value = fac
    else:
        nt.links.new(fac, m.inputs["Factor"])
    return m.outputs[2]


def pbr(name, color, rough=0.4, metallic=0.0, coat=0.0, var=0.18, scale=30.0, bump_s=0.0, aniso=0.0,
        dust=0.0, scratch=0.0, sss=0.0, trans=0.0, ior=1.45):
    """One material factory for the close-ups: tone and roughness vary with a noise (nothing is one flat value
    at 40 cm), optional fine scratches in the roughness (scuffed plastic, worn varnish) and a dust film on
    up-facing faces (the brief's 'slight dust/wear')."""
    m, nt, p = mat_new(name)
    n = noise(nt, scale, 6.0)
    dark = tuple(c * (1 - var) for c in color[:3]) + (1,)
    col = mix_rgb(nt, n.outputs["Fac"], dark, tuple(color[:3]) + (1,))
    rough_o = maprange(nt, n.outputs["Fac"], max(0.02, rough - 0.07), rough + 0.08)
    if scratch:
        sc = noise(nt, 1.0, 2.0, mapscale=(900.0, 18.0, 18.0))
        sm = maprange(nt, sc.outputs["Fac"], 0.0, scratch, 0.6, 0.68)
        rough_o = op(nt, "ADD", rough_o, sm, clamp=True)
    if dust:
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geo.outputs["Normal"], sep.inputs["Vector"])
        up = maprange(nt, sep.outputs["Z"], 0.0, 1.0, 0.55, 0.95)
        dn = noise(nt, 160.0, 8.0)
        dm = op(nt, "MULTIPLY", up, maprange(nt, dn.outputs["Fac"], 0.0, dust, 0.45, 0.7))
        col = mixc(nt, dm, col, (0.32, 0.30, 0.27, 1))
        rough_o = op(nt, "ADD", rough_o, op(nt, "MULTIPLY", dm, 0.5), clamp=True)
    nt.links.new(col, p.inputs["Base Color"])
    nt.links.new(rough_o, p.inputs["Roughness"])
    setin(p, "Metallic", metallic)
    setin(p, "Coat Weight", coat)
    setin(p, "Coat Roughness", 0.08)
    if aniso:
        setin(p, "Anisotropic", aniso)
    if sss:
        setin(p, "Subsurface Weight", sss)
        setin(p, "Subsurface Radius", (0.002, 0.0015, 0.001))
    if trans:
        setin(p, "Transmission Weight", trans)
        setin(p, "IOR", ior)
    if bump_s:
        bn = noise(nt, scale * 4, 8.0)
        bump(nt, bn.outputs["Fac"], bump_s, p)
    return m, p


def glow(name, base, emis_color, rough=0.3, trans=0.0):
    """A lamp/lens material whose Emission Strength the timeline drives (0 = off). Returns (material, bsdf)."""
    m, nt, p = mat_new(name)
    setin(p, "Base Color", base)
    setin(p, "Roughness", rough)
    setin(p, "Coat Weight", 0.6)
    setin(p, "Emission Color", tuple(emis_color[:3]) + (1,))
    setin(p, "Emission Strength", 0.0)
    if trans:
        setin(p, "Transmission Weight", trans)
    return m, p


def point(name, loc, color, radius=0.0, hidden=True):
    d = bpy.data.lights.new(name, "POINT")
    d.color = color
    d.energy = 0.0
    setp(d, "shadow_soft_size", radius)
    o = link_obj(bpy.data.objects.new(name, d))
    o.location = loc
    if hidden:
        setp(o, "visible_camera", False)
        setp(o, "visible_glossy", False)
    return d


def area(name, loc, aim, size, color, energy=0.0, shape="SQUARE", size_y=None, spread=None):
    d = bpy.data.lights.new(name, "AREA")
    d.size, d.color, d.energy = size, color, energy
    if size_y:
        d.shape, d.size_y = "RECTANGLE", size_y
    if spread is not None:
        setp(d, "spread", spread)
    o = link_obj(bpy.data.objects.new(name, d))
    o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    setp(o, "visible_camera", False)
    return d


def mesh_obj(name, bm, mat, smooth=False, bevel=0.0, seg=2, subsurf=0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link_obj(bpy.data.objects.new(name, me))
    if mat is not None:
        o.data.materials.append(mat)
    if smooth:
        for pl in me.polygons:
            pl.use_smooth = True
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, seg
        b.limit_method = "ANGLE"
        setp(b, "harden_normals", True)
    if subsurf:
        s = o.modifiers.new("sub", "SUBSURF")
        s.levels = s.render_levels = subsurf
    return o


def lathe(name, prof, mat, loc, segs=48, sub=1):
    """Revolve a (r, z) profile; the mugs, lamp base, jack sleeves. Smooth + one subsurf level so the rim is round."""
    bm = bmesh.new()
    rings = []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof])
    for i in range(segs):
        A, B = rings[i], rings[(i + 1) % segs]
        for j in range(len(prof) - 1):
            bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, bm, mat, smooth=True, subsurf=sub)
    o.location = loc
    return o


def rbox(name, size, loc, mat, bevel=0.004, rot=(0, 0, 0), seg=3):
    o = box(name, size, loc, mat, bevel, rot)
    if bevel:
        o.modifiers["bevel"].segments = seg
    return o


# ---------- the shared set: a dark corner of the shop, street glow from the glass, the S ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    w = bpy.data.worlds.new("world")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.010, 0.014, 0.026, 1)
    bg.inputs["Strength"].default_value = 0.35
    sc.world = w
    return sc


def make_S(loc, height, yaw=0.0):
    """The chrome S as a light (brief item 2): blue emissive core inside a chrome rim, and a real point light inside
    it on the same ramp, so the object and the wall take blue light from the S, not from an off-screen key."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=MARK_GLB)
    mk = bpy.data.objects["Mesh_0"]
    mk.name = "stradigi_S"
    mk.parent = None
    bpy.context.view_layer.update()
    s = height / max(mk.dimensions.z, 1e-6) * mk.scale.z
    mk.scale = (s, s, s)
    mk.rotation_euler = (0, 0, yaw)
    mk.location = loc
    for o in list(bpy.data.objects):   # importer empties only: smoke 1 also deleted the door and lever pivots
        if o not in before and o is not mk and o.type == "EMPTY":
            bpy.data.objects.remove(o)
    mat = mk.data.materials[0]
    nt = mat.node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    core = nt.nodes["Principled BSDF"]
    for l in list(core.inputs["Base Color"].links):
        nt.links.remove(l)
    setin(core, "Base Color", BLUE_500)
    setin(core, "Roughness", 0.06)
    setin(core, "Coat Weight", 1.0)
    setin(core, "Coat Roughness", 0.02)
    setin(core, "Transmission Weight", 0.35)   # glass over a lit core: it still reads as a surface when dim
    setin(core, "Emission Color", S_BLUE + (1,))
    setin(core, "Emission Strength", 0.0)
    chrome = nt.nodes.new("ShaderNodeBsdfPrincipled")
    setin(chrome, "Base Color", (0.86, 0.88, 0.92, 1))
    setin(chrome, "Metallic", 1.0)
    setin(chrome, "Roughness", 0.07)
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.inputs["From Min"].default_value, rng.inputs["From Max"].default_value = 0.35, 0.65
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tex.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs[0], rng.inputs["Value"])
    nt.links.new(rng.outputs["Result"], mix.inputs["Fac"])
    nt.links.new(core.outputs["BSDF"], mix.inputs[1])
    nt.links.new(chrome.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    setp(mk, "visible_shadow", False)   # the light sits inside the mesh; the shell must not shadow its own light
    lt = point("S_light", Vector(loc) + Vector((0, 0.016, 0)), S_BLUE, 0.0)   # final st1: 12 mm IN FRONT it lit the face white; behind, the face keeps its own blue glow and the light still spills past the shadowless shell
    # chrome needs something to mirror or it reads black in the dark frames: a soft cool card above-behind
    rim = area("S_rim", Vector(loc) + Vector((0.25, 0.35, 0.3)), loc, 0.25, (0.8, 0.88, 1.0), 0.0)
    setp(bpy.data.objects["S_rim"], "visible_diffuse", False)   # rim only shows in reflections: no extra key
    return dict(obj=mk, core=core, light=lt, rim=rim)


def street_glow(target, from_dir=(1.0, -0.9, 0.55), dist=1.6, size=0.9, mullions=True):
    """Frame 0's only light: cool glow through the shop glass. A cross of mullion bars between it and the set
    throws the window's shadow, which is what makes a dark frame read as 'a room at night' and not a void."""
    d = Vector(from_dir).normalized()
    loc = Vector(target) + d * dist
    lt = area("street", loc, target, size, STREET, 0.0)
    if mullions:
        mm = pbr("mullion", (0.02, 0.02, 0.02, 1), 0.6)[0]
        mid = Vector(target) + d * (dist * 0.55)
        rot = d.to_track_quat("Z", "Y").to_euler()
        for k, (sx, sz) in enumerate(((0.03, 0.9), (0.9, 0.03))):
            o = box(f"mullion{k}", (sx, sz, 0.02), mid, mm, 0.0, rot)
            setp(o, "visible_camera", False)
            setp(o, "visible_glossy", False)
    return lt


def counter(w=1.6, d=1.1, y0=0.0):
    m = wood("counter_wood", srgb("#2a1a10"), srgb("#4a2f1c"), rough=0.34)
    o = rbox("counter", (w, d, 0.05), (0, y0, -0.025), m, 0.006)
    return o


def wall(y, w=2.4, h=1.8, z0=-0.6, kind="plaster"):
    if kind == "brick":
        m = brick("wall_brick")
    else:
        m = painted("wall_plaster", srgb("#2b3341"), rough=0.8, grime=0.45, bump_s=0.12)
    return box("wall", (w, 0.04, h), (0, y + 0.02, z0 + h / 2), m, 0.0)


# ---------- station 1: the desk phone (Smart Automation) ----------
def st_phone():
    counter()
    wall(0.42)
    body_m, _ = pbr("phone_plastic", srgb("#1c1e23"), 0.3, coat=0.25, var=0.04, scale=3, scratch=0.06, dust=0.05)  # smoke 1: var .25 @ 60 + dust .5 read as granite
    key_m, key_p = glow("phone_key", srgb("#5d636b"), (0.55, 0.85, 1.0), 0.35, trans=0.15)
    key_p.inputs["Subsurface Weight"].default_value = 0.4
    lcd_m, lcd_p = glow("phone_lcd", (0.01, 0.015, 0.02, 1), (0.1, 0.55, 0.75), 0.25)
    lamp_m, lamp_p = glow("phone_lamp", (0.25, 0.01, 0.01, 1), (1.0, 0.06, 0.03), 0.1, trans=0.4)
    chrome_m, _ = pbr("phone_chrome", (0.8, 0.8, 0.82, 1), 0.12, metallic=1.0)
    cord_m, _ = pbr("cord", srgb("#121317"), 0.35, coat=0.3)
    # base: a wedge in the yz profile, extruded across x; front lip low, back high (a 1990s office desk set)
    W, D = 0.21, 0.23
    prof = [(-D / 2, 0.0), (D / 2, 0.0), (D / 2, 0.072), (D / 2 - 0.05, 0.08), (-D / 2 + 0.012, 0.034), (-D / 2, 0.024)]
    bm = bmesh.new()
    a = [bm.verts.new((-W / 2, y, z)) for y, z in prof]
    b = [bm.verts.new((W / 2, y, z)) for y, z in prof]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    for i in range(len(prof)):
        j = (i + 1) % len(prof)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    base = mesh_obj("phone_base", bm, body_m, smooth=True, bevel=0.007, seg=4)
    slope = math.atan2(0.08 - 0.034, (D / 2 - 0.05) - (-D / 2 + 0.012))

    def on_slope(x, t, lift=0.0):   # t = 0..1 along the sloped top from front to back
        y = (-D / 2 + 0.012) + t * ((D / 2 - 0.05) - (-D / 2 + 0.012))
        z = 0.034 + t * (0.08 - 0.034)
        n = Vector((0, -math.sin(slope), math.cos(slope)))
        return Vector((x, y, z)) + n * lift
    rot = (slope, 0, 0)
    # keypad 3 x 4, right half; each key a pillowed cap that glows from beneath when the phone wakes
    for r in range(4):
        for c in range(3):
            p = on_slope(0.022 + c * 0.024, 0.16 + (3 - r) * 0.13, 0.004)
            k = rbox(f"key{r}{c}", (0.019, 0.016, 0.007), p, key_m, 0.0028, rot, 4)
    # a gasket plate under the keys (darker), slight recess
    rbox("keypad_plate", (0.085, 0.072, 0.002), on_slope(0.046, 0.355, 0.0008), pbr("gasket", srgb("#0b0c0e"), 0.6)[0], 0.002, rot)
    # LCD and line keys
    rbox("lcd", (0.075, 0.026, 0.003), on_slope(0.045, 0.86, 0.0015), lcd_m, 0.0015, rot)
    rbox("lcd_bezel", (0.083, 0.032, 0.002), on_slope(0.045, 0.86, 0.0004), pbr("bezel", srgb("#08090a"), 0.2, coat=0.8)[0], 0.002, rot)
    for i in range(4):
        rbox(f"linekey{i}", (0.012, 0.009, 0.005), on_slope(0.088, 0.2 + i * 0.13, 0.0025), body_m, 0.002, rot)
    # red status lamp: a small dome lens in a chrome bezel, top right
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0055, location=on_slope(0.088, 0.82, 0.0005), segments=24, ring_count=12)
    lens = bpy.context.active_object
    lens.scale = (1, 1, 0.6)
    lens.rotation_euler = rot
    lens.data.materials.append(lamp_m)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0062, minor_radius=0.0012, location=on_slope(0.088, 0.82, 0.0005), rotation=rot)
    bpy.context.active_object.data.materials.append(chrome_m)
    bpy.ops.object.shade_smooth()
    red = point("phone_red", on_slope(0.088, 0.82, 0.012), (1.0, 0.08, 0.04), 0.002)
    # handset: lies in the cradle on the left, along y. Handle = a tube; ear and mouth cups = beveled discs.
    hx, hz = -0.055, 0.082
    y0, y1 = -0.085, 0.07
    grip = [(hx, y0, hz + 0.004), (hx, y0 + 0.04, hz + 0.022), (hx, (y0 + y1) / 2, hz + 0.028), (hx, y1 - 0.04, hz + 0.03), (hx, y1, hz + 0.014)]
    h = curve_tube("handset_grip", grip, 0.017, body_m)
    h.data.bevel_resolution = 6
    h.scale = (1.35, 1, 0.75)   # an oval section, not a broom handle
    h.location = (hx * (1 - 1.35), 0, hz * (1 - 0.75))
    for nm, y, z in (("ear", y1 - 0.006, hz - 0.002), ("mouth", y0 + 0.004, hz - 0.006)):
        cup = cyl(f"handset_{nm}", 0.03, 0.03, (hx, y, z), body_m, (0, 0, 0), 48, bevel=0.009)
        cup.modifiers["bevel"].segments = 5
    # cradle ridges the cups rest on
    for y in (y1 - 0.006, y0 + 0.004):
        rbox("cradle", (0.07, 0.03, 0.018), (hx, y, hz - 0.03), body_m, 0.006)
    # coiled cord: a helix wound round a path from the mouth end, down to the desk, back into the base side
    path = [Vector((hx - 0.03, y0 - 0.005, hz - 0.012)), Vector((hx - 0.07, y0 - 0.06, 0.03)),
            Vector((hx - 0.11, y0 - 0.02, 0.012)), Vector((hx - 0.12, 0.02, 0.012)), Vector((-W / 2 - 0.002, 0.05, 0.02))]
    pts = []
    N = 420
    turns = 46
    def along(t):   # catmull-rom along the path
        seg = min(int(t * (len(path) - 1)), len(path) - 2)
        u = t * (len(path) - 1) - seg
        p0 = path[max(seg - 1, 0)]; p1 = path[seg]; p2 = path[seg + 1]; p3 = path[min(seg + 2, len(path) - 1)]
        return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)
    for i in range(N + 1):
        t = i / N
        c = along(t)
        tan = (along(min(t + 0.002, 1)) - along(max(t - 0.002, 0))).normalized()
        n1 = tan.cross(Vector((0, 0, 1)))
        if n1.length < 1e-4:
            n1 = Vector((1, 0, 0))
        n1.normalize()
        n2 = tan.cross(n1)
        ang = 2 * math.pi * turns * t
        pts.append(c + (n1 * math.cos(ang) + n2 * math.sin(ang)) * 0.0055)
    cu = bpy.data.curves.new("coil", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = 0.0019, 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for spt, p in zip(sp.points, pts):
        spt.co = (p.x, p.y, p.z, 1)
    co = link_obj(bpy.data.objects.new("coil", cu))
    co.data.materials.append(cord_m)
    # rubber feet and a paper notepad edge for scale
    pad = rbox("notepad", (0.09, 0.12, 0.008), (0.2, -0.02, 0.004), pbr("notepad", srgb("#d9d2bd"), 0.85, var=0.08)[0], 0.0015,
               (0, 0, math.radians(-12)))
    pen = cyl("pen", 0.0045, 0.14, (0.19, -0.1, 0.0047), pbr("pen", srgb("#0d1a33"), 0.2, coat=0.8)[0],
              (0, math.radians(90), math.radians(28)), 24, bevel=0.0015)

    def anim(t, e):
        k = smooth(t, 0.15, 0.75)
        key_p.inputs["Emission Strength"].default_value = 0.5 * k   # smoke 1: 2.2 blew the caps to white tiles
        lcd_p.inputs["Emission Strength"].default_value = 0.22 * smooth(t, 0.3, 0.8)
        lamp_p.inputs["Emission Strength"].default_value = 18.0 * smooth(t, 0.05, 0.35)
        red.energy = 0.025 * smooth(t, 0.05, 0.35)   # 0.25 painted the notepad solid red
    return dict(
        subject=Vector((0.0, 0.0, 0.05)), anim=anim,
        S=dict(loc=(0.0, 0.19, 0.115), h=0.07, yaw=math.radians(-18)),
        cams={"1280": dict(target=(0.03, 0.0, 0.05), az=22, el=30, dist=0.62, lens=40, fstop=8, screen=(0.66, 0.5)),
              "390": dict(target=(0.03, 0.02, 0.07), az=18, el=34, dist=0.56, lens=34, fstop=8, screen=(0.5, 0.31))},
        street=dict(from_dir=(-0.4, 1.0, 0.7), dist=1.4), s_scale=1.0)


# ---------- station 2: the five-star sign (Authority Builder) ----------
def star_faceted(name, r_out, r_in, side, apex, mat):
    bm = bmesh.new()
    front, back = [], []
    for k in range(10):
        a = math.pi / 2 + k * math.pi / 5
        r = r_out if k % 2 == 0 else r_in
        front.append(bm.verts.new((r * math.cos(a), -side, r * math.sin(a))))
        back.append(bm.verts.new((r * math.cos(a), 0.0, r * math.sin(a))))
    tip = bm.verts.new((0, -side - apex, 0))
    for k in range(10):
        j = (k + 1) % 10
        bm.faces.new((front[k], front[j], tip))
        bm.faces.new((back[k], back[j], front[j], front[k]))
    bm.faces.new(back[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, bm, mat, smooth=False, bevel=0.0012, seg=2)
    o.modifiers["bevel"].angle_limit = math.radians(20)
    return o


def st_sign():
    wall(0.05, w=5.0, h=2.0, z0=-1.0)   # final 1: the facade brick at 40 cm read as a cartoon grid; painted plaster takes the spill
    frame_m, _ = pbr("sign_frame", srgb("#141518"), 0.32, metallic=0.85, var=0.3, scale=80, scratch=0.25, dust=0.6, aniso=0.4)
    face_m, _ = pbr("sign_face", srgb("#05070c"), 0.12, coat=1.0, var=0.12, scale=40)
    W, H, Dp = 0.66, 0.2, 0.05
    yb = 0.03            # back of the box 2 cm off the wall: room for the halo to spill onto the brick
    yc = yb - Dp / 2
    rbox("sign_back", (W, 0.006, H), (0, yb - 0.003, 0), frame_m, 0.002)
    rbox("sign_face", (W - 0.03, 0.004, H - 0.03), (0, yb - Dp + 0.01, 0), face_m, 0.0015)
    for nm, sz, loc in (("top", (W, Dp, 0.016), (0, yc, H / 2 - 0.008)), ("bot", (W, Dp, 0.016), (0, yc, -H / 2 + 0.008)),
                        ("l", (0.016, Dp, H), (-W / 2 + 0.008, yc, 0)), ("r", (0.016, Dp, H), (W / 2 - 0.008, yc, 0))):
        rbox(f"sign_{nm}", sz, loc, frame_m, 0.004)
    # stand-off bolts at the corners (a sign that is screwed to a wall, not pasted on the render)
    bolt_m, _ = pbr("bolt", (0.7, 0.68, 0.62, 1), 0.3, metallic=1.0)
    for x in (-W / 2 + 0.03, W / 2 - 0.03):
        for z in (-H / 2 + 0.03, H / 2 - 0.03):
            cyl("bolt", 0.0045, 0.004, (x, yb - Dp - 0.001, z), bolt_m, (math.radians(90), 0, 0), 16, bevel=0.0012)
    # the lit frame: a neon tube inset round the face
    neon_m, neon_p = glow("neon", (0.05, 0.08, 0.15, 1), S_BLUE, 0.1, trans=0.5)
    m_in = 0.026
    rect = [(-W / 2 + m_in, yb - Dp + 0.004, -H / 2 + m_in), (W / 2 - m_in, yb - Dp + 0.004, -H / 2 + m_in),
            (W / 2 - m_in, yb - Dp + 0.004, H / 2 - m_in), (-W / 2 + m_in, yb - Dp + 0.004, H / 2 - m_in)]
    cu = bpy.data.curves.new("neon", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = 0.0032, 4
    sp = cu.splines.new("POLY")
    sp.points.add(3)
    for spt, p in zip(sp.points, rect):
        spt.co = (*p, 1)
    sp.use_cyclic_u = True
    link_obj(bpy.data.objects.new("neon", cu)).data.materials.append(neon_m)
    halo = area("halo", (0, yb - 0.004, 0), (0, 0.4, 0), 0.6, S_BLUE, 0.0, size_y=0.16)   # backlight onto the brick
    face_fill = area("neon_fill", (0, yb - Dp - 0.03, 0), (0, 0.5, 0), 0.62, S_BLUE, 0.0, size_y=0.16)
    # five raised faceted stars, each its own material so they can come on one at a time
    stars = []
    for i in range(5):
        x = (i - 2) * 0.112
        m, p = glow(f"star{i}", srgb("#c8963e"), WARM, 0.16)
        setin(p, "Metallic", 0.9)
        o = star_faceted(f"star{i}", 0.043, 0.018, 0.006, 0.011, m)
        o.location = (x, yb - Dp + 0.008, -0.002)
        lt = point(f"star_l{i}", (x, yb - Dp - 0.03, 0), WARM, 0.01)
        stars.append((p, lt))

    def anim(t, e):
        neon_p.inputs["Emission Strength"].default_value = 1.6 * smooth(t, 0.0, 0.35)
        halo.energy = 5.0 * smooth(t, 0.0, 0.4)
        face_fill.energy = 0.05 * smooth(t, 0.0, 0.4)   # smoke 1: 0.6 washed the smoked face to flat pale blue
        for i, (p, lt) in enumerate(stars):
            s = smooth(t, 0.2 + i * 0.12, 0.32 + i * 0.12)   # one by one, left to right
            p.inputs["Emission Strength"].default_value = 0.8 * s   # 7 and 2.6 went cream-flat: low glow so the gold facets still read
            lt.energy = 0.9 * s
    return dict(
        subject=Vector((0, yb - Dp, 0)), anim=anim,
        S=dict(loc=(0.2, -0.1, 0.205), h=0.1, yaw=math.radians(-20)),
        cams={"1280": dict(target=(0.03, -0.04, 0.06), az=34, el=6, dist=1.2, lens=32, fstop=8, screen=(0.65, 0.5)),   # v2: the fifth star crossed the 85% safe edge
              "390": dict(target=(0.03, -0.04, 0.05), az=40, el=8, dist=1.45, lens=26, fstop=8, screen=(0.5, 0.31))},
        street=dict(from_dir=(1.0, -1.0, 0.3), dist=1.7, energy=4.0))


# ---------- station 3: the switchboard (Business Engine) ----------
def st_switch():
    wall(0.2, kind="plaster")
    cab_m = wood("cab_wood", srgb("#1e120a"), srgb("#3f2615"), rough=0.3)
    plate_m, _ = pbr("jack_plate", srgb("#0c0c0d"), 0.38, coat=0.6, var=0.25, scale=50, scratch=0.3, dust=0.4)
    brass_m, _ = pbr("brass", srgb("#a8813f"), 0.28, metallic=1.0, var=0.3, scale=90, dust=0.3)
    hole_m, _ = pbr("hole", (0.0, 0.0, 0.0, 1), 0.9)
    bake_m, _ = pbr("bakelite", srgb("#1a0f0a"), 0.22, coat=0.7, var=0.3, scale=40)
    cord_m, _ = pbr("cord_fabric", srgb("#3a1512"), 0.7, var=0.35, scale=300, bump_s=0.3)
    W, H = 0.56, 0.42
    rbox("cab_back", (W + 0.08, 0.04, H + 0.16), (0, 0.04, 0.02), cab_m, 0.006)
    rbox("plate", (W, 0.008, H), (0, 0.016, 0.0), plate_m, 0.002)
    cols, rows = 8, 4
    dx, dz = 0.062, 0.075
    x0, z0 = -(cols - 1) * dx / 2, -0.14
    jack_locs = []
    for r in range(rows):
        for c in range(cols):
            p = (x0 + c * dx, 0.011, z0 + r * dz)
            jack_locs.append(p)
    # one jack built then instanced by array modifiers (32 of them; three.js has no say here, Cycles instancing is free)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0085, minor_radius=0.0022, location=jack_locs[0], rotation=(math.radians(90), 0, 0),
                                     major_segments=32, minor_segments=12)
    ring = bpy.context.active_object
    ring.data.materials.append(brass_m)
    bpy.ops.object.shade_smooth()
    hole = cyl("hole", 0.0064, 0.004, (jack_locs[0][0], 0.0115, jack_locs[0][2]), hole_m, (math.radians(90), 0, 0), 24)
    for o in (ring, hole):
        a1 = o.modifiers.new("ax", "ARRAY")
        a1.count, a1.use_relative_offset, a1.use_constant_offset = cols, False, True
        a1.constant_offset_displace = (dx, 0, 0)
        a2 = o.modifiers.new("az", "ARRAY")
        a2.count, a2.use_relative_offset, a2.use_constant_offset = rows, False, True
        # the ring is rotated 90 deg about x, so its local z is world -y: offset along local -y = world +z
        a2.constant_offset_displace = (0, dz, 0)   # v1: -dz sent the rings DOWN while the holes went up (R_x(90) maps local y to world z)
    # little lamp caps over each column: amber opal domes in brass bezels, one per column so they can come on in turn
    lamps = []
    for c in range(cols):
        x = x0 + c * dx
        m, p = glow(f"sw_lamp{c}", srgb("#5a3a10"), (1.0, 0.62, 0.22), 0.15, trans=0.3)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0095, location=(x, 0.01, H / 2 - 0.045), segments=32, ring_count=16)
        dome = bpy.context.active_object
        dome.scale = (1, 0.55, 1)
        dome.data.materials.append(m)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_torus_add(major_radius=0.0105, minor_radius=0.0018, location=(x, 0.011, H / 2 - 0.045), rotation=(math.radians(90), 0, 0))
        bpy.context.active_object.data.materials.append(brass_m)
        bpy.ops.object.shade_smooth()
        lt = point(f"sw_l{c}", (x, -0.012, H / 2 - 0.045), (1.0, 0.6, 0.25), 0.003)
        lamps.append((p, lt))
    # a blank brass nameplate strip under the lamps (no words: abstract)
    rbox("nameplate", (W - 0.06, 0.003, 0.018), (0, 0.011, H / 2 - 0.08), brass_m, 0.001)
    # shelf with the answering plugs standing in a row, cords dropping into it
    shelf_y = -0.11
    rbox("shelf", (W + 0.08, 0.2, 0.024), (0, shelf_y + 0.0, -H / 2 - 0.04), cab_m, 0.005)

    def plug(name, base, direction, length=0.05):
        d = Vector(direction).normalized()
        rot = d.to_track_quat("Z", "Y").to_euler()
        p0 = Vector(base)
        cyl(f"{name}_tip", 0.0034, 0.02, p0 + d * 0.0, brass_m, rot, 20, bevel=0.0008)
        cyl(f"{name}_grip", 0.0068, length, p0 + d * (0.01 + length / 2), bake_m, rot, 28, bevel=0.0025)
        return p0 + d * (0.012 + length)
    shelf_top = -H / 2 - 0.028
    tails = []
    for c in range(cols):
        x = x0 + c * dx
        base = Vector((x, shelf_y - 0.03, shelf_top + 0.002))
        tails.append((x, plug(f"ans{c}", base, (0, -0.25, 1), 0.045)))
    # three patch cords: from a jack, droop, back down into the shelf hole behind its plug
    for k, (jc, sc) in enumerate(((jack_locs[1 * cols + 2], 1), (jack_locs[2 * cols + 5], 6), (jack_locs[0 * cols + 6], 3))):
        end = plug(f"patch{k}", Vector(jc) + Vector((0, -0.002, 0)), (0, -1, -0.08), 0.045)
        hole_pt = Vector((x0 + sc * dx + 0.012, shelf_y + 0.035, shelf_top))
        # v1 sagged below the shelf top, so the visible cord rose out of the shelf like a stalk; now it hangs in
        # front of the board and bottoms out just above the shelf before dropping into its hole
        sag = shelf_top + 0.03 + 0.012 * k
        mid = (end + hole_pt) / 2
        curve_tube(f"patch_cord{k}", [end, end + Vector((0, -0.03, -0.06)), Vector((mid.x, shelf_y - 0.07, sag)),
                                      hole_pt + Vector((0, -0.03, 0.03)), hole_pt], 0.0035, cord_m)
    for c, (x, top) in enumerate([]):   # smoke 3: the answering-cord loops read as a row of hooks; plugs stand alone
        curve_tube(f"ans_cord{c}", [top, top + Vector((0, 0.01, 0.015)), Vector((x, shelf_y + 0.04, shelf_top + 0.01)),
                                    Vector((x, shelf_y + 0.06, shelf_top - 0.005))], 0.0032, cord_m)
    # toggle keys on the shelf front edge
    for c in range(cols):
        x = x0 + c * dx
        cyl(f"key_base{c}", 0.006, 0.006, (x, shelf_y - 0.075, shelf_top + 0.003), brass_m, (0, 0, 0), 20, bevel=0.0015)
        cyl(f"key_lever{c}", 0.003, 0.03, (x, shelf_y - 0.075, shelf_top + 0.018), bake_m, (math.radians(-12), 0, 0), 16, bevel=0.001)
    glow_fill = area("board_glow", (0, -0.08, H / 2 + 0.02), (0, 0.02, 0.0), 0.5, (1.0, 0.62, 0.25), 0.0, size_y=0.05)

    def anim(t, e):
        for c, (p, lt) in enumerate(lamps):
            s = smooth(t, 0.12 + c * 0.075, 0.2 + c * 0.075)   # left to right
            p.inputs["Emission Strength"].default_value = 10.0 * s
            lt.energy = 0.08 * s
        glow_fill.energy = 2.6 * smooth(t, 0.3, 0.95)   # v1: the jack field stayed near black at the lit frame
    return dict(
        subject=Vector((0, 0.0, -0.02)), anim=anim,
        S=dict(loc=(0.24, -0.17, 0.06), h=0.095, yaw=math.radians(-22)),
        cams={"1280": dict(target=(0.02, -0.03, -0.03), az=26, el=12, dist=1.25, lens=34, fstop=9, screen=(0.67, 0.5)),
              "390": dict(target=(0.02, -0.03, 0.0), az=24, el=14, dist=1.3, lens=28, fstop=9, screen=(0.5, 0.32))},
        street=dict(from_dir=(1.0, -0.8, 0.5), dist=1.6), s_scale=1.5)


# ---------- station 4: the ledger (Financial Clarity) ----------
def ledger_paper(name, left):
    """Account-book page on the page mesh's UVs (u: spine 0 -> fore-edge 1, v: foot 0 -> head 1): pale blue rules
    every 7 mm, a head band, red double column rules (date | particulars | two cash columns), paper grain and a
    few pencil strokes in the particulars column that read as handwriting and carry no figure (check 13)."""
    m, nt, p = mat_new(name)
    uv = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs["Vector"])
    u0, v = sep.outputs["X"], sep.outputs["Y"]
    u = op(nt, "SUBTRACT", 1.0, u0) if left else u0   # left page: measure from its outer edge like the right page does
    ROWS, HEAD = 38.0, 0.86

    def line(coord, c, w):   # 1 inside a band |coord-c| < w, soft edge so it antialiases cleanly at 1280
        d = op(nt, "ABSOLUTE", op(nt, "SUBTRACT", coord, c))
        return maprange(nt, d, 1.0, 0.0, w * 0.6, w)
    fr = op(nt, "FRACT", op(nt, "MULTIPLY", v, ROWS))
    rule = maprange(nt, op(nt, "ABSOLUTE", op(nt, "SUBTRACT", fr, 0.5)), 0.0, 1.0, 0.43, 0.46)  # ~0.6 mm rule: >= 1 px at 1280  # 1 near fract 0/1
    below_head = op(nt, "LESS_THAN", v, HEAD)
    above_foot = op(nt, "GREATER_THAN", v, 0.04)
    rule = op(nt, "MULTIPLY", op(nt, "MULTIPLY", rule, below_head), above_foot)
    head = op(nt, "MAXIMUM", line(v, HEAD, 0.0016), line(v, HEAD + 0.012, 0.0011))
    blue = op(nt, "MAXIMUM", rule, head)
    cols = [0.10, 0.112, 0.22, 0.232, 0.70, 0.712, 0.84, 0.852] if not left else [0.12, 0.132, 0.58, 0.592, 0.74, 0.752, 0.88]
    red = None
    for c in cols:
        l_ = line(u, c, 0.0032)   # 0.0012 (0.24 mm) fell under a pixel at 1280 and vanished
        red = l_ if red is None else op(nt, "MAXIMUM", red, l_)
    red = op(nt, "MULTIPLY", red, op(nt, "LESS_THAN", v, HEAD + 0.03))
    red = op(nt, "MULTIPLY", red, above_foot)
    # paper: warm cream, fibre noise, edges toned by handling
    fib = noise(nt, 900.0, 10.0, coord="UV")
    blot = noise(nt, 6.0, 4.0, coord="UV")
    base = mixc(nt, fib.outputs["Fac"], srgb("#cfc3a2"), srgb("#e2d7bb"))   # final 1 read printer-white; ledger stock is cream
    base = mixc(nt, maprange(nt, blot.outputs["Fac"], 0.0, 0.35, 0.45, 0.8), base, srgb("#c9b48b"))
    edge = op(nt, "MINIMUM", op(nt, "MINIMUM", u, op(nt, "SUBTRACT", 1.0, u)), op(nt, "MINIMUM", v, op(nt, "SUBTRACT", 1.0, v)))
    base = mixc(nt, maprange(nt, edge, 0.5, 0.0, 0.0, 0.05), base, srgb("#b59d70"))
    col = mixc(nt, op(nt, "MULTIPLY", blue, 0.85), base, srgb("#6f8fbf"))
    col = mixc(nt, op(nt, "MULTIPLY", red, 0.9), col, srgb("#b23a32"))
    # pencil: per row (white noise on the row index) a stroke of random length in the particulars column, as a
    # wobbling line sitting on the rule: looks written, carries nothing
    row = op(nt, "FLOOR", op(nt, "MULTIPLY", v, ROWS))
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise")
    wn.noise_dimensions = "1D"
    nt.links.new(row, wn.inputs["W"])
    use = op(nt, "GREATER_THAN", wn.outputs["Value"], 0.45)
    c0 = 0.25 if not left else 0.145
    ln = op(nt, "ADD", c0 + 0.06, op(nt, "MULTIPLY", wn.outputs["Value"], 0.3))
    inx = op(nt, "MULTIPLY", op(nt, "GREATER_THAN", u, c0 + 0.01), op(nt, "LESS_THAN", u, ln))
    wob = noise(nt, 1.0, 2.0, coord="UV", mapscale=(260.0, 30.0, 1.0))
    yline = op(nt, "ADD", 0.32, op(nt, "MULTIPLY", op(nt, "SUBTRACT", wob.outputs["Fac"], 0.5), 0.5))
    stroke = maprange(nt, op(nt, "ABSOLUTE", op(nt, "SUBTRACT", fr, yline)), 1.0, 0.0, 0.03, 0.065)
    rows_ok = op(nt, "MULTIPLY", op(nt, "LESS_THAN", v, HEAD - 0.03), op(nt, "GREATER_THAN", v, 0.42))
    pencil = op(nt, "MULTIPLY", op(nt, "MULTIPLY", op(nt, "MULTIPLY", stroke, inx), use), rows_ok)
    col = mixc(nt, op(nt, "MULTIPLY", pencil, 0.7), col, srgb("#2c2e36"))
    nt.links.new(col, p.inputs["Base Color"])
    setin(p, "Roughness", 0.82)
    setin(p, "Subsurface Weight", 0.08)
    setin(p, "Subsurface Radius", (0.003, 0.003, 0.002))
    gb = noise(nt, 2200.0, 12.0, coord="UV")
    bump(nt, gb.outputs["Fac"], 0.06, p)
    return m


def page_mesh(name, side, W, Hh, stack, mat, nx=48, ny=28):
    """A page that rises out of the gutter on a soft curve, flattens, and lifts at the fore-edge (page curl)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    grid = []
    for j in range(ny + 1):
        v = j / ny
        row = []
        for i in range(nx + 1):
            u = i / nx
            x = side * u * W
            z = stack * (1 - (1 - min(u * 3.2, 1)) ** 2.2) + 0.0035 * math.sin(math.pi * u)
            z += 0.0065 * max(0.0, (u - 0.86) / 0.14) ** 2 * (0.6 + 0.4 * v)   # fore-edge curl, more at the head
            z -= 0.001 * math.sin(math.pi * v) * u
            row.append(bm.verts.new((x, (v - 0.5) * Hh, z)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            q = (grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]) if side > 0 else \
                (grid[j][i + 1], grid[j][i], grid[j + 1][i], grid[j + 1][i + 1])
            f = bm.faces.new(q)
            for lp in f.loops:
                co = lp.vert.co
                lp[uvl].uv = (abs(co.x) / W, co.y / Hh + 0.5)
    o = mesh_obj(name, bm, mat, smooth=True)
    sol = o.modifiers.new("sol", "SOLIDIFY")
    sol.thickness = 0.0004
    return o


def page_block(name, side, W, Hh, stack, mat, nx=48):
    # the stacked leaves seen at the fore-edge and the foot: a solid following the page curve down to the board
    bm = bmesh.new()
    def zf(u):
        return stack * (1 - (1 - min(u * 3.2, 1)) ** 2.2) + 0.0035 * math.sin(math.pi * u)
    top, bot = [], []
    for y in (-Hh / 2, Hh / 2):
        t_, b_ = [], []
        for i in range(nx + 1):
            u = i / nx
            x = side * u * W * 0.995
            t_.append(bm.verts.new((x, y * 0.996, zf(u) - 0.0008)))
            b_.append(bm.verts.new((x, y * 0.996, 0.0)))
        top.append(t_)
        bot.append(b_)
    for k in range(2):
        for i in range(nx):
            bm.faces.new((bot[k][i], bot[k][i + 1], top[k][i + 1], top[k][i]))
    bm.faces.new((bot[0][nx], bot[1][nx], top[1][nx], top[0][nx]))
    for i in range(nx):
        bm.faces.new((top[0][i], top[0][i + 1], top[1][i + 1], top[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, mat, smooth=False)


def leaves_material():
    # fine horizontal lines = the edges of many leaves
    m, nt, p = mat_new("leaves")
    co = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(co.outputs["Object"], sep.inputs["Vector"])
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.bands_direction = "Z"
    wv.inputs["Scale"].default_value = 160.0
    wv.inputs["Distortion"].default_value = 1.5
    nt.links.new(co.outputs["Object"], wv.inputs["Vector"])
    col = mix_rgb(nt, wv.outputs["Fac"], srgb("#a89a7c"), srgb("#e3dac2"))
    nt.links.new(col, p.inputs["Base Color"])
    setin(p, "Roughness", 0.9)
    bump(nt, wv.outputs["Fac"], 0.15, p)
    return m


def st_ledger():
    counter()
    wall(0.55)
    root = bpy.data.objects.new("book", None)
    link_obj(root)
    W, Hh, stack = 0.2, 0.29, 0.016
    cover_m, _ = pbr("cover_cloth", srgb("#1c2b22"), 0.7, var=0.35, scale=240, bump_s=0.25, dust=0.3)
    corner_m, _ = pbr("cover_corner", srgb("#3a1d12"), 0.45, var=0.3, scale=80, scratch=0.2)
    parts = []
    for side in (-1, 1):
        parts.append(rbox(f"board{side}", (W + 0.012, Hh + 0.014, 0.004), (side * (W / 2 + 0.004), 0, 0.002), cover_m, 0.0015))
        for yy in (-1, 1):   # leather corners
            parts.append(rbox(f"corner{side}{yy}", (0.03, 0.03, 0.0045), (side * (W + 0.002), yy * (Hh / 2 - 0.006), 0.0023),
                              corner_m, 0.001, (0, 0, math.radians(45))))
        pg = page_mesh(f"page{side}", side, W, Hh, stack, ledger_paper(f"ledger_paper{side}", side < 0))
        pg.location = (0, 0, 0.004)
        parts.append(pg)
        blk = page_block(f"block{side}", side, W, Hh, stack, leaves_material())
        blk.location = (0, 0, 0.004)
        parts.append(blk)
    parts.append(rbox("spine", (0.02, Hh + 0.014, 0.006), (0, 0, 0.0), cover_m, 0.002))
    ribbon_m, _ = pbr("ribbon", srgb("#6b1416"), 0.4, var=0.2, scale=300, bump_s=0.2)
    parts.append(curve_tube("ribbon", [(0.004, Hh / 2 - 0.01, 0.006), (0.01, 0.0, 0.006 + 0.003), (0.03, -Hh / 2 - 0.0, 0.0065),
                                       (0.035, -Hh / 2 - 0.05, 0.002)], 0.0016, ribbon_m))
    parts[-1].scale = (1, 1, 0.3)
    # fountain pen across the right page
    pen_b, _ = pbr("pen_body", srgb("#0b0c10"), 0.12, coat=1.0, var=0.2, scale=60, scratch=0.15)
    gold, _ = pbr("gold", srgb("#c79a45"), 0.2, metallic=1.0)
    pr = (0, math.radians(90), math.radians(-32))
    parts.append(cyl("pen", 0.0058, 0.12, (0.11, -0.05, stack + 0.012), pen_b, pr, 32, bevel=0.002))
    parts.append(cyl("pen_band", 0.006, 0.006, (0.11 + 0.03 * math.cos(math.radians(-32)), -0.05 + 0.03 * math.sin(math.radians(-32)), stack + 0.012),
                     gold, pr, 32, bevel=0.0008))
    parts.append(rbox("pen_clip", (0.045, 0.0025, 0.0015), (0.09, -0.044, stack + 0.018), gold, 0.0007, (0, 0, math.radians(-32))))
    for o in parts:
        o.parent = root
    root.rotation_euler = (0, 0, math.radians(6))
    root.location = (0, 0, 0)
    # banker's lamp behind right: brass base and stem, green cased-glass shade, warm bulb
    brass, _ = pbr("lamp_brass", srgb("#a8823f"), 0.22, metallic=1.0, var=0.12, scale=40, dust=0.15, scratch=0.1)  # final 1: var .3 + dust .5 read as granite
    shade_m, shade_p = glow("shade_glass", srgb("#06301a"), (0.2, 0.7, 0.35), 0.04, trans=0.0)   # v2 read as a flat mint card: darker, glossier cased glass
    setin(shade_p, "Coat Weight", 1.0)
    inner_m, inner_p = glow("shade_inner", (0.9, 0.85, 0.7, 1), WARM, 0.5)
    bulb_m, bulb_p = glow("bulb", (0.9, 0.9, 0.85, 1), WARM, 0.1)
    lx, ly, LZ = 0.24, 0.15, 0.25   # final 1: at (0.17, 0.21, 0.29) the shade sat cut by the top edge as a white card
    lathe("lamp_base", [(0.001, 0.0), (0.075, 0.0), (0.078, 0.008), (0.07, 0.016), (0.03, 0.03), (0.012, 0.036), (0.001, 0.037)],
          brass, (lx, ly, 0.0), 64)
    cyl("lamp_stem", 0.006, LZ - 0.03, (lx, ly, (LZ - 0.03) / 2 + 0.02), brass, (0, 0, 0), 24, bevel=0.0015)
    cyl("lamp_arm", 0.005, 0.06, (lx, ly - 0.03, LZ), brass, (math.radians(90), 0, 0), 24, bevel=0.0015)
    # half-cylinder shade along x, opening down toward the page
    bm = bmesh.new()
    segs, L_, R_ = 32, 0.24, 0.055
    ringsA, ringsB = [], []
    for i in range(segs + 1):
        a = math.pi * i / segs
        for (arr, x) in ((ringsA, -L_ / 2), (ringsB, L_ / 2)):
            arr.append(bm.verts.new((x, R_ * math.cos(a), R_ * math.sin(a) * 0.9)))
    for i in range(segs):
        bm.faces.new((ringsA[i], ringsB[i], ringsB[i + 1], ringsA[i + 1]))
    for arr in (ringsA, ringsB):
        bm.faces.new(arr if arr is ringsB else arr[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)   # final 1: inward normals put the white inner skin outside
    sh = mesh_obj("shade", bm, shade_m, smooth=True)
    sh.modifiers.new("sol", "SOLIDIFY").thickness = 0.003
    sh.data.materials.append(inner_m)
    sh.modifiers["sol"].material_offset = 1
    sh.location = (lx, ly - 0.07, LZ)
    sh.rotation_euler = (math.radians(-12), 0, math.radians(8))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016, location=(lx, ly - 0.07, LZ - 0.01), segments=24, ring_count=12)
    bpy.context.active_object.data.materials.append(bulb_m)
    lamp = area("lamp_light", (lx, ly - 0.07, LZ - 0.02), (0.02, -0.02, 0.0), 0.2, WARM, 0.0, size_y=0.05)
    lamp_pt = point("lamp_pt", (lx, ly - 0.07, LZ - 0.012), WARM, 0.015)

    def anim(t, e):
        k = smooth(t, 0.25, 0.7)
        bulb_p.inputs["Emission Strength"].default_value = 10.0 * k
        inner_p.inputs["Emission Strength"].default_value = 3.0 * k
        shade_p.inputs["Emission Strength"].default_value = 0.06 * k
        lamp.energy = 2.6 * k   # smoke 1: 14 W burned the page white and the counter orange
        lamp_pt.energy = 0.25 * k
    return dict(
        subject=Vector((0.0, -0.01, 0.02)), anim=anim,
        S=dict(loc=(-0.06, 0.2, 0.075), h=0.08, yaw=math.radians(-6)),
        cams={"1280": dict(target=(0.06, 0.03, 0.04), az=12, el=52, dist=1.08, lens=36, fstop=8, screen=(0.66, 0.5)),
              "390": dict(target=(0.08, 0.05, 0.08), az=10, el=58, dist=0.98, lens=28, fstop=8, screen=(0.5, 0.33))},   # v2 390: book and lamp were cut by the edges
        street=dict(from_dir=(-0.5, -0.6, 0.9), dist=1.6, energy=3.0))   # final 1: 9 W lit the white page at frame 0


# ---------- station 5: the breaker panel (Productivity Powerhouse) ----------
def st_breaker():
    wall(0.06, kind="plaster")
    grey = painted("box_grey", srgb("#7b8088"), rough=0.42, grime=0.35, bump_s=0.08, chips=srgb("#3d3a36"))
    dead = painted("deadfront", srgb("#9aa0a8"), rough=0.38, grime=0.25, bump_s=0.05)
    blk, _ = pbr("breaker_black", srgb("#121214"), 0.3, coat=0.4, var=0.2, scale=80, scratch=0.25)
    red_m, _ = pbr("lever_red", srgb("#a3150f"), 0.28, coat=0.7, var=0.25, scale=50, scratch=0.3)
    steel, _ = pbr("steel", (0.62, 0.63, 0.65, 1), 0.3, metallic=1.0, aniso=0.5)
    W, H, D = 0.36, 0.5, 0.1
    yb, yf = 0.06, 0.06 - D
    rbox("bx_back", (W, 0.006, H), (0, yb - 0.003, 0), grey, 0.002)
    for nm, sz, loc in (("t", (W, D, 0.012), (0, (yb + yf) / 2, H / 2 - 0.006)), ("b", (W, D, 0.012), (0, (yb + yf) / 2, -H / 2 + 0.006)),
                        ("l", (0.012, D, H), (-W / 2 + 0.006, (yb + yf) / 2, 0)), ("r", (0.012, D, H), (W / 2 - 0.006, (yb + yf) / 2, 0))):
        rbox(f"bx_{nm}", sz, loc, grey, 0.003)
    rbox("deadfront", (W - 0.03, 0.004, H - 0.03), (0, yf + 0.022, 0), dead, 0.0015)
    # label: abstract grey bars on white, per label (no words, no figures)
    lab_m, lnt, lp = mat_new("label")
    co = lnt.nodes.new("ShaderNodeTexCoord")
    sep = lnt.nodes.new("ShaderNodeSeparateXYZ")
    lnt.links.new(co.outputs["Generated"], sep.inputs["Vector"])
    bars = op(lnt, "LESS_THAN", op(lnt, "FRACT", op(lnt, "MULTIPLY", sep.outputs["Z"], 2.0)), 0.45)
    rnd = lnt.nodes.new("ShaderNodeTexWhiteNoise")
    rnd.noise_dimensions = "1D"
    lnt.links.new(op(lnt, "FLOOR", op(lnt, "MULTIPLY", sep.outputs["Z"], 2.0)), rnd.inputs["W"])
    obj_rand = lnt.nodes.new("ShaderNodeObjectInfo")
    lenx = op(lnt, "ADD", 0.25, op(lnt, "MULTIPLY", op(lnt, "FRACT", op(lnt, "ADD", rnd.outputs["Value"], obj_rand.outputs["Random"])), 0.6))
    inx = op(lnt, "MULTIPLY", op(lnt, "GREATER_THAN", sep.outputs["X"], 0.1), op(lnt, "LESS_THAN", sep.outputs["X"], lenx))
    inz = op(lnt, "MULTIPLY", op(lnt, "GREATER_THAN", sep.outputs["Z"], 0.15), op(lnt, "LESS_THAN", sep.outputs["Z"], 0.85))
    ink = op(lnt, "MULTIPLY", op(lnt, "MULTIPLY", bars, inx), inz)
    lnt.links.new(mixc(lnt, op(lnt, "MULTIPLY", ink, 0.75), srgb("#e8e4d8"), srgb("#3a3d44")), lp.inputs["Base Color"])
    setin(lp, "Roughness", 0.7)
    # two rows of six toggle breakers with a label strip under each
    for r, z in enumerate((0.09, -0.07)):
        for c in range(6):
            x = -0.115 + c * 0.046
            rbox(f"brk{r}{c}", (0.036, 0.018, 0.07), (x, yf + 0.012, z), blk, 0.002)
            rbox(f"brk_slot{r}{c}", (0.014, 0.004, 0.03), (x, yf + 0.0025, z), pbr("slot", (0.01, 0.01, 0.01, 1), 0.8)[0], 0.0008)
            up = (r + c) % 4 != 3   # one tripped breaker: a panel in use, not a catalogue render
            rbox(f"brk_tog{r}{c}", (0.010, 0.008, 0.02), (x, yf - 0.002, z + (0.007 if up else -0.007)), blk, 0.0015,
                 (math.radians(-30 if up else 30), 0, 0))
            rbox(f"label{r}{c}", (0.036, 0.0012, 0.016), (x, yf + 0.0195, z - 0.052), lab_m, 0.0004)
    # yellow warning triangle on the dead front, top left; strong yellow pigment so it reads YELLOW under warm lamps
    tri_m, tri_nt, tri_p = mat_new("warn_yellow")
    setin(tri_p, "Base Color", srgb("#ffc400"))
    setin(tri_p, "Roughness", 0.3)
    setin(tri_p, "Coat Weight", 0.6)
    setin(tri_p, "Emission Color", srgb("#ffb800"))
    setin(tri_p, "Emission Strength", 0.0)
    blackm, _ = pbr("warn_black", srgb("#0b0b0b"), 0.35)

    def tri(name, size, loc, mat, th):
        bm = bmesh.new()
        vs = [bm.verts.new((size * math.cos(math.radians(90 + k * 120)), 0, size * math.sin(math.radians(90 + k * 120)))) for k in range(3)]
        f = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0, -th, 0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = mesh_obj(name, bm, mat, bevel=0.0008)
        o.location = loc
        return o
    tz = 0.19
    tri("warn_border", 0.034, (-0.09, yf + 0.0195, tz), blackm, 0.0008)
    tri("warn_fill", 0.026, (-0.09, yf + 0.0187, tz - 0.001), tri_m, 0.0008)
    rbox("warn_bang", (0.003, 0.0008, 0.012), (-0.09, yf + 0.0177, tz + 0.001), blackm, 0.0)
    rbox("warn_dot", (0.003, 0.0008, 0.003), (-0.09, yf + 0.0177, tz - 0.011), blackm, 0.0)
    # pilot lamps top right: green, amber, green in chrome bezels; they come on with the panel
    pilots = []
    for i, colr in enumerate(((0.2, 1.0, 0.35), (1.0, 0.6, 0.1), (0.2, 1.0, 0.35))):
        x = 0.03 + i * 0.038
        m, p = glow(f"pilot{i}", tuple(c * 0.25 for c in colr) + (1,), colr, 0.12, trans=0.4)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0085, location=(x, yf + 0.016, tz), segments=24, ring_count=12)
        o = bpy.context.active_object
        o.scale = (1, 0.6, 1)
        o.data.materials.append(m)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_torus_add(major_radius=0.0095, minor_radius=0.0018, location=(x, yf + 0.019, tz), rotation=(math.radians(90), 0, 0))
        bpy.context.active_object.data.materials.append(steel)
        bpy.ops.object.shade_smooth()
        lt = point(f"pilot_l{i}", (x, yf - 0.006, tz), colr, 0.004)
        pilots.append((p, lt))
    # the door: hinged on the left, ajar ~38 degrees, circuit card on its inside
    door = bpy.data.objects.new("door_pivot", None)
    link_obj(door)
    # final v1: hinged left and seen from the right, the door covered the breakers. Now hinged RIGHT, swung 105 deg
    # out past square, and the camera stands on the left: the open box faces us, the door's inside and its
    # circuit card sit to the right of it, nothing lands in the left copy zone.
    door.location = (W / 2, yf, 0)
    dpanel = rbox("door", (W, 0.01, H), (-W / 2, -0.005, 0), grey, 0.003)
    card = rbox("door_card", (0.16, 0.0012, 0.22), (-W / 2, 0.0006, 0.04), lab_m, 0.0005)
    for o in (dpanel, card):
        o.parent = door
    door.rotation_euler = (0, 0, math.radians(105))
    # the red main lever on the right flank: a handle on a pivot boss that swings from down (off) to up (on)
    boss = cyl("lever_boss", 0.018, 0.02, (-W / 2 - 0.01, yf + 0.05, 0.0), steel, (0, math.radians(90), 0), 32, bevel=0.003)
    piv = bpy.data.objects.new("lever_pivot", None)
    link_obj(piv)
    piv.location = (-W / 2 - 0.024, yf + 0.05, 0.0)
    arm = rbox("lever_arm", (0.012, 0.016, 0.13), (0.0, 0.0, 0.06), red_m, 0.004)
    grip = cyl("lever_grip", 0.012, 0.05, (-0.006, -0.0, 0.13), red_m, (0, math.radians(90), 0), 32, bevel=0.004)
    for o in (arm, grip):
        o.parent = piv
    # conduit out of the top
    cyl("conduit", 0.014, 0.4, (0.08, (yb + yf) / 2 + 0.01, H / 2 + 0.2), steel, (0, 0, 0), 32, bevel=0.002)
    inner = area("panel_glow", (0.05, yf - 0.06, tz + 0.02), (0.0, 0.05, 0.0), 0.12, (1.0, 0.85, 0.6), 0.0)

    def anim(t, e):
        piv.rotation_euler = (math.radians(150 - 150 * smooth(t, 0.05, 0.4)), 0, 0)   # down -> up: the panel goes live
        for i, (p, lt) in enumerate(pilots):
            s = smooth(t, 0.35 + i * 0.1, 0.45 + i * 0.1)
            p.inputs["Emission Strength"].default_value = 3.5 * s   # v2: 14 bloomed the green and amber lenses to white
            lt.energy = 0.12 * s
        inner.energy = 0.5 * smooth(t, 0.4, 0.9)
        tri_p.inputs["Emission Strength"].default_value = 0.0
    return dict(
        subject=Vector((0.0, yf, 0.02)), anim=anim,
        S=dict(loc=(0.02, -0.2, 0.33), h=0.09, yaw=math.radians(18)),
        cams={"1280": dict(target=(0.08, -0.06, 0.04), az=-28, el=8, dist=1.42, lens=32, fstop=9, screen=(0.63, 0.5)),   # v2: the open door reached the right edge
              "390": dict(target=(0.09, -0.06, 0.07), az=-26, el=10, dist=1.42, lens=26, fstop=9, screen=(0.5, 0.31))},   # v2 390: door cut by the right edge
        street=dict(from_dir=(0.5, -1.0, 0.6), dist=1.8))


# ---------- station 6: the second chair (Growth Mentorship) ----------
def mug(name, loc, glaze, yaw):
    r, h = 0.041, 0.095
    prof = [(0.002, 0.0), (r - 0.006, 0.0), (r, 0.006), (r + 0.001, h * 0.5), (r, h - 0.002), (r - 0.002, h),
            (r - 0.005, h - 0.002), (r - 0.0055, h * 0.5), (r - 0.009, 0.012), (0.002, 0.01)]
    m = lathe(name, prof, glaze, loc, 64)
    m.rotation_euler = (0, 0, yaw)
    c = math.cos(yaw); s = math.sin(yaw)
    hx = Vector(loc) + Vector((c * (r + 0.004), s * (r + 0.004), 0))
    pts = [hx + Vector((0, 0, h * 0.78)), hx + Vector((c * 0.028, s * 0.028, h * 0.72)), hx + Vector((c * 0.032, s * 0.032, h * 0.42)),
           hx + Vector((c * 0.004, s * 0.004, h * 0.28))]
    hd = curve_tube(f"{name}_handle", pts, 0.006, glaze)
    hd.data.bevel_resolution = 6
    coffee, _ = pbr("coffee", srgb("#1a0d06"), 0.05, coat=1.0, var=0.1)
    cyl(f"{name}_coffee", r - 0.0062, 0.002, Vector(loc) + Vector((0, 0, h - 0.016)), coffee, (0, 0, 0), 48)
    return m


def st_chair():
    floor_m = wood("floor", srgb("#1a110a"), srgb("#36220f"), planks=True)
    box("floor", (3.0, 3.0, 0.02), (0, 0, -0.01), floor_m, 0.0)
    wall(0.75, h=2.2, z0=0.0)
    oak = wood("chair_oak", srgb("#3a2312"), srgb("#6e4826"), rough=0.36)
    # v1: the furniture grain bands along z turned every post and spindle into a threaded rod. Turned chair parts
    # run their grain along the length: bands along x (vertical lines on posts, along-the-board on seat and top).
    wv = next(n for n in oak.node_tree.nodes if n.type == "TEX_WAVE")
    wv.bands_direction = "X"
    mpn = next(n for n in oak.node_tree.nodes if n.type == "MAPPING")
    mpn.inputs["Scale"].default_value = (7.0, 1.0, 1.0)   # v2 at 26: a corduroy pinstripe, not grain
    wv.inputs["Distortion"].default_value = 5.0
    # small round table, pedestal and foot
    tz = 0.6
    cyl("table_top", 0.24, 0.03, (0, 0, tz - 0.015), oak, (0, 0, 0), 96, bevel=0.008)
    lathe("table_column", [(0.03, 0.04), (0.04, 0.06), (0.028, 0.1), (0.026, 0.5), (0.04, 0.56), (0.05, tz - 0.03), (0.001, tz - 0.03)],
          oak, (0, 0, 0), 48)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.3
        curve_tube(f"table_foot{k}", [(0.02 * math.cos(a), 0.02 * math.sin(a), 0.08), (0.16 * math.cos(a), 0.16 * math.sin(a), 0.03),
                                      (0.22 * math.cos(a), 0.22 * math.sin(a), 0.012)], 0.014, oak)
    glaze_a, _ = pbr("glaze_cream", srgb("#e7e0d0"), 0.12, coat=1.0, var=0.08, scale=40, sss=0.1)
    glaze_b, _ = pbr("glaze_blue", srgb("#1c3d6e"), 0.1, coat=1.0, var=0.2, scale=30)
    mug("mug_a", (-0.07, -0.06, tz), glaze_a, math.radians(-30))
    mug("mug_b", (0.08, 0.02, tz), glaze_b, math.radians(200))
    # table lamp: ceramic base and a linen drum shade that glows when lit
    base_m, _ = pbr("lamp_ceramic", srgb("#20262e"), 0.18, coat=1.0, var=0.2, scale=20)
    lathe("lamp_body", [(0.001, 0.0), (0.05, 0.0), (0.06, 0.04), (0.055, 0.12), (0.02, 0.17), (0.012, 0.2), (0.001, 0.2)],
          base_m, (-0.12, 0.13, tz), 64)
    cyl("lamp_rod", 0.004, 0.08, (-0.12, 0.13, tz + 0.23), pbr("lamp_rod", srgb("#b08d4a"), 0.2, metallic=1.0)[0], (0, 0, 0), 16)
    shade_m, shade_p = glow("linen", srgb("#d8cfbd"), WARM, 0.8, trans=0.0)
    setin(shade_p, "Subsurface Weight", 0.5)
    lin = lathe("lamp_shade", [(0.11, 0.0), (0.09, 0.15)], shade_m, (-0.12, 0.13, tz + 0.2), 64, sub=0)
    lin.modifiers.new("sol", "SOLIDIFY").thickness = 0.002
    bulb_m, bulb_p = glow("bulb6", (0.9, 0.9, 0.85, 1), WARM, 0.1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(-0.12, 0.13, tz + 0.26), segments=24, ring_count=12)
    bpy.context.active_object.data.materials.append(bulb_m)
    lamp_pt = point("lamp6", (-0.12, 0.13, tz + 0.26), WARM, 0.03)
    # the chair: bentwood cafe chair turned toward us, behind the table, a seat cushion on it
    cx, cy, yaw = 0.05, 0.42, math.radians(195)
    c, s = math.cos(yaw), math.sin(yaw)

    def at(dx, dy, z):
        return (cx + dx * c - dy * s, cy + dx * s + dy * c, z)
    rbox("seat", (0.44, 0.42, 0.04), at(0, 0, 0.45), oak, 0.014, (0, 0, yaw), 4)
    for dx in (-0.18, 0.18):
        for dy in (-0.17, 0.17):
            sx, sy = (0.07 if dx > 0 else -0.07), (0.07 if dy > 0 else -0.07)
            cyl("leg", 0.018, 0.45, at(dx, dy, 0.215), oak, (-sy, sx, yaw), 24, bevel=0.004)
        cyl("post", 0.017, 0.52, at(dx, 0.19, 0.72), oak, (math.radians(-8), 0, yaw), 24, bevel=0.004)
    arc = [at(0.2 * ((k / 8 - 0.5) * 2), 0.21 + 0.05 * (1 - ((k / 8 - 0.5) * 2) ** 2), 0.96) for k in range(9)]
    tr = curve_tube("toprail", arc, 0.024, oak)
    tr.data.bevel_resolution = 6
    arc2 = [at(0.2 * ((k / 8 - 0.5) * 2), 0.205 + 0.05 * (1 - ((k / 8 - 0.5) * 2) ** 2), 0.8) for k in range(9)]
    curve_tube("midrail", arc2, 0.012, oak)
    for dx in (-0.07, 0.0, 0.07):
        cyl("spindle", 0.0085, 0.34, at(dx, 0.2 + 0.04 * (1 - (dx / 0.2) ** 2), 0.635), oak, (math.radians(-8), 0, yaw), 16, bevel=0.002)
    curve_tube("ring", [at(0.17 * math.cos(a), 0.16 * math.sin(a), 0.17) for a in [i * math.pi / 6 for i in range(13)]], 0.009, oak)
    cush_m, _ = pbr("cushion", srgb("#2f4a73"), 0.75, var=0.25, scale=400, bump_s=0.35)
    setin(bpy.data.materials["cushion"].node_tree.nodes["Principled BSDF"], "Sheen Weight", 0.6)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= 0.4; v.co.y *= 0.38; v.co.z *= 0.05
    cu = mesh_obj("cushion", bm, cush_m, smooth=True, subsurf=3)
    cu.location = at(0, -0.005, 0.495)
    cu.rotation_euler = (0, 0, yaw)
    cu.scale = (1, 1, 1)
    # a piping welt round the cushion
    pip = [at(0.2 * math.cos(a) * (1 + 0.0 * a), 0.19 * math.sin(a), 0.495) for a in [i * math.pi / 12 for i in range(25)]]
    curve_tube("piping", pip, 0.005, cush_m)

    def anim(t, e):
        k = smooth(t, 0.2, 0.65)
        bulb_p.inputs["Emission Strength"].default_value = 10.0 * k
        shade_p.inputs["Emission Strength"].default_value = 0.5 * k   # 2.2 = a white drum
        lamp_pt.energy = 2.5 * k
    return dict(
        subject=Vector((0.0, 0.12, tz + 0.05)), anim=anim,
        S=dict(loc=(0.01, -0.16, tz + 0.24), h=0.08, yaw=math.radians(-20)),
        cams={"1280": dict(target=(0.02, 0.12, tz + 0.06), az=24, el=24, dist=1.25, lens=34, fstop=8, screen=(0.66, 0.48)),
              "390": dict(target=(0.0, 0.14, tz + 0.1), az=22, el=26, dist=1.5, lens=30, fstop=8, screen=(0.5, 0.33))},
        street=dict(from_dir=(-0.6, -1.0, 0.5), dist=2.2, size=1.4))


STATIONS = {1: ("smart-automation", st_phone), 2: ("authority-builder", st_sign), 3: ("business-engine", st_switch),
            4: ("financial-clarity", st_ledger), 5: ("productivity-powerhouse", st_breaker), 6: ("growth-mentorship", st_chair)}


# ---------- timeline, camera, render ----------
def smooth(t, a, b):
    x = min(max((t - a) / max(b - a, 1e-6), 0.0), 1.0)
    return x * x * (3 - 2 * x)


def place_cam(sc, cfg, width_key, t):
    res = (1280, 800) if width_key == "1280" else (585, 1266)
    cd = bpy.data.cameras.get("cam") or bpy.data.cameras.new("cam")
    co = bpy.data.objects.get("cam") or link_obj(bpy.data.objects.new("cam", cd))
    tgt = Vector(cfg["target"])
    az, el = math.radians(cfg["az"]), math.radians(cfg["el"])
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    dist = cfg["dist"] * (1 - PUSH * smooth(t, 0.0, 1.0))
    co.location = tgt + d * dist
    co.rotation_euler = (tgt - co.location).to_track_quat("-Z", "Y").to_euler()
    cd.lens = cfg["lens"]
    cd.sensor_width = cd.sensor_height = 36
    W, H = res
    sx, sy = cfg["screen"]   # where the target lands, x from left, y from top
    if W >= H:
        cd.sensor_fit = "HORIZONTAL"
        cd.shift_x, cd.shift_y = 0.5 - sx, ((1 - sy) - 0.5) * -1 * H / W
    else:
        cd.sensor_fit = "VERTICAL"
        cd.shift_x, cd.shift_y = (0.5 - sx) * W / H, -((1 - sy) - 0.5)
    cd.dof.use_dof = True
    cd.dof.focus_distance = dist
    cd.dof.aperture_fstop = cfg.get("fstop", 8)
    cd.clip_start, cd.clip_end = 0.01, 50
    sc.camera = co
    r = sc.render
    r.resolution_x, r.resolution_y = res
    return co


def screen_xy(sc, cam, p):
    from bpy_extras.object_utils import world_to_camera_view
    v = world_to_camera_view(sc, cam, Vector(p))
    return [round(v.x, 4), round(1 - v.y, 4)]   # x from left, y from top (CSS convention for w11)


def setup(sc, pct, samples):
    r = sc.render
    r.engine = "CYCLES"
    r.resolution_percentage = pct
    r.use_persistent_data = True   # 16 frames of one set: keep the BVH between frames, only lights/values change
    r.film_transparent = False
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.color_depth = "8"
    c = sc.cycles
    setp(c, "device", "GPU")
    c.samples = samples
    setp(c, "use_adaptive_sampling", True)
    setp(c, "adaptive_threshold", 0.02)
    c.use_denoising = True
    setp(c, "denoiser", "OPENIMAGEDENOISE")
    setp(c, "denoising_input_passes", "RGB_ALBEDO_NORMAL")   # albedo+normal guide keeps the ruled lines and key edges sharp
    setp(c, "seed", 11)
    setp(c, "max_bounces", 6)
    setp(c, "diffuse_bounces", 3)
    setp(c, "glossy_bounces", 3)
    setp(c, "transmission_bounces", 6)
    setp(c, "caustics_reflective", False)
    setp(c, "caustics_refractive", False)
    setp(c, "blur_glossy", 0.6)
    setp(c, "sample_clamp_indirect", 6.0)
    setp(sc.view_settings, "view_transform", "AgX")
    setp(sc.view_settings, "look", "AgX - Medium High Contrast")
    setp(sc.view_settings, "exposure", float(os.environ.get("ST_EXPOSURE", "0.4")))
    # A lens bloom on the lit sources only (threshold 1.0 in scene linear): lamps, stars and the S core get the
    # soft halo a camera gives a bulb at night. Final 1 (st2) without it: every source was a hard-edged cut-out,
    # the "render, not photograph" tell. Wrapped so an API change skips the bloom instead of losing a lock slot.
    try:
        ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Bloom"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 1.0
        gl.inputs["Strength"].default_value = 0.35
        gl.inputs["Size"].default_value = 0.55
        out = ng.nodes.new("NodeGroupOutput")
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
        ng.links.new(gl.outputs["Image"], out.inputs[0])
        sc.compositing_node_group = ng
        setp(r, "use_compositing", True)
        print("BLOOM on")
    except Exception as ex:
        print("BLOOM SKIP", ex)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--station", type=int, required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--pct", type=int, default=100)
    ap.add_argument("--samples", type=int, default=56)
    ap.add_argument("--frames", default="")
    ap.add_argument("--widths", default="1280,390")
    a = ap.parse_args(argv)
    os.makedirs(a.out, exist_ok=True)
    n = a.station
    system, builder = STATIONS[n]
    sc = reset()
    gpu_on()
    cfg = builder()
    sd = cfg["S"]
    S = make_S(sd["loc"], sd["h"], sd["yaw"])
    st = cfg.get("street", {})
    street = street_glow(cfg["subject"], st.get("from_dir", (1, -0.9, 0.55)), st.get("dist", 1.6), st.get("size", 0.9))
    setup(sc, a.pct, a.samples)
    frames = [int(x) for x in a.frames.split(",")] if a.frames else list(range(FRAMES))
    meta = dict(station=n, system=system, frames=FRAMES, widths={})
    t0 = time.time()
    for wk in a.widths.split(","):
        ccfg = cfg["cams"][wk]
        cent, s_cent, times = [], [], []
        for f in range(FRAMES):
            t = f / (FRAMES - 1)
            cam = place_cam(sc, ccfg, wk, t)
            bpy.context.view_layer.update()
            cent.append(screen_xy(sc, cam, ccfg["target"]))
            s_cent.append(screen_xy(sc, cam, sd["loc"]))
            if f not in frames:
                continue
            # the S: dim but present at frame 0 (a glass object catching the street), the room's key light at the end
            e = smooth(t, 0.0, 0.85)
            S["core"].inputs["Emission Strength"].default_value = 0.04 + 1.15 * e   # smokes 1-3: 7.75 and 2.45 both clipped to a white coin under AgX; the spill comes from S_light, the core only has to stay BLUE
            S["light"].energy = 0.02 + float(os.environ.get("ST_SLIGHT", "4.5")) * cfg.get("s_scale", 1.0) * e
            S["rim"].energy = 0.3 + 0.9 * e
            street.energy = st.get("energy", float(os.environ.get("ST_STREET", "9.0")))
            cfg["anim"](t, e)
            sc.render.filepath = os.path.join(a.out, f"st{n}-{wk}-{f:02d}.png")
            ts = time.time()
            bpy.ops.render.render(write_still=True)
            times.append(round(time.time() - ts, 1))
            print(f"RENDERED st{n} {wk} f{f:02d} {times[-1]}s", flush=True)
        meta["widths"][wk] = dict(subject_centre=cent, s_centre=s_cent, render_s=times)
    meta["total_s"] = round(time.time() - t0, 1)
    with open(os.path.join(a.out, f"st{n}-meta.json"), "w") as fh:
        json.dump(meta, fh, indent=1)
    print("DONE", json.dumps({k: sum(v["render_s"]) for k, v in meta["widths"].items()}), meta["total_s"])


main()
