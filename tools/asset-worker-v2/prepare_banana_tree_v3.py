#!/usr/bin/env python3
"""Prepare source-preserving, hand-segmented texture islands for Banana Tree V3."""
from __future__ import annotations
import argparse
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter
import numpy as np

PARTS = [
    ("trunk_core", "Trunk and pseudostem", [
        (548, 405), (580, 400), (618, 408), (661, 414), (683, 439),
        (680, 475), (660, 515), (658, 555), (671, 598), (668, 642),
        (671, 688), (675, 731), (669, 774), (663, 817), (670, 865),
        (668, 916), (676, 964), (687, 1010), (702, 1055), (716, 1103),
        (742, 1159), (725, 1187), (600, 1190), (572, 1169), (561, 1127),
        (554, 1076), (550, 1023), (552, 972), (560, 921), (568, 872),
        (565, 822), (571, 773), (562, 724), (558, 676), (552, 625),
        (548, 574), (547, 523), (548, 465)
    ]),
    ("sheath_left", "Leaf sheath, left basal", [
        (565, 850), (590, 861), (613, 883), (629, 914), (627, 941),
        (607, 967), (579, 991), (550, 1021), (531, 1057), (523, 1098),
        (516, 1141), (520, 1167), (559, 1178), (603, 1175), (616, 1158),
        (605, 1124), (591, 1084), (583, 1047), (588, 1019), (609, 988),
        (632, 962), (643, 935), (632, 907), (608, 878)
    ]),
    ("sheath_center", "Leaf sheath, central basal", [
        (612, 1014), (625, 995), (645, 980), (659, 1001), (667, 1035),
        (674, 1074), (685, 1116), (703, 1157), (705, 1179), (662, 1184),
        (623, 1179), (600, 1161), (601, 1132), (610, 1094), (614, 1052)
    ]),
    ("sheath_right", "Leaf sheath, right basal", [
        (659, 869), (684, 877), (710, 897), (732, 925), (743, 956),
        (740, 987), (732, 1026), (721, 1068), (711, 1110), (701, 1154),
        (687, 1179), (651, 1181), (658, 1140), (672, 1100), (682, 1058),
        (689, 1018), (684, 986), (668, 955), (654, 925), (651, 896)
    ]),
    ("leaf_small_low_left", "Leaf blade, low left", [
        (585, 746), (557, 723), (528, 709), (497, 701), (467, 701),
        (440, 710), (415, 727), (394, 750), (375, 785), (376, 810), (393, 824), (410, 824), (438, 808), (467, 796), (494, 792), (522, 797), (547, 809), (570, 823), (592, 820), (604, 794)
    ]),
    ("leaf_low_left", "Leaf blade, low left wide", [
        (584, 547), (555, 520), (526, 496), (491, 482), (453, 478),
        (414, 482), (373, 493), (333, 510), (294, 531), (255, 554),
        (220, 580), (187, 608), (157, 638), (128, 672), (103, 709),
        (81, 757), (68, 784), (77, 807), (97, 817), (122, 801),
        (145, 789), (176, 775), (208, 760), (242, 744), (277, 725), (310, 706), (344, 685), (378, 665), (411, 648), (445, 633), (478, 620), (511, 610), (541, 599), (570, 590), (600, 580)
    ]),
    ("leaf_left_upper", "Leaf blade, upper left", [
        (613, 416), (580, 400), (544, 383), (507, 367), (471, 349),
        (434, 326), (397, 301), (360, 274), (321, 252), (283, 240),
        (244, 237), (207, 243), (170, 254), (134, 273), (101, 296),
        (70, 322), (42, 346), (24, 356), (37, 379), (61, 399),
        (92, 407), (126, 403), (162, 414), (208, 423), (254, 423),
        (300, 429), (345, 425), (391, 416), (435, 417), (477, 444), (520, 447), (561, 440), (598, 423)
    ]),
    ("leaf_upper_center", "Leaf blade, upright", [
        (611, 410), (580, 393), (550, 372), (524, 343), (503, 309),
        (481, 274), (458, 238), (435, 202), (410, 169), (385, 136),
        (369, 102), (375, 68), (389, 35), (410, 7), (433, 3),
        (457, 20), (483, 44), (510, 73), (535, 105), (557, 142),
        (578, 181), (596, 222), (611, 264), (620, 306), (620, 346),
        (612, 382), (628, 399)
    ]),
    ("leaf_upper_right", "Leaf blade, upper right", [
        (640, 415), (660, 383), (689, 346), (721, 309), (758, 273),
        (799, 238), (840, 204), (881, 173), (924, 147), (970, 127),
        (1018, 113), (1065, 105), (1114, 98), (1160, 101), (1202, 113),
        (1235, 132), (1259, 156), (1262, 176), (1248, 197), (1220, 218),
        (1181, 236), (1139, 253), (1095, 269), (1050, 285), (1006, 301),
        (963, 318), (920, 335), (878, 351), (837, 369), (798, 388),
        (758, 418), (716, 435), (679, 439)
    ]),
    ("leaf_right_middle", "Leaf blade, right middle", [
        (651, 469), (678, 438), (711, 411), (750, 388), (793, 372),
        (841, 363), (891, 363), (942, 368), (993, 378), (1044, 391),
        (1093, 407), (1140, 428), (1182, 451), (1218, 477), (1246, 507),
        (1270, 543), (1291, 580), (1307, 611), (1305, 631), (1288, 641),
        (1267, 652), (1240, 638), (1207, 624), (1170, 609), (1131, 592), (1090, 575), (1048, 558), (1006, 542), (964, 526), (922, 511), (880, 498), (839, 486), (799, 475), (761, 464), (725, 452),
        (690, 467)
    ]),
    ("fruit_crown", "Fruit crown and attachment", [
        (755, 561), (768, 550), (786, 544), (807, 543), (831, 547),
        (852, 552), (871, 560), (880, 573), (868, 585), (847, 584),
        (824, 580), (801, 580), (779, 580), (760, 575)
    ]),
    ("fruit_01", "Individual banana fruit 01", [
        (737, 592), (748, 598), (757, 615), (758, 636), (751, 657),
        (741, 668), (730, 663), (720, 648), (717, 628), (723, 608)
    ]),
    ("fruit_02", "Individual banana fruit 02", [
        (770, 575), (782, 581), (793, 600), (797, 626), (792, 650),
        (780, 666), (767, 664), (756, 648), (751, 624), (755, 598)
    ]),
    ("fruit_03", "Individual banana fruit 03", [
        (804, 574), (817, 580), (827, 602), (832, 626), (826, 650),
        (814, 667), (800, 665), (789, 649), (785, 624), (790, 598)
    ]),
    ("fruit_04", "Individual banana fruit 04", [
        (838, 578), (850, 584), (861, 603), (865, 628), (859, 650),
        (848, 666), (835, 664), (824, 648), (820, 623), (824, 599)
    ]),
    ("fruit_05", "Individual banana fruit 05", [
        (874, 588), (885, 594), (896, 611), (900, 633), (893, 653),
        (883, 666), (870, 662), (861, 646), (859, 624), (864, 604)
    ]),
    ("fruit_06", "Individual banana fruit 06", [
        (900, 596), (911, 602), (920, 618), (923, 638), (917, 656),
        (908, 665), (896, 660), (888, 645), (887, 626), (892, 609)
    ]),
    ("fruit_07", "Individual banana fruit 07", [
        (926, 616), (935, 624), (939, 640), (935, 656), (927, 666),
        (916, 660), (911, 646), (913, 630)
    ]),
    ("fruit_08", "Individual banana fruit 08", [
        (748, 661), (759, 669), (768, 688), (768, 710), (760, 728),
        (749, 735), (739, 727), (732, 710), (733, 688), (738, 672)
    ]),
    ("fruit_09", "Individual banana fruit 09", [
        (780, 651), (792, 657), (800, 676), (802, 700), (795, 721),
        (783, 733), (770, 729), (761, 713), (760, 690), (766, 668)
    ]),
    ("fruit_10", "Individual banana fruit 10", [
        (817, 649), (830, 656), (840, 676), (843, 701), (836, 724),
        (824, 736), (810, 732), (800, 715), (799, 689), (805, 666)
    ]),
    ("fruit_11", "Individual banana fruit 11", [
        (859, 652), (873, 659), (883, 679), (885, 701), (879, 723),
        (868, 733), (854, 728), (845, 710), (845, 686), (851, 666)
    ]),
    ("fruit_12", "Individual banana fruit 12", [
        (897, 658), (909, 665), (918, 683), (919, 704), (913, 724),
        (902, 733), (889, 726), (881, 710), (883, 686), (889, 669)
    ]),
    ("fruit_13", "Individual banana fruit 13", [
        (923, 672), (934, 680), (938, 696), (933, 714), (923, 724),
        (912, 718), (907, 703), (910, 686)
    ]),
    ("fruit_calyx", "Fruit calyx", [
        (735, 730), (748, 722), (765, 725), (782, 736), (802, 743),
        (822, 742), (841, 736), (858, 726), (877, 721), (893, 726),
        (900, 739), (888, 750), (868, 759), (844, 762), (820, 761),
        (796, 757), (774, 750), (754, 742)
    ]),
    ("blossom", "Banana blossom", [
        (776, 754), (791, 746), (814, 746), (835, 752), (852, 765),
        (860, 789), (861, 817), (855, 843), (841, 868), (826, 882),
        (809, 869), (795, 846), (784, 823), (779, 798)
    ]),
]

COLORS = {
    "trunk_core": (153, 107, 44), "sheath_left": (236, 160, 53),
    "sheath_center": (247, 179, 69), "sheath_right": (204, 139, 53),
    "leaf_small_low_left": (107, 190, 31), "leaf_low_left": (126, 194, 31),
    "leaf_left_upper": (141, 200, 39), "leaf_upper_center": (164, 204, 43),
    "leaf_upper_right": (114, 187, 25), "leaf_right_middle": (105, 181, 24),
    **{f"fruit_{i:02d}": (166, 198, 37) for i in range(1, 14)},
"fruit_crown": (143, 178, 31), "fruit_calyx": (128, 186, 30),
    "blossom": (187, 94, 106),
}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", type=Path, required=True)
    ap.add_argument("--output-dir", type=Path, required=True)
    args = ap.parse_args()
    source_path = args.source.resolve()
    out = args.output_dir.resolve()
    out.mkdir(parents=True, exist_ok=True)
    (out / "qa").mkdir(parents=True, exist_ok=True)
    parts_dir = out / "textures"
    parts_dir.mkdir(parents=True, exist_ok=True)
    image = Image.open(source_path).convert("RGBA")
    w, h = image.size
    raw = {}
    scale = 3
    for name, _label, points in PARTS:
        hi = Image.new("L", (w * scale, h * scale), 0)
        ImageDraw.Draw(hi).polygon([(int(x * scale), int(y * scale)) for x, y in points], fill=255)
        mask = hi.resize((w, h), Image.Resampling.LANCZOS)
        mask = mask.point(lambda value: 255 if value > 0 else 0)
        dilation = 0 if name.startswith("fruit_") else 35
        if name in {"fruit_crown","fruit_calyx"}:
            dilation = 3
        for _ in range(dilation):
            mask = mask.filter(ImageFilter.MaxFilter(3))
        alpha = image.getchannel("A")
        mask = ImageChops.multiply(mask, alpha)
        raw[name] = mask
    assigned = Image.new("L", (w, h), 0)
    visible_masks = {}
    # Back-to-front priority. Each source pixel belongs to one component only.
    for name, _label, _points in reversed(PARTS):
        open_pixels = ImageChops.invert(assigned)
        visible = ImageChops.multiply(raw[name], open_pixels)
        visible_masks[name] = visible
        assigned = ImageChops.lighter(assigned, visible)
    source_alpha = image.getchannel("A")
    unassigned = ImageChops.subtract(source_alpha, assigned)
    alpha_px = int(np.count_nonzero(np.asarray(source_alpha)))
    covered_px = int(np.count_nonzero(np.asarray(assigned)))
    unassigned_px = int(np.count_nonzero(np.asarray(unassigned)))
    rows = []
    preview = Image.new("RGBA", (w, h), (18, 24, 19, 255))
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    overlay_draw = ImageDraw.Draw(overlay)
    font = ImageFont.load_default()
    for name, label, points in PARTS:
        mask = visible_masks[name]
        part = image.copy()
        part.putalpha(ImageChops.multiply(image.getchannel("A"), mask))
        bbox = mask.getbbox()
        if bbox:
            # Small transparent padding gives the deformed mesh safe edge pixels.
            left, top, right, bottom = bbox
            pad = 8
            left, top = max(0, left-pad), max(0, top-pad)
            right, bottom = min(w, right+pad), min(h, bottom+pad)
            part.crop((left, top, right, bottom)).save(parts_dir / f"{name}.png", optimize=True)
        else:
            left = top = right = bottom = 0
        rows.append({
            "name": name, "label": label, "bbox": [left, top, right, bottom],
            "visiblePixels": int(np.count_nonzero(np.asarray(mask))),
            "rawPixels": int(np.count_nonzero(np.asarray(raw[name]))),
            "texture": f"textures/{name}.png",
            "colorHint": list(COLORS[name])
        })
        c = (*COLORS[name], 115)
        polygon = [(int(x), int(y)) for x, y in points]
        overlay_draw.polygon(polygon, fill=c, outline=(*COLORS[name], 245), width=2)
        center = (sum(x for x, _ in points)//len(points), sum(y for _, y in points)//len(points))
        overlay_draw.text((center[0]-24, center[1]-4), name, fill=(255,255,255,255), font=font, stroke_width=1, stroke_fill=(0,0,0,255))
    preview.alpha_composite(image)
    preview.alpha_composite(overlay)
    preview.save(out / "qa" / "v3-segmentation-annotated.png", optimize=True)
    unassigned_rgba = Image.new("RGBA", (w, h), (238, 35, 42, 0))
    unassigned_rgba.putalpha(unassigned)
    miss = Image.new("RGBA", (w, h), (18, 24, 19, 255))
    miss.alpha_composite(image)
    red_overlay = Image.new("RGBA", (w, h), (242, 34, 43, 0))
    red_overlay.putalpha(ImageChops.multiply(unassigned, Image.new("L", (w,h), 170)))
    miss.alpha_composite(red_overlay)
    miss.save(out / "qa" / "v3-unassigned-source-pixels.png", optimize=True)
    report = {
        "source": str(source_path), "size": [w,h],
        "components": rows,
        "sourceOpaquePixelCount": alpha_px,
        "assignedSourcePixelCount": covered_px,
        "unassignedSourcePixelCount": unassigned_px,
        "opaqueCoveragePercent": round(100.0 * covered_px / max(1, alpha_px), 4),
        "unassignedPercent": round(100.0 * unassigned_px / max(1, alpha_px), 4),
        "method": "hand-authored semantic polygons at 3x antialiasing, expanded foliage masks by 35px and small fruit crown/calyx masks by 3px; individual fruit masks remain tight to avoid texture crossover, then clipped by original source alpha; back-to-front disjoint partition; all component texture pixels copied without color edits",
        "limitations": ["mask boundaries require visual review", "unassigned source pixels are retained as QA evidence and not silently fabricated"]
    }
    out.mkdir(parents=True, exist_ok=True)
    (out / "segmentation.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({k: report[k] for k in ("size","sourceOpaquePixelCount","assignedSourcePixelCount","unassignedSourcePixelCount","opaqueCoveragePercent","unassignedPercent")}, indent=2))

if __name__ == "__main__":
    main()
