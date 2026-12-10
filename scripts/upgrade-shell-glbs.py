"""
Upgrade Vinish shell mockups → bevel + papier PBR + strip placeholders.
Usage:
  blender --background --python scripts/upgrade-shell-glbs.py
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
IN_DIR = ROOT / "public" / "3d" / "chocolate-boxes"
OUT_DIR = IN_DIR / "hq"
PAPER = ROOT / "public" / "3d" / "textures" / "paper"

SHELLS = [
    "rigid-gift-box-mockup.glb",
    "magnetic-flap-box-mockup.glb",
    "mailer-box-mockup.glb",
]


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.textures):
        for b in list(block):
            block.remove(b)


def load_image(path: Path, name: str, non_color: bool = False):
    if name in bpy.data.images:
        return bpy.data.images[name]
    img = bpy.data.images.load(str(path))
    img.name = name
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    return img


def make_paper_material(name: str, base_rgb: tuple[float, float, float], mailer: bool = False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = (*base_rgb, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.78 if not mailer else 0.88
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 0.35 if not mailer else 0.1
    if "Sheen Roughness" in bsdf.inputs:
        bsdf.inputs["Sheen Roughness"].default_value = 0.65
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.12 if not mailer else 0.0
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = 0.45

    tex_coord = nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-800, 0)
    mapping = nodes.new("ShaderNodeMapping")
    mapping.location = (-600, 0)
    mapping.inputs["Scale"].default_value = (4.0, 4.0, 4.0)
    links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])

    diff_path = PAPER / "paper_diff_1k.jpg"
    nor_path = PAPER / "paper_nor_1k.jpg"
    rough_path = PAPER / "paper_rough_1k.jpg"

    if diff_path.exists() and base_rgb[0] > 0.5:
        img = load_image(diff_path, "paper_diff")
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = img
        tex.location = (-400, 200)
        links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.location = (0, 150)
        mix.inputs["Factor"].default_value = 0.55
        mix.inputs["A"].default_value = (*base_rgb, 1.0)
        links.new(tex.outputs["Color"], mix.inputs["B"])
        links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    if nor_path.exists():
        img_n = load_image(nor_path, "paper_nor", non_color=True)
        tex_n = nodes.new("ShaderNodeTexImage")
        tex_n.image = img_n
        tex_n.location = (-400, -50)
        links.new(mapping.outputs["Vector"], tex_n.inputs["Vector"])
        normal = nodes.new("ShaderNodeNormalMap")
        normal.location = (0, -50)
        normal.inputs["Strength"].default_value = 0.55
        links.new(tex_n.outputs["Color"], normal.inputs["Color"])
        links.new(normal.outputs["Normal"], bsdf.inputs["Normal"])

    if rough_path.exists():
        img_r = load_image(rough_path, "paper_rough", non_color=True)
        tex_r = nodes.new("ShaderNodeTexImage")
        tex_r.image = img_r
        tex_r.location = (-400, -280)
        links.new(mapping.outputs["Vector"], tex_r.inputs["Vector"])
        links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

    return mat


def is_placeholder(obj: bpy.types.Object) -> bool:
    name = (obj.name or "").lower()
    if any(k in name for k in ("image", "placeholder", "icon", "picture", "decal", "plane0")):
        return True
    if obj.type != "MESH":
        return False
    mesh = obj.data
    if len(mesh.polygons) <= 2:
        # tiny plane
        dims = sorted(obj.dimensions)
        if dims[0] < 0.004 and dims[2] > 0.02:
            return True
    return False


def apply_bevel(obj: bpy.types.Object) -> None:
    if obj.type != "MESH":
        return
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    # Shade smooth
    bpy.ops.object.shade_smooth()
    if hasattr(mesh := obj.data, "use_auto_smooth"):
        mesh.use_auto_smooth = True
        mesh.auto_smooth_angle = math.radians(35)
    # Weighted normal / bevel
    bevel = obj.modifiers.new(name="Bevel", type="BEVEL")
    bevel.width = 0.0018
    bevel.segments = 3
    bevel.limit_method = "ANGLE"
    bevel.angle_limit = math.radians(30)
    bevel.miter_outer = "MITER_ARC"
    try:
        bpy.ops.object.modifier_apply(modifier=bevel.name)
    except Exception:
        pass  # keep as modifier if apply fails
    obj.select_set(False)


def principled_base_luminance(mat: bpy.types.Material | None) -> float:
    if not mat or not mat.use_nodes:
        return 0.2
    for node in mat.node_tree.nodes:
        if node.type == "BSDF_PRINCIPLED":
            c = node.inputs["Base Color"].default_value
            return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
    return 0.2


def material_has_image(mat: bpy.types.Material | None) -> bool:
    if not mat or not mat.use_nodes:
        return False
    for node in mat.node_tree.nodes:
        if node.type == "TEX_IMAGE" and node.image is not None:
            return True
    return False


def assign_materials(obj: bpy.types.Object, shell: str, mats: dict) -> None:
    if obj.type != "MESH":
        return
    mesh = obj.data
    name = (obj.name or "").lower()
    mailer = shell == "mailer"

    if not mesh.materials:
        mesh.materials.append(mats["mailer_out"] if mailer else mats["outer"])
        return

    for i, old in enumerate(list(mesh.materials)):
        lum = principled_base_luminance(old)
        slot_name = ((old.name if old else "") + " " + name).lower()
        has_tex = material_has_image(old)
        # Vinish: faces brand = map claire + color blanc → traiter comme EXTÉRIEUR sombre luxe
        named_inner = any(
            k in slot_name for k in ("inner", "insert", "foam", "filler", "tissue", "cushion", "inside")
        )
        # Défaut = extérieur sombre luxe. Intérieur seulement si nommé / très clair sans tex.
        is_inner = named_inner or (lum > 0.85 and not has_tex)
        choice = "inner" if is_inner else "outer"
        if mailer:
            mesh.materials[i] = mats["mailer_in"] if is_inner else mats["mailer_out"]
            choice = "mailer_in" if is_inner else "mailer_out"
        else:
            mesh.materials[i] = mats["inner"] if is_inner else mats["outer"]
        print(f"  slot[{i}] '{old.name if old else '?'}' lum={lum:.2f} tex={has_tex} → {choice}")


def process_shell(filename: str) -> Path | None:
    src = IN_DIR / filename
    if not src.exists():
        print(f"SKIP missing {src}")
        return None

    clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(src))

    mailer = "mailer" in filename
    mats = {
        # Soft-black papier luxe (pas gris lavé)
        "outer": make_paper_material("Hedonia_Outer", (0.07, 0.065, 0.06), mailer=False),
        "inner": make_paper_material("Hedonia_Inner", (0.96, 0.94, 0.90), mailer=False),
        "mailer_out": make_paper_material("Hedonia_MailerOut", (0.68, 0.50, 0.30), mailer=True),
        "mailer_in": make_paper_material("Hedonia_MailerIn", (0.95, 0.91, 0.85), mailer=True),
    }

    # Delete placeholders
    to_delete = [o for o in list(bpy.data.objects) if is_placeholder(o)]
    for o in to_delete:
        bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    for obj in meshes:
        apply_bevel(obj)
        assign_materials(obj, "mailer" if mailer else "rigid", mats)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / filename.replace(".glb", "-hq.glb")
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )
    print(f"OK {out} ({out.stat().st_size} bytes)")
    return out


def main() -> int:
    if not PAPER.exists():
        print(f"WARN paper textures missing at {PAPER}", file=sys.stderr)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    done = []
    for f in SHELLS:
        p = process_shell(f)
        if p:
            done.append(p.name)
    print("DONE", ", ".join(done))
    return 0 if done else 1


if __name__ == "__main__":
    raise SystemExit(main())
