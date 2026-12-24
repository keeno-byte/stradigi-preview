# Shop room lightmaps, round 3 (sidecar to `shop-room.glb`)

Baked by `tools/blender/shop.py --mode bake` (Cycles, Blender 5.3.1) and packed to webp by
`tools/blender/shop_lightmap_pack.py`. **Same build, lights, world, colour management and exposure as
`assets/img/shop-still-*.webp` and the station stills** (one `build()` feeds every mode).

## What changed from round 2 (read this before touching world-look.js)

Round 2 shipped *diffuse irradiance only* (no albedo, 0..1 scaled), and the live room multiplied it by its own
flat material colours under its own lights: that is the "flat orange toy" the judge saw. Round 3 ships the
**finished picture of each surface**:

- Cycles **COMBINED** bake: albedo x (direct + indirect) diffuse, plus glossy, transmission and emission.
- Saved **through the still's view transform**: AgX, look "Medium High Contrast", exposure 0.6. Each texel is the
  display colour the still would show for that surface (glossy is baked from the surface normal, so a reflection
  is frozen where a camera straight in front would see it; on these rough woods and paints it reads as sheen).
- No `scale`, no decode maths. The bytes are the look.

## How the live viewer must show them (w8)

| Mesh | Material | Map | Lights |
|---|---|---|---|
| every room node (`shop-room.glb`) except glass | `MeshBasicMaterial` | `map` = the lightmap texture, sampled on **`uv1` (TEXCOORD_1, "lightmap")**; `map.channel = 1` | **none**: no scene lights, no environment, `fog: false` |
| glass (`glass_left`, `glass_right`, `transom_glass`, `door_glass`; materials WindowGlass / DoorGlass) | stays live (its own transparent/physical material) | none | as now |
| the chrome S (`stradigi-mark.glb`) | stays live, keeps its environment map | none | as now |

- Texture: `colorSpace = SRGBColorSpace`, `flipY = false` (glTF convention; rows are written top-first),
  `generateMipmaps = true`, `minFilter = LinearMipmapLinearFilter`, anisotropy 4 or more (floors and counter are
  seen at grazing angles).
- Renderer: room meshes must not be tone mapped a second time. Either `renderer.toneMapping = NoToneMapping`, or
  set `material.toneMapped = false` on every room material (keeps ACES/AgX for the S if you use it there).
  `renderer.outputColorSpace = SRGBColorSpace`. Then a texel's bytes reach the screen unchanged = the still.
- Dark to lit per system: `color = mix(dark, lit, uLit)` in the fragment shader (both maps on `uv1`), one `uLit`
  uniform per system shared by all of that system's nodes (node names `<system>__<part>`, `extras.system`,
  `shop-objects.json`). Room-shell and exterior nodes (`system = room`) use the **lit** map (that is the still).
  In the dark map the shell differs only by the missing blue of the S's key; the pendants stay on in both.
- Mixing in display space is not physically exact; at these two states it reads as lamps fading up, which is all
  the scroll needs.

## Files

| File | Tier | State |
|---|---|---|
| `shop-lightmap-lit.webp` | laptop, 2048 px | lit: the still. Pendants, the S's blue key/fill/rim at the hero S position, every small lamp, the stars, the sign frame |
| `shop-lightmap-dark.webp` | laptop, 2048 px | dark: the S's three lights and every system's own lamps off (stars, sign frame, phone screen and line lamp, switchboard lamps, breaker lamp); pendants, world and street exactly as the still |
| `shop-lightmap-lit-1k.webp` | phone, 1024 px | lit (LANCZOS from 2K, which also averages bake noise) |
| `shop-lightmap-dark-1k.webp` | phone, 1024 px | dark |

## Atlas

`smart_project` (66 degrees), then each object's islands are **weighted before packing**: the six systems x2.4,
the room shell x1, exterior faces (facade, upper windows, neighbours, sign, door) x0.35; then `pack_islands`
(AABB, 3 px margin at 2K) keeps those ratios. Round 2 spent about a third of the sheet on facade outsides; the
station objects now get roughly 2.4x the linear texel density of the walls.

## Bake facts (round 3)

| State | Bake |
|---|---|
| lit | 2048 px, 128 spp, COMBINED, 348.3 s (one joined proxy of all 400 nodes; baking them one by one cost 0.67 s each before a sample) |
| dark | 2048 px, 128 spp, COMBINED, 406.2 s |

Packed at webp q88 + sharp YUV: lit 202,744 B / 87,152 B (1K), dark 122,234 B / 52,302 B (1K). No volumes in
the bake (the stills' haze is a camera-ray effect; station stills are rendered without it so they match).
Orientation check and all timings: `proof/w7/README.md`.
