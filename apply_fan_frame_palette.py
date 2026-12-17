#!/usr/bin/env python3
"""Transfer the isolated fan-frame palette candidate to a verified checkout.
Run in the project root, with --check for anchor checking only.
No geometry, cut caps, IDs, visibility, selection or other palettes are edited.
This is not a substitute for build, runtime, browser or mobile validation.
"""
import argparse
from pathlib import Path

MODEL = [
    ("lat(p,deep,[...FanJoint.duct,...shell],{seg:160,ogvMountOld:true});",
     "lat(p,deep,[...FanJoint.duct,...shell],{seg:160,ogvMountOld:true,frameOuterShell:true});"),
    ("lat(p,deep,[...OGVMount.backing,...F.between(FanJoint.duct,OGVMount.b,1.139),...shell],{seg:160,ogvMountNew:true});",
     "lat(p,deep,[...OGVMount.backing,...F.between(FanJoint.duct,OGVMount.b,1.139),...shell],{seg:160,ogvMountNew:true,frameOuterShell:true});"),
]
VIEW = [
    ("function neutralMetalColor(col,p,enable){",
     "function neutralMetalColor(col,p,enable,item=null){"),
    (" if(materialClassic){\n  if(id!=='fc'",
     " // Only the existing frame outer-ring body and its twelve bypass struts; caps have no item.\n"
     " if(!materialGray&&enable&&id==='frame'&&item?.frameOuterShell)return neutralMetalColor(0xe991b0c7,{id:'fc'},1);\n"
     " if(!materialGray&&enable&&id==='frame'&&item?.frameStruts)return ((col&0xff000000)|0xd9dcd9)>>>0;\n"
     " if(materialClassic){\n  if(id!=='fc'"),
    ("function emit(g,n,theta,step,off,col,p,enable=1,lum=1,yOff=0){\n  if(neutralStructural(st))col=neutralMetalColor(col,p,enable);",
     "function emit(g,n,theta,step,off,col,p,enable=1,lum=1,yOff=0,item=null){\n  if(neutralStructural(st))col=neutralMetalColor(col,p,enable,item);"),
    ("emit(g,one?1:b.n,one?0:b.phase+(b.gbxNew?0:rot),b.step,off,col,p,+allow,lum,statorY(p,st));",
     "emit(g,one?1:b.n,one?0:b.phase+(b.gbxNew?0:rot),b.step,off,col,p,+allow,lum,statorY(p,st),b);"),
]

def apply(text, changes):
    for old, new in changes:
        if text.count(old) != 1:
            raise SystemExit("Non-unique or missing anchor; stop and review: " + old)
        if new in text:
            raise SystemExit("Candidate already present; stop and review.")
        text = text.replace(old, new, 1)
    return text

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--standalone", action="store_true", help="Target standalone index.html instead of source files")
    args = parser.parse_args()
    targets = [(Path("index.html"), MODEL+VIEW)] if args.standalone else [(Path("dist/model.js"), MODEL), (Path("dist/view.js"), VIEW)]
    # Validate every anchor before any write.
    updated = [(path, apply(path.read_text(encoding="utf-8"), changes)) for path, changes in targets]
    if not args.check:
        for path, data in updated:
            path.write_text(data, encoding="utf-8")
    print("Anchor check passed" if args.check else "Candidate applied; run full verification and browser tests")

if __name__ == "__main__":
    main()
