#!/usr/bin/env python3
"""Check that adding V3.1 frond roots preserves the original world transforms."""
from __future__ import annotations
import argparse, json
from pathlib import Path


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--static",type=Path,required=True)
    ap.add_argument("--candidate",type=Path,required=True)
    ap.add_argument("--output",type=Path,required=True)
    ap.add_argument("--tolerance",type=float,default=1e-5)
    args=ap.parse_args()
    static=json.loads(args.static.read_text(encoding="utf-8"))
    candidate=json.loads(args.candidate.read_text(encoding="utf-8"))
    a={obj["name"]:obj for obj in static["objects"]}
    b={obj["name"]:obj for obj in candidate["objects"]}
    leaves=sorted(name for name in a if name.startswith("V3_Textured_leaf_"))
    rows=[]
    for name in leaves:
        if name not in b:
            rows.append({"object":name,"status":"MISSING"})
            continue
        aa=a[name]["matrixWorld"]
        bb=b[name]["matrixWorld"]
        matrix_delta=max(abs(aa[i][j]-bb[i][j]) for i in range(4) for j in range(4))
        ba=a[name]["boundsWorld"]
        bbounds=b[name]["boundsWorld"]
        bounds_delta=max(abs(ba[k][i]-bbounds[k][i]) for k in range(2) for i in range(3))
        rows.append({"object":name,"status":"PASS" if max(matrix_delta,bounds_delta)<=args.tolerance else "FAIL","maxWorldMatrixAbsDelta":round(matrix_delta,10),"maxBoundsAbsDelta":round(bounds_delta,10),"parent":b[name]["parent"]})
    status="PASS" if len(rows)==6 and all(row.get("status")=="PASS" for row in rows) else "FAIL"
    result={"status":status,"tolerance":args.tolerance,"staticFile":str(args.static),"candidateFile":str(args.candidate),"leafCount":len(rows),"leaves":rows,"interpretation":"A transform match validates frame-1 placement only; animated deformation still requires visual review."}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,indent=2),encoding="utf-8")
    print(json.dumps(result,indent=2))
    if status!="PASS": raise SystemExit(2)


if __name__=="__main__":main()
