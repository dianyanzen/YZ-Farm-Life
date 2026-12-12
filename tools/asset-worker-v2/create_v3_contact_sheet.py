#!/usr/bin/env python3
"""Create a labeled, transparent-aware contact sheet from V3 angle renders."""
from __future__ import annotations
import argparse, re
from pathlib import Path
from PIL import Image, ImageDraw

def main() -> None:
    ap=argparse.ArgumentParser()
    ap.add_argument("--input-dir",type=Path,required=True)
    ap.add_argument("--output",type=Path,required=True)
    ap.add_argument("--columns",type=int,default=6)
    ap.add_argument("--cell",type=int,default=224)
    ap.add_argument("--pattern",default="*angle-*.png",help="PNG glob; angle-NNN must appear in each filename")
    a=ap.parse_args()
    files=sorted(a.input_dir.glob(a.pattern),key=lambda p:int(re.search(r"angle-(\d+)",p.name).group(1)))
    if not files: raise SystemExit(f"No V3 angle PNGs in {a.input_dir}")
    label_h=28; rows=(len(files)+a.columns-1)//a.columns
    sheet=Image.new("RGB",(a.columns*a.cell,rows*(a.cell+label_h)),(235,232,222))
    draw=ImageDraw.Draw(sheet)
    for index,path in enumerate(files):
        image=Image.open(path).convert("RGBA")
        image.thumbnail((a.cell-12,a.cell-12),Image.Resampling.LANCZOS)
        tile=Image.new("RGBA",(a.cell-8,a.cell-8),(245,243,235,255))
        # Checkerboard underneath alpha makes cropped/empty pixels visible.
        d=ImageDraw.Draw(tile)
        check=12
        for y in range(0,tile.height,check):
            for x in range(0,tile.width,check):
                if (x//check+y//check)%2: d.rectangle((x,y,x+check-1,y+check-1),fill=(218,216,210,255))
        tile.alpha_composite(image,((tile.width-image.width)//2,(tile.height-image.height)//2))
        x=(index%a.columns)*a.cell+4; y=(index//a.columns)*(a.cell+label_h)+4
        sheet.paste(tile.convert("RGB"),(x,y))
        angle=re.search(r"angle-(\d+)",path.name).group(1)
        draw.text((x+8,y+a.cell-8),f"{angle}°",fill=(25,25,25))
    a.output.parent.mkdir(parents=True,exist_ok=True)
    sheet.save(a.output)
    print(f"frames={len(files)} columns={a.columns} output={a.output.resolve()}")

if __name__=="__main__": main()
