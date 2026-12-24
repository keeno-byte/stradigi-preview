# "The standard opens": the opening film, modelled, lit and rendered in Blender (FGL P1, Round 0 key section 2.1).
#   Blender -b --factory-startup --python tools/blender/opening.py -- --mode smoke [--aspect desktop|phone] [--frame 90] [--samples 8] [--out DIR]
#   Blender -b --factory-startup --python tools/blender/opening.py -- --mode lookdev
#   Blender -b --factory-startup --python tools/blender/opening.py -- --mode full --aspect desktop|phone [--quality N]
# The S mark is the shipped GLB, imported untouched. The six-piece ring around it is the only new geometry.
# Every moving value is a pure function of film time, baked as one key per frame: no physics, no random, no seed to drift,
# so the same command renders the same frames. Times below are in desktop frames (1..180); the phone film plays the
# same beats over 90 frames by mapping each phone frame onto that timeline.
import bpy, math, os, sys, json, time, argparse, tempfile
from mathutils import Vector, Quaternion
from bpy_extras.object_utils import world_to_camera_view

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
MARK_GLB = os.path.join(REPO, "assets", "3d", "stradigi-mark.glb")
FRAMES = os.path.join(REPO, "assets", "frames")

ASPECTS = {
    # Desktop: object right, copy left (key O3), so the lens is shifted to push the object right of centre.
    # near/lens_near/orbit: where the camera is at the peak of the fly-through (R2: "fly the camera THROUGH the
    # ring as it splits"); a wider lens up close is what makes the open pieces rush past the frame edges.
    "desktop": dict(res=(1536, 864), frames=180, out="opening", lens=50, fit="HORIZONTAL", shift=(-0.16, 0.0),
                    dist=(12.0, 9.8), look_z=0.1, quality=74, near=4.2, lens_near=26, orbit=-24, fstop=5.0,
                    # R8 (FINAL-JUDGE-R7 section 7): the macro is shot, not upscaled. The film opens with the camera
                    # macro_d from a point on the S's upper bevel (macro_at, pivot space) and dollies back to the
                    # whole mark by MACRO_END; no fly-through, so scroll maps 1:1 to frames and the 58% splice goes.
                    # res_macro: frames 1..MACRO_END render at 2x the 1280 stage so a 1920 screen gets ~1.3 frame px
                    # per CSS px instead of the r7 2.2x upscale; later frames keep 1536 (the ring is small there).
                    r8=True, macro_d=3.3, macro_at=(-0.12, 0.0, 0.40), macro_lens=60, res_macro=(2560, 1440)),
    # Quality: the R2 close-ups carry more detail per frame, so both defaults dropped (82/84 -> 74/64) to keep each
# set no heavier than the baseline set (answer key R9).
# Phone: its own portrait camera (key O4). R2: the ring fills the screen at about 140% of its width and runs
    # off both edges, so the camera sits close and the aperture is wide: the near pieces soften as they lift.
    # The object rides in the upper part of the frame; the copy overlaps the lower part on a navy gradient.
    "phone": dict(res=(540, 960), frames=90, out="opening-mobile", lens=50, fit="HORIZONTAL", shift=(0.0, -0.08),
                  dist=(2.75, 2.55), look_z=-0.05, quality=64, near=2.0, lens_near=36, orbit=16, fstop=2.2),
}
LOOKDEV_BEATS = [(1, "rest"), (90, "six-open"), (160, "ring-close")]

# House palette (DESIGN.md): one blue family #0B2A55..#4E8CE8, dark world #0A0E16, green #3FBE73 for growth only.
def srgb(hexstr, a=1.0):
    c = [int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (a,)

BLUE_900, BLUE_700, BLUE_500, BLUE_LIGHT = srgb("#0B2A55"), srgb("#123E7A"), srgb("#1D5FBF"), srgb("#4E8CE8")
PAPER, GREEN = srgb("#0A0E16"), srgb("#3FBE73")

RING_IN, RING_OUT, RING_DEPTH = 1.08, 1.26, 0.29   # mark half-extents are 0.86 x 0.95, depth 0.293
FLOOR_Z = -1.30                                     # ring rests 4 cm above the floor: a soft contact shadow, no clipping
SEAM_DEG = 0.8                                      # hairline seams so the ring reads as six locked pieces at rest
LIGHT_RING_R, LIGHT_RING_TILT = 1.38, 25.0
FLOOR_FADE = (2.5, 16.0)                            # floor radius where it starts / finishes dissolving into the world


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def seg(F, f0, f1):
    return ease((F - f0) / (f1 - f0))


# ---------- film timeline: every animated value as a function of desktop frame F ----------
def piece_open(F, k):
    # Six: pieces 1..6 unlock one after another (so each catches the key in turn), all open by F95, so the
    # labels have the whole middle of the film (scroll 30-53%) on a still, open ring before the camera moves.
    # Unlimited: they close back together, a touch of reverse stagger, locked by F160.
    return seg(F, 54 + k * 3.0, 80 + k * 3.0) - seg(F, 136 + (5 - k) * 1.2, 154 + (5 - k) * 1.2)


R8 = {"on": False}     # set by build(): desktop only, so the phone film's timeline (and its frames) never change
MACRO_END = 62         # desktop frame where the dolly back lands: (62 - 1) / 179 = 34% of the hero scroll


def state(F):
    s = _state(F)
    if R8["on"]:
        s["fly"] = 0.0
        # 1 at the poster, 0 once the whole mark is in frame. Ease-out-ish: the first move off the bevel is slow.
        s["macro"] = 1.0 - seg(F, 1, MACRO_END)
        # The travelling key: one hard cold strip that rides with the camera and crosses the bevel from upper
        # left to lower right while it dollies back. 0..1 across the dolly; it starts already on the bevel (0.12),
        # so the poster frame has its highlight, and it is gone by 34% so the rest of the film is lit as before.
        s["travel"] = 0.12 + 0.88 * seg(F, 1, MACRO_END)
        s["travel_on"] = 1.0 - seg(F, MACRO_END - 8, MACRO_END + 4)
    else:
        s["macro"], s["travel"], s["travel_on"] = 0.0, 0.0, 0.0
    return s


def _state(F):
    return dict(
        # One: a quarter turn, -45 to +45. Then it settles back to face the camera by the end.
        yaw=-45 + 90 * seg(F, 1, 50) - 33 * seg(F, 50, 92) - 12 * seg(F, 92, 180),
        # One: a single light sweep crossing the steel left to right, then it parks out of frame.
        sweep_x=-7.0 + 14.0 * seg(F, 1, 50),
        opens=[piece_open(F, k) for k in range(6)],
        # R2 signature move: the camera flies into the open ring (F92-128), the pieces flaring outward and toward
        # the lens so they rush past the frame edges, holds inside it, then pulls back out as they rejoin.
        fly=seg(F, 92, 128) - seg(F, 134, 166),
        # R2: one hard specular strip crosses the chrome right to left exactly while the pieces lock (F138-160).
        hard_x=6.0 - 12.0 * seg(F, 138, 160),
        # Unlimited: one light ring draws itself on around the closed ring, then settles to a steady glow.
        ring_draw=seg(F, 158, 170),
        ring_glow=10.0 - 4.0 * seg(F, 170, 180),
        # One green glint on the closed ring, in and out, gone before the last frame so the end is composed.
        glint=seg(F, 166, 171) - seg(F, 171, 179),
        dolly=seg(F, 120, 180),
    )


def studio(s):
    # Six: as the pieces lift, a cool pool of light opens on the floor under them and a kicker rims each
    # piece's edge; both follow how open the ring is, so the rest frame (all closed) is lit exactly as before.
    # Unlimited: when the light ring fires, the pool comes back at its glow, so the ring is seen lighting the floor.
    # The hard strip is only on while it is crossing, so it can never sit parked in a reflection.
    lift = sum(s["opens"]) / 6
    crossing = 1.0 if -6.0 < s["hard_x"] < 6.0 else 0.0
    pool = 2500 * lift + 14 * s["ring_draw"] * s["ring_glow"]
    if R8["on"]:
        # FINAL-JUDGE-R7 015/017/021: the 12-14 film kept a lit glossy floor under the mark at 25% and 100%; r7
        # had the pool only while the ring was open. A standing pool (a floor, not a flare) keeps it in every frame.
        pool = max(pool, 11000) + 2000 * lift
    return dict(pool=pool, kick=700 * lift, hard=2600 * crossing,
                travel=6000 * s["travel_on"])


# ---------- scene ----------
def setp(obj, name, value):
    # Blender renames settings between releases; report a miss instead of dying so smoke shows what was skipped.
    try:
        setattr(obj, name, value)
    except (AttributeError, TypeError, ValueError) as e:
        print(f"SKIP {type(obj).__name__}.{name}: {e}")


def principled(mat):
    mat.use_nodes = True
    return mat.node_tree.nodes["Principled BSDF"]


def setin(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value
    else:
        print(f"SKIP input {node.name}.{name}")


def brushed(nt, bsdf):
    # Round 3 (blind pick): flat roughness read as "spotless chrome" next to the current film's brushed, worn
    # metal. Streaked roughness (noise stretched hard along one axis) plus a faint mottled base colour. Object
    # coordinates keep it deterministic frame to frame; EEVEE has no pointiness, so wear lives in these two.
    co = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.0, 90.0, 2.0)
    nt.links.new(co.outputs["Object"], mp.inputs["Vector"])
    streak = nt.nodes.new("ShaderNodeTexNoise")
    streak.inputs["Scale"].default_value = 1.0
    streak.inputs["Detail"].default_value = 6.0
    nt.links.new(mp.outputs["Vector"], streak.inputs["Vector"])
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = 0.16, 0.38
    nt.links.new(streak.outputs["Fac"], rough.inputs["Value"])
    nt.links.new(rough.outputs["Result"], bsdf.inputs["Roughness"])
    mottle = nt.nodes.new("ShaderNodeTexNoise")
    mottle.inputs["Scale"].default_value = 7.0
    mottle.inputs["Detail"].default_value = 4.0
    nt.links.new(co.outputs["Object"], mottle.inputs["Vector"])
    tint = nt.nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.inputs[6].default_value = (0.52, 0.54, 0.58, 1)
    tint.inputs[7].default_value = (0.63, 0.65, 0.69, 1)
    nt.links.new(mottle.outputs["Fac"], tint.inputs["Factor"])
    nt.links.new(tint.outputs[2], bsdf.inputs["Base Color"])
    # Round 4 (blind pick): "perfect bevels" was a named tell. A faint bump off the same mottle breaks the
    # bevel highlight line and the mirror-flat faces without reading as damage.
    dent = nt.nodes.new("ShaderNodeBump")
    dent.inputs["Strength"].default_value = 0.04
    nt.links.new(mottle.outputs["Fac"], dent.inputs["Height"])
    nt.links.new(dent.outputs["Normal"], bsdf.inputs["Normal"])


def steel_material():
    m = bpy.data.materials.new("BrushedSteel")
    p = principled(m)
    setin(p, "Base Color", (0.58, 0.60, 0.64, 1))
    setin(p, "Metallic", 1.0)
    setin(p, "Roughness", 0.24)
    setin(p, "Anisotropic", 0.65)
    brushed(m.node_tree, p)
    return m


def mark_material(mat, steel):
    # The GLB's baked atlas is two-tone: deep blue where the glass is, white where the steel rim is. That split
    # becomes the mask between a coated blue glass shader and brushed steel, so the S keeps its own artwork.
    nt = mat.node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    glass = nt.nodes["Principled BSDF"]
    for l in list(glass.inputs["Base Color"].links):
        nt.links.remove(l)
    setin(glass, "Base Color", BLUE_700)
    setin(glass, "Metallic", 0.0)
    setin(glass, "Coat Weight", 0.55)
    setin(glass, "Coat Roughness", 0.08)
    setin(glass, "Specular IOR Level", 0.7)
    # Round 4 (blind pick): the flawless coat read as "bright saturated enamel". Real coated glass has
    # micro-waviness: the roughness breathes 0.05-0.15 instead of sitting at a constant 0.06.
    gco = nt.nodes.new("ShaderNodeTexCoord")
    gn = nt.nodes.new("ShaderNodeTexNoise")
    gn.inputs["Scale"].default_value = 11.0
    gn.inputs["Detail"].default_value = 5.0
    nt.links.new(gco.outputs["Object"], gn.inputs["Vector"])
    gr = nt.nodes.new("ShaderNodeMapRange")
    gr.inputs["To Min"].default_value, gr.inputs["To Max"].default_value = 0.05, 0.15
    nt.links.new(gn.outputs["Fac"], gr.inputs["Value"])
    nt.links.new(gr.outputs["Result"], glass.inputs["Roughness"])
    sp = steel.node_tree.nodes["Principled BSDF"]
    metal = nt.nodes.new("ShaderNodeBsdfPrincipled")
    for name in ("Base Color", "Metallic", "Roughness", "Anisotropic"):
        setin(metal, name, sp.inputs[name].default_value)
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.inputs["From Min"].default_value, rng.inputs["From Max"].default_value = 0.35, 0.65
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tex.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs[0], rng.inputs["Value"])          # red: ~0 in the blue, ~1 in the white
    nt.links.new(rng.outputs["Result"], mix.inputs["Fac"])
    nt.links.new(glass.outputs["BSDF"], mix.inputs[1])
    nt.links.new(metal.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    brushed(nt, metal)   # the S rim is the same steel; links override the copied flat defaults


def emission_material(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = color
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], nt.nodes["Material Output"].inputs["Surface"])
    return m, em


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def ring_piece(k, steel, pivot):
    # Piece k is centred at 90 - 60k degrees: piece1 at the top, then clockwise as the camera sees it.
    # The mesh is built around the piece's own centre so lift, fan and tilt all happen about that point.
    mid = math.radians(90 - 60 * k)
    a0, a1 = mid + math.radians(30 - SEAM_DEG), mid - math.radians(30 - SEAM_DEG)
    rm = (RING_IN + RING_OUT) / 2
    centre = Vector((math.cos(mid) * rm, 0, math.sin(mid) * rm))
    n = 24
    pts = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    verts, faces = [], []
    for y in (-RING_DEPTH / 2, RING_DEPTH / 2):
        for r in (RING_OUT, RING_IN):
            verts += [Vector((math.cos(a) * r, y, math.sin(a) * r)) - centre for a in pts]
    L = n + 1
    ring = lambda layer, i: layer * L + i      # layers: 0 front-out, 1 front-in, 2 back-out, 3 back-in
    for i in range(n):
        for la, lb in ((0, 1), (3, 2), (2, 0), (1, 3)):   # front, back, outer, inner bands
            faces.append((ring(la, i), ring(la, i + 1), ring(lb, i + 1), ring(lb, i)))
    faces.append((ring(0, 0), ring(1, 0), ring(3, 0), ring(2, 0)))
    faces.append((ring(0, n), ring(2, n), ring(3, n), ring(1, n)))
    me = bpy.data.meshes.new(f"piece{k + 1}")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    me.validate()
    for poly in me.polygons:
        poly.use_smooth = True
    me.materials.append(steel)
    o = link(bpy.data.objects.new(f"piece{k + 1}", me), pivot)
    o.location = centre
    o.rotation_mode = "QUATERNION"
    bv = o.modifiers.new("bevel", "BEVEL")
    bv.width, bv.segments, bv.limit_method = 0.025, 3, "ANGLE"
    o.modifiers.new("normals", "WEIGHTED_NORMAL")
    # Label anchor: just outside the outer edge at the piece's middle, on the front face.
    e = link(bpy.data.objects.new(f"anchor{k + 1}", None))
    e.parent = o
    e.location = Vector((math.cos(mid), 0, math.sin(mid))) * (RING_OUT - rm + 0.14) + Vector((0, -RING_DEPTH / 2, 0))
    e.empty_display_size = 0.1
    return dict(obj=o, anchor=e, centre=centre, radial=Vector((math.cos(mid), 0, math.sin(mid))),
                tangent=Vector((-math.sin(mid), 0, math.cos(mid))))


def area(name, loc, target, energy, size, color, size_y=None):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.color = energy, color[:3]
    if size_y:
        l.shape, l.size, l.size_y = "RECTANGLE", size, size_y
    else:
        l.size = size
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def world(scene):
    # The camera sees the dark world; reflections see a soft studio dome, so steel reads as steel and not as black.
    w = bpy.data.worlds.new("World")
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sepz = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.15, (0.004, 0.006, 0.012, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.85, (0.42, 0.44, 0.48, 1)
    path = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixRGB")
    mix.inputs["Color2"].default_value = PAPER
    nt.links.new(coord.outputs["Generated"], sepz.inputs["Vector"])
    nt.links.new(sepz.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Color1"])
    nt.links.new(path.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(mix.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0


def floor():
    me = bpy.data.meshes.new("floor")
    s = 40
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    o = link(bpy.data.objects.new("floor", me))
    o.location.z = FLOOR_Z
    m = bpy.data.materials.new("Floor")
    p = principled(m)
    setin(p, "Base Color", tuple(c * 0.8 for c in PAPER[:3]) + (1,))
    setin(p, "Specular IOR Level", 0.32)
    # Fine fixed-scale grain like the current film's floor. Procedural noise is deterministic.
    nt = m.node_tree
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 900.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.16
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    # Round 4 (blind pick): grain + mottle still read "smooth" because the surface is geometrically flat. A
    # low-frequency swell under the fine bump makes the light pool break up the way a worn set floor does.
    swell = nt.nodes.new("ShaderNodeTexNoise")
    swell.inputs["Scale"].default_value = 2.5
    swell.inputs["Detail"].default_value = 3.0
    lowb = nt.nodes.new("ShaderNodeBump")
    # R2: 0.12 read as concentric ripples once the floor near the mark turned mirror-like.
    lowb.inputs["Strength"].default_value = 0.05
    nt.links.new(swell.outputs["Fac"], lowb.inputs["Height"])
    nt.links.new(lowb.outputs["Normal"], bump.inputs["Normal"])
    # Round 3 (blind pick): the fine bump alone still read as a "smooth gradient floor". A mid-scale mottle
    # breaks the gradient in colour and roughness, like the set floor in the current film.
    mottle = nt.nodes.new("ShaderNodeTexNoise")
    mottle.inputs["Scale"].default_value = 16.0
    mottle.inputs["Detail"].default_value = 8.0
    tint = nt.nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.inputs[6].default_value = tuple(c * 0.58 for c in PAPER[:3]) + (1,)
    tint.inputs[7].default_value = tuple(c * 0.90 for c in PAPER[:3]) + (1,)
    nt.links.new(mottle.outputs["Fac"], tint.inputs["Factor"])
    nt.links.new(tint.outputs[2], p.inputs["Base Color"])
    # Distance from the spot under the mark drives two things. Roughness: a studio floor reflects sharply where the
    # steel nearly touches it and blurs with distance, which is what makes the pieces read as photographed.
    # Falloff: the plane's far edge met the dark world as a hard line a third of the way down every camera, so the
    # floor itself dissolves into the world's exact camera colour (unlit PAPER, the same value the world shows
    # camera rays) long before that edge, and no horizon is left to see from either camera.
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    flat = nt.nodes.new("ShaderNodeVectorMath")
    flat.operation = "MULTIPLY"
    flat.inputs[1].default_value = (1.0, 1.0, 0.0)
    dist = nt.nodes.new("ShaderNodeVectorMath")
    dist.operation = "LENGTH"
    nt.links.new(geo.outputs["Position"], flat.inputs[0])
    nt.links.new(flat.outputs["Vector"], dist.inputs[0])
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.interpolation_type = "SMOOTHSTEP"
    # R2: "replace the soft grey floor glow with a real pool of reflected light". Near the mark the floor is now
    # close to a black mirror (0.07), so the steel, the open pieces and the light ring are seen reflected in it;
    # it still blurs out with distance, so the far floor stays a dark stage rather than a glass sheet.
    rough.inputs["From Min"].default_value, rough.inputs["From Max"].default_value = 0.9, 4.5
    rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = 0.07, 0.72
    nt.links.new(dist.outputs["Value"], rough.inputs["Value"])
    sub = nt.nodes.new("ShaderNodeMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = 0.5
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.16
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(mottle.outputs["Fac"], sub.inputs[0])
    nt.links.new(sub.outputs["Value"], mul.inputs[0])
    nt.links.new(rough.outputs["Result"], add.inputs[0])
    nt.links.new(mul.outputs["Value"], add.inputs[1])
    nt.links.new(add.outputs["Value"], p.inputs["Roughness"])
    fade = nt.nodes.new("ShaderNodeMapRange")
    fade.interpolation_type = "SMOOTHSTEP"
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = FLOOR_FADE
    nt.links.new(dist.outputs["Value"], fade.inputs["Value"])
    dark = nt.nodes.new("ShaderNodeEmission")
    dark.inputs["Color"].default_value = PAPER
    dark.inputs["Strength"].default_value = 1.0
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fade.outputs["Result"], mix.inputs["Fac"])
    nt.links.new(p.outputs["BSDF"], mix.inputs[1])
    nt.links.new(dark.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], nt.nodes["Material Output"].inputs["Surface"])
    me.materials.append(m)
    return o


def light_ring(pivot):
    cu = bpy.data.curves.new("light_ring", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = 0.009, 4
    sp = cu.splines.new("POLY")
    n = 160
    sp.points.add(n)   # open curve, n+1 points, so the bevel factor can draw it on from the top
    for i in range(n + 1):
        a = math.radians(90 - 360 * i / n)
        sp.points[i].co = (math.cos(a) * LIGHT_RING_R, 0, math.sin(a) * LIGHT_RING_R, 1)
    o = link(bpy.data.objects.new("light_ring", cu), pivot)
    o.rotation_euler = (math.radians(LIGHT_RING_TILT), 0, 0)
    mat, em = emission_material("LightRing", (0.55, 0.72, 1.0, 1), 10.0)   # #4E8CE8 family, pushed toward white
    cu.materials.append(mat)
    for prop in ("visible_shadow",):
        setp(o, prop, False)
    return o, em


def glint(pivot):
    # One small four-point star on the ring's upper right: two thin crossed spikes and a core.
    mat, em = emission_material("GreenGlint", GREEN, 18.0)
    root = link(bpy.data.objects.new("glint", None), pivot)
    a = math.radians(48)
    root.location = (math.cos(a) * RING_OUT, -RING_DEPTH / 2 - 0.02, math.sin(a) * RING_OUT)
    for name, scale in (("core", (0.025, 0.025, 0.025)), ("spike_h", (0.16, 0.004, 0.004)), ("spike_v", (0.004, 0.004, 0.16))):
        me = bpy.data.meshes.new(name)
        bm_verts, bm_faces = icosphere()
        me.from_pydata(bm_verts, [], bm_faces)
        me.materials.append(mat)
        o = link(bpy.data.objects.new(f"glint_{name}", me), root)
        o.scale = scale
        setp(o, "visible_shadow", False)
    return root


def icosphere():
    t = (1 + 5 ** 0.5) / 2
    v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
         (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    nrm = (1 + t * t) ** 0.5
    v = [(x / nrm, y / nrm, z / nrm) for x, y, z in v]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6),
         (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10),
         (8, 6, 7), (9, 8, 1)]
    return v, f


def build(aspect):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    cfg = ASPECTS[aspect]
    R8["on"] = bool(cfg.get("r8"))
    world(scene)
    floor_obj = floor()
    steel = steel_material()

    pivot = link(bpy.data.objects.new("pivot", None))   # mark + ring turn together about the vertical axis
    bpy.ops.import_scene.gltf(filepath=MARK_GLB)
    mark = bpy.data.objects["Mesh_0"]
    mark.parent = pivot
    mark_material(mark.data.materials[0], steel)

    pieces = [ring_piece(k, steel, pivot) for k in range(6)]
    ring_obj, ring_em = light_ring(pivot)
    glint_root = glint(pivot)

    # Lighting: a cool-white key upper left, a blue rim from behind, a soft top light for the floor pool and the
    # contact shadow, two low blue side washes for the floor horizon the current film has, and the sweep strip.
    area("key", (-4.5, -5.0, 4.0), (0, 0, 0), 950, 3.0, (1.0, 0.98, 0.95))
    area("rim", (3.5, 4.5, 3.0), (0, 0, 0), 260, 3.0, BLUE_LIGHT)
    top = area("top", (0, -0.6, 5.5), (0, 0, FLOOR_Z), 150, 4.5, (0.85, 0.9, 1.0))   # R2: 260 read as grey haze
    setp(top.data, "use_shadow_jitter", True)
    for side in (-1, 1):
        wash = area("wash_l" if side < 0 else "wash_r", (9.0 * side, 2.0, -0.6), (0, 2.0, FLOOR_Z), 450, 6.0, BLUE_500)
        wash.data.specular_factor = 0.0   # floor light only: a blue reflection would turn the steel blue
    sweep = area("sweep", (-7.0, -3.5, 1.4), (0, 0, 0), 450, 0.35, (1, 1, 1), size_y=5.0)
    # Floor pool: a soft disc low behind the mark, under its lower edge, aimed down and forward. The dark floor
    # barely shows diffuse light, so what reads is its glossy reflection: a soft bright patch on the floor right
    # under the mark, with the lifted pieces' shadows thrown forward across it and their lower edges rimmed.
    # R2: the pool is a spot with a hard edge, not a soft disc: a defined ellipse of cool light on the floor
    # under the ring (what a stage pool looks like), instead of the grey haze the soft disc made.
    pl = bpy.data.lights.new("pool", "SPOT")
    pl.energy, pl.color = 0, (0.62, 0.76, 1.0)
    pl.spot_size, pl.spot_blend = math.radians(34), 0.12
    setp(pl, "shadow_soft_size", 0.05)
    pool = link(bpy.data.objects.new("pool", pl))
    pool.location = (0, -0.3, 4.2)
    pool.rotation_euler = (Vector((0, 0.1, FLOOR_Z)) - Vector(pool.location)).to_track_quat("-Z", "Y").to_euler()
    pool_receivers = bpy.data.collections.new("pool_receivers")   # never the S itself: its glass keeps its grade
    for o in [p["obj"] for p in pieces] + [floor_obj]:
        pool_receivers.objects.link(o)
    setp(pool.light_linking, "receiver_collection", pool_receivers)
    # Kicker: a long strip high behind and right, glancing off the lifted edges; specular only, never the floor.
    kick = area("kick", (2.6, 3.2, 2.4), (0, 0, 0.2), 0, 0.25, (0.86, 0.92, 1.0), size_y=4.0)
    kick.data.diffuse_factor = 0.0
    # The glossy floor would mirror the strip as a hot streak beside the mark, so the kicker reaches the steel only.
    rim_only = bpy.data.collections.new("kick_receivers")
    for o in [p["obj"] for p in pieces] + [mark]:
        rim_only.objects.link(o)
    setp(kick.light_linking, "receiver_collection", rim_only)
    # R2: the hard strip. Small, very bright, specular only, steel only: on the chrome it reads as one crisp
    # moving highlight as the pieces lock; it never lights the floor or the glass S's grade.
    hard = area("hard", (6.0, -3.2, 1.0), (0, 0, 0), 0, 0.06, (1.0, 0.99, 0.97), size_y=6.0)
    hard.data.diffuse_factor = 0.0
    steel_only = bpy.data.collections.new("hard_receivers")
    for o in [p["obj"] for p in pieces]:
        steel_only.objects.link(o)
    setp(hard.light_linking, "receiver_collection", steel_only)

    # R8 travelling key (FINAL-JUDGE-R7 section 7, "one key light that travels with the camera from 0% to 34%").
    # A hard, cold, specular-only strip placed in camera space every frame (apply()), so it moves with the dolly
    # and its reflection runs along the bevel. Steel and glass only: on the floor it would mirror as a streak.
    travel = area("travel", (0, -6, 2), (0, 0, 0), 0, 0.05, (0.74, 0.86, 1.0), size_y=3.0)
    travel.data.diffuse_factor = 0.0
    travel_rx = bpy.data.collections.new("travel_receivers")
    for o in [p["obj"] for p in pieces] + [mark]:
        travel_rx.objects.link(o)
    setp(travel.light_linking, "receiver_collection", travel_rx)

    cam_data = bpy.data.cameras.new("camera")
    cam_data.lens, cam_data.sensor_fit, cam_data.sensor_width = cfg["lens"], cfg["fit"], 36
    cam_data.shift_x, cam_data.shift_y = cfg["shift"]
    cam = link(bpy.data.objects.new("camera", cam_data))
    scene.camera = cam
    # Round 4 (blind pick): a real camera has a focal plane. Focus rides the pivot so the ring stays sharp
    # while pieces lifting toward the lens soften, which is what "shot on camera" looks like.
    cam_data.dof.use_dof = True
    cam_data.dof.focus_object = pivot
    cam_data.dof.aperture_fstop = cfg["fstop"]

    r = scene.render
    r.engine = "BLENDER_EEVEE"
    r.resolution_x, r.resolution_y = cfg["res"]
    r.resolution_percentage = 100
    r.film_transparent = False
    r.image_settings.file_format = "JPEG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.quality = cfg["quality"]
    r.use_file_extension = True
    # Blender writes date, time and render time into each file's metadata; off, so identical frames are identical bytes.
    for stamp in ("use_stamp_date", "use_stamp_time", "use_stamp_render_time", "use_stamp_memory", "use_stamp_hostname"):
        setp(r, stamp, False)
    scene.frame_start, scene.frame_end = 1, cfg["frames"]
    setp(scene.view_settings, "view_transform", "AgX")
    setp(scene.view_settings, "look", "AgX - Medium High Contrast")
    ee = scene.eevee
    setp(ee, "use_raytracing", True)
    setp(ee, "ray_tracing_method", "SCREEN")
    setp(ee, "use_shadows", True)
    setp(ee, "shadow_ray_count", 2)
    setp(ee, "shadow_step_count", 8)
    setp(ee, "use_fast_gi", True)
    glare(scene)

    rig = dict(scene=scene, cfg=cfg, pivot=pivot, pieces=pieces, ring=ring_obj, ring_em=ring_em,
               glint=glint_root, sweep=sweep, cam=cam, pool=pool, kick=kick, hard=hard, travel=travel)
    bake(rig)
    return rig


def glare(scene):
    # A light fog glow so the light ring blooms the way it does in the current film. Threshold is high so only
    # emissive light glows, never the steel or the glass.
    try:
        tree = bpy.data.node_groups.new("Compositor", "CompositorNodeTree")
        scene.compositing_node_group = tree
        tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = tree.nodes.new("CompositorNodeRLayers")
        gl = tree.nodes.new("CompositorNodeGlare")
        out = tree.nodes.new("NodeGroupOutput")
        for name, val in (("Type", "Fog Glow"), ("Quality", "High"), ("Threshold", 3.0), ("Strength", 0.45), ("Size", 0.4)):
            if name in gl.inputs:
                gl.inputs[name].default_value = val
            else:
                print(f"SKIP glare input {name}")
        tree.links.new(rl.outputs["Image"], gl.inputs["Image"])
        tree.links.new(gl.outputs["Image"], out.inputs[0])
        print("GLARE on")
    except Exception as e:   # noqa: BLE001 - the film still renders without bloom; smoke prints why
        print(f"SKIP glare: {e}")
        return
    # Round 4 (blind pick): "clean 3D render" is the lens's absence, not just the materials'. A whisper of
    # chromatic dispersion and a soft vignette, built fully before the output is relinked so any failure
    # leaves the plain glare chain rendering.
    try:
        ld = tree.nodes.new("CompositorNodeLensdist")
        for name, val in (("Distortion", -0.004), ("Dispersion", 0.010)):
            if name in ld.inputs:
                ld.inputs[name].default_value = val
        em = tree.nodes.new("CompositorNodeEllipseMask")
        em.width, em.height = 1.9, 1.5
        bl = tree.nodes.new("CompositorNodeBlur")
        bl.use_relative = True
        bl.factor_x, bl.factor_y = 25.0, 25.0
        mx = tree.nodes.new("CompositorNodeMixRGB")
        mx.blend_type = "MULTIPLY"
        mx.inputs["Fac"].default_value = 0.30
        tree.links.new(gl.outputs["Image"], ld.inputs["Image"])
        tree.links.new(em.outputs["Mask"], bl.inputs["Image"])
        tree.links.new(ld.outputs["Image"], mx.inputs[1])
        tree.links.new(bl.outputs["Image"], mx.inputs[2])
        tree.links.new(mx.outputs["Image"], out.inputs[0])
        print("LENS on")
    except Exception as e:   # noqa: BLE001 - glare-only compositing still renders; smoke prints why
        print(f"SKIP lens: {e}")


def film_F(rig, f):
    n = rig["cfg"]["frames"]
    return 1 + (f - 1) * 179 / (n - 1)


def apply(rig, F):
    s = state(F)
    cfg = rig["cfg"]
    rig["pivot"].rotation_euler = (0, 0, math.radians(s["yaw"]))
    rig["sweep"].location.x = s["sweep_x"]
    st = studio(s)
    rig["pool"].data.energy, rig["kick"].data.energy = st["pool"], st["kick"]
    rig["hard"].data.energy = st["hard"]
    rig["travel"].data.energy = st["travel"]
    rig["hard"].location.x = s["hard_x"]
    fly = s["fly"]
    for p, a in zip(rig["pieces"], s["opens"]):
        # Lift: out along its own radius, up, and toward camera; then tilt about its tangent so its face swings
        # through the key light. The bottom pieces' net drop stays above the floor (radial 0.30 < lift 0.32).
        # During the fly-through the open pieces flare further out and toward the lens so the camera passes
        # between them; scaled by `a`, so a closed ring is closed whatever the camera is doing.
        spread, fwd = 0.30 + 0.55 * fly, 0.25 + 0.85 * fly
        p["obj"].location = p["centre"] + p["radial"] * (spread * a) + Vector((0, -fwd * a, 0.32 * a))
        p["obj"].rotation_quaternion = Quaternion(p["tangent"], math.radians(26 + 14 * fly) * a)
    rig["ring"].data.bevel_factor_end = s["ring_draw"]
    rig["ring_em"].inputs["Strength"].default_value = s["ring_glow"]
    g = max(s["glint"], 0.0)
    rig["glint"].scale = (g, g, g)
    rig["glint"].hide_render = g < 1e-4
    d0, d1 = cfg["dist"]
    base = d0 + (d1 - d0) * s["dolly"]
    d = base + (cfg["near"] - base) * fly
    rig["cam"].data.lens = cfg["lens"] + (cfg["lens_near"] - cfg["lens"]) * fly
    # On the way in the camera drops toward the ring's equator and swings round a little, so the lens slides
    # between two segments rather than straight at the S.
    el = math.radians(8 - 6 * fly)
    az = math.radians(cfg["orbit"] * fly)
    look = Vector((0, 0, cfg["look_z"]))
    m = s["macro"]
    if m > 0:
        # R8 macro: aim at the bevel point (it turns with the mark) and close the distance on a log scale, so the
        # move off the bevel starts slow and the pull back reads as one even dolly, not a zoom snapping out.
        yaw = math.radians(s["yaw"])
        bx, by, bz = cfg["macro_at"]
        bevel = Vector((bx * math.cos(yaw) - by * math.sin(yaw), bx * math.sin(yaw) + by * math.cos(yaw), bz))
        look = look + (bevel - look) * m
        d = math.exp(math.log(d) + (math.log(cfg["macro_d"]) - math.log(d)) * m)
        rig["cam"].data.lens = cfg["lens"] + (cfg["macro_lens"] - cfg["lens"]) * m
    rig["cam"].location = look + Vector((math.sin(az) * math.cos(el) * d, -math.cos(az) * math.cos(el) * d,
                                         math.sin(el) * d))
    rig["cam"].rotation_euler = (look - rig["cam"].location).to_track_quat("-Z", "Y").to_euler()
    if R8["on"]:
        # Focus on what the camera is looking at: the bevel during the macro, the pivot after (as before).
        rig["cam"].data.dof.focus_object = None
        rig["cam"].data.dof.focus_distance = d
        # Key in camera space: from upper left of the lens to lower right, at a fixed angle off the axis
        # (offset scales with d), so the sweep looks the same size on screen at 3 m and at 12 m.
        cm = rig["cam"].rotation_euler.to_matrix()
        right, up = cm.col[0], cm.col[1]
        t = s["travel"]
        off = right * (d * (-0.55 + 1.1 * t)) + up * (d * (0.45 - 0.5 * t))
        rig["travel"].location = rig["cam"].location + off
        rig["travel"].rotation_euler = (look - rig["travel"].location).to_track_quat("-Z", "Y").to_euler()
        rig["travel"].rotation_euler.rotate_axis("Z", math.radians(-35))
        rig["travel"].data.size_y = 0.25 * d


def bake(rig):
    # One key per frame on every moving value, so the saved .blend scrubs exactly like the rendered film.
    for f in range(1, rig["cfg"]["frames"] + 1):
        apply(rig, film_F(rig, f))
        rig["pivot"].keyframe_insert("rotation_euler", frame=f)
        rig["sweep"].keyframe_insert("location", frame=f)
        rig["pool"].data.keyframe_insert("energy", frame=f)
        rig["kick"].data.keyframe_insert("energy", frame=f)
        rig["hard"].data.keyframe_insert("energy", frame=f)
        rig["hard"].keyframe_insert("location", frame=f)
        rig["cam"].data.keyframe_insert("lens", frame=f)
        rig["cam"].data.dof.keyframe_insert("focus_distance", frame=f)
        rig["travel"].data.keyframe_insert("energy", frame=f)
        rig["travel"].data.keyframe_insert("size_y", frame=f)
        rig["travel"].keyframe_insert("location", frame=f)
        rig["travel"].keyframe_insert("rotation_euler", frame=f)
        for p in rig["pieces"]:
            p["obj"].keyframe_insert("location", frame=f)
            p["obj"].keyframe_insert("rotation_quaternion", frame=f)
        rig["ring"].data.keyframe_insert("bevel_factor_end", frame=f)
        rig["ring_em"].inputs["Strength"].keyframe_insert("default_value", frame=f)
        rig["glint"].keyframe_insert("scale", frame=f)
        rig["glint"].keyframe_insert("hide_render", frame=f)
        rig["cam"].keyframe_insert("location", frame=f)
        rig["cam"].keyframe_insert("rotation_euler", frame=f)


def anchors(rig):
    # Screen position of each piece's label anchor, normalised 0..1 with the origin at the TOP-left (CSS order).
    scene, cam = rig["scene"], rig["cam"]
    out = {f"piece{k + 1}": [] for k in range(6)}
    for f in range(1, rig["cfg"]["frames"] + 1):
        scene.frame_set(f)
        for k, p in enumerate(rig["pieces"]):
            v = world_to_camera_view(scene, cam, p["anchor"].matrix_world.translation)
            out[f"piece{k + 1}"].append([round(v.x, 4), round(1 - v.y, 4)])
    return out


def render_still(scene, path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser(prog="opening.py")
    ap.add_argument("--mode", choices=("smoke", "lookdev", "full"), required=True)
    ap.add_argument("--aspect", choices=tuple(ASPECTS), default="desktop")
    ap.add_argument("--frame", type=int, default=90, help="smoke only: desktop-timeline frame 1..180")
    ap.add_argument("--samples", type=int, default=8, help="smoke only")
    ap.add_argument("--quality", type=int, help="JPEG quality override, to tune against the byte budget")
    ap.add_argument("--f0", type=int, help="full only: first frame of a chunk (lock holds stay short)")
    ap.add_argument("--f1", type=int, help="full only: last frame of a chunk")
    ap.add_argument("--out", help="smoke only: output folder (default: system temp)")
    ap.add_argument("--res", help="full/smoke: WxH override (R8: the macro chunk renders at 2560x1440)")
    ap.add_argument("--png-dir", help="full only: write lossless PNGs here instead of JPEGs into assets (R8 WebP source)")
    ap.add_argument("--pct", type=int, default=25, help="smoke only: resolution percentage")
    a = ap.parse_args(argv)
    t0 = time.time()

    if a.mode == "smoke":
        rig = build(a.aspect)
        scene = rig["scene"]
        if a.res:
            scene.render.resolution_x, scene.render.resolution_y = map(int, a.res.split("x"))
        scene.render.resolution_percentage = a.pct
        scene.eevee.taa_render_samples = a.samples
        f = max(1, min(rig["cfg"]["frames"], round(1 + (a.frame - 1) * (rig["cfg"]["frames"] - 1) / 179)))
        scene.frame_set(f)
        print("OBJECTS", sorted(o.name for o in scene.objects))
        out = a.out or os.path.join(tempfile.gettempdir(), "stradigi-opening-smoke")
        os.makedirs(out, exist_ok=True)
        t1 = time.time()
        render_still(scene, os.path.join(out, f"smoke-{a.aspect}-f{a.frame:03d}.jpg"))
        print(f"SMOKE_DONE setup={t1 - t0:.1f}s render={time.time() - t1:.1f}s "
              f"res={scene.render.resolution_x * a.pct // 100}x{scene.render.resolution_y * a.pct // 100} "
              f"samples={a.samples} out={out}")
        return

    aspects = list(ASPECTS) if a.mode == "lookdev" else [a.aspect]
    for asp in aspects:
        rig = build(asp)
        scene = rig["scene"]
        scene.eevee.taa_render_samples = a.samples if a.samples != 8 else 64
        if a.res:
            scene.render.resolution_x, scene.render.resolution_y = map(int, a.res.split("x"))
        if a.quality:
            scene.render.image_settings.quality = a.quality
        n = rig["cfg"]["frames"]
        if a.mode == "lookdev":
            out = os.path.join(FRAMES, "opening-lookdev", asp)
            os.makedirs(out, exist_ok=True)
            for F, name in LOOKDEV_BEATS:
                f = round(1 + (F - 1) * (n - 1) / 179)
                scene.frame_set(f)
                t1 = time.time()
                render_still(scene, os.path.join(out, f"f{F:03d}-{name}.jpg"))
                print(f"LOOKDEV {asp} F{F} (frame {f}) {time.time() - t1:.1f}s")
            continue

        # full: anchors first (seconds, no render), then the .blend, then the frame set. A chunk (--f0/--f1)
        # renders only its frames; the first chunk owns the anchors and the .blend so later chunks start fast.
        f0 = max(1, a.f0 or 1)
        f1 = min(n, a.f1 or n)
        if f0 == 1:
            path = os.path.join(FRAMES, "opening-anchors.json")
            merged = {}
            if os.path.exists(path):
                with open(path) as fh:
                    merged = json.load(fh)
            merged[asp] = anchors(rig)
            with open(path, "w") as fh:
                json.dump(merged, fh, separators=(",", ":"))
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(REPO, "tools", "blender", f"opening-{asp}.blend"))
        out = os.path.join(FRAMES, rig["cfg"]["out"])
        if a.png_dir:
            # R8: the 2560 px macro frames ship as WebP (js/scroll-scrub.js data-webp-until). Encoding WebP from
            # a JPEG would stack two lossy passes on the bevel edge, so this chunk writes PNG for tools/blender/webp.py.
            out = a.png_dir
            scene.render.image_settings.file_format = "PNG"
            scene.render.image_settings.compression = 15
        os.makedirs(out, exist_ok=True)
        scene.frame_start, scene.frame_end = f0, f1
        scene.render.filepath = os.path.join(out, "f_###")
        t1 = time.time()
        bpy.ops.render.render(animation=True)
        done = f1 - f0 + 1
        print(f"FULL_DONE {asp} frames={f0}-{f1} {time.time() - t1:.1f}s ({(time.time() - t1) / done:.2f}s/frame) out={out}")
    print(f"TOTAL {time.time() - t0:.1f}s")


main()
