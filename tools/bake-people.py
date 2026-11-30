#!/usr/bin/env python3
"""Bake a compact, instanced-ready people kit from the CC0 Quaternius
Ultimate Animated Character Pack (November 2019). Bind-pose OBJ only;
hair is clustered and each template is decimated to about 1100 triangles
so 36 instanced figures stay inside the Level 7 / Level 9 budgets.

License: CC0 1.0. See assets/people/LICENSE.md.
"""
import json, math, os
from collections import defaultdict

SRC = os.environ.get('V310_OBJ', '/tmp/v310-assets/extract')
OUT = os.environ.get('V310_OUT', os.path.join(os.path.dirname(__file__), '..', 'assets', 'people'))
TARGET = 1100
SLOT_I = {'skin':0,'eye':1,'iris':2,'hair':3,'cloth':4,'trim':5,'dark':6,'white':7}
SLOT = {
    'Face': 'skin', 'Skin': 'skin', 'Hair': 'hair',
    'Shirt': 'cloth', 'Clothes': 'cloth', 'Main': 'cloth', 'Red': 'cloth',
    'Vest': 'trim', 'Detail': 'trim', 'Gold': 'trim', 'Beige': 'trim',
    'Belt': 'dark', 'Pants': 'dark', 'Hat': 'dark', 'Helmet': 'dark',
    'Black': 'dark', 'Brown': 'dark', 'DarkGreen': 'dark', 'Grey': 'white',
}

def parse_obj(path):
    verts, norms, faces, mat = [], [], [], '__'
    for line in open(path):
        if line.startswith('v '):
            x,y,z=map(float,line.split()[1:4]); verts.append((x,y,z))
        elif line.startswith('vn '):
            x,y,z=map(float,line.split()[1:4])
            n=math.sqrt(x*x+y*y+z*z) or 1; norms.append((x/n,y/n,z/n))
        elif line.startswith('usemtl '):
            mat=line.split()[1].strip()
        elif line.startswith('f '):
            pts=[]
            for p in line.split()[1:]:
                b=p.split('/'); vi=int(b[0])-1
                ni=int(b[2])-1 if len(b)>2 and b[2] else -1
                pts.append((vi,ni))
            for i in range(1,len(pts)-1):
                faces.append((mat,[pts[0],pts[i],pts[i+1]]))
    if not norms:
        for i,(mat,pts) in enumerate(faces):
            i0,i1,i2=[p[0] for p in pts]
            ax,ay,az=verts[i0]; bx,by,bz=verts[i1]; cx,cy,cz=verts[i2]
            ux,uy,uz=bx-ax,by-ay,bz-az; vx,vy,vz=cx-ax,cy-ay,cz-az
            nx,ny,nz=uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx
            n=math.sqrt(nx*nx+ny*ny+nz*nz) or 1
            norms.append((nx/n,ny/n,nz/n))
            faces[i]=(mat,[(p[0], i) for p in pts])
    return verts, norms, faces

def cluster(verts, norms, faces, cell):
    groups=defaultdict(list)
    def key(mat, vi):
        x,y,z=verts[vi]
        return (mat, int(round(x/cell)), int(round(y/cell)), int(round(z/cell)))
    for mat, pts in faces:
        for vi, ni in pts:
            groups[key(mat, vi)].append((vi, ni))
    cell_i={}; new_v=[]; new_n=[]
    for k, items in groups.items():
        sx=sy=sz=snx=sny=snz=0
        for vi, ni in items:
            sx+=verts[vi][0]; sy+=verts[vi][1]; sz+=verts[vi][2]
            if 0<=ni<len(norms):
                snx+=norms[ni][0]; sny+=norms[ni][1]; snz+=norms[ni][2]
        n=len(items)
        new_v.append((sx/n,sy/n,sz/n))
        ln=math.sqrt(snx*snx+sny*sny+snz*snz) or 1
        new_n.append((snx/ln,sny/ln,snz/ln))
        cell_i[k]=len(new_v)-1
    new_f=[]
    seen=set()
    for mat, pts in faces:
        tri=tuple(cell_i[key(mat, vi)] for vi, ni in pts)
        if tri[0]==tri[1] or tri[1]==tri[2] or tri[0]==tri[2]:
            continue
        # winding-stable unique
        u=tuple(sorted(tri))
        if u in seen: continue
        seen.add(u)
        new_f.append((mat, [(tri[0], tri[0]), (tri[1], tri[1]), (tri[2], tri[2])]))
    return new_v, new_n, new_f

def decimate(verts, norms, faces, target=TARGET):
    if len(faces) <= target:
        return verts, norms, faces
    lo, hi = 0.02, 0.55
    best=None
    for _ in range(20):
        mid=(lo+hi)/2
        v,n,f=cluster(verts, norms, faces, mid)
        if len(f) > target:
            lo=mid
        else:
            best=(v,n,f,mid); hi=mid
    if best is None:
        return cluster(verts, norms, faces, hi)
    return best[0], best[1], best[2]

def bake(name, obj_name, *, drop=(), target_h=1.62, legs=None):
    verts, norms, faces = parse_obj(os.path.join(SRC, obj_name))
    if drop:
        drop=set(drop)
        faces=[f for f in faces if f[0] not in drop]
    verts, norms, faces = decimate(verts, norms, faces, TARGET)
    used=set(vi for mat,pts in faces for vi,_ in pts)
    ys=[verts[i][1] for i in used]
    ymin,ymax=min(ys),max(ys)
    scale=target_h/(ymax-ymin)
    # Coat hem on the pirate / classy bodies sits near 0.35 of total (hat-included) height.
    # Shoes take the lowest 0.13 of height so white soldier breeches do not end in bare pointed feet.
    legs_y = 0.35 * target_h if legs else None
    shoes_y = 0.13 * target_h if legs else None
    key_to_i={}; pos=[]; nrm=[]; slot=[]; idx=[]
    unknown=set()
    for mat, pts in faces:
        sl=SLOT.get(mat)
        if sl is None:
            unknown.add(mat); sl='cloth'
        sl_i=SLOT_I[sl]
        tri=[]
        for vi, ni in pts:
            x,y,z=verts[vi]
            x*=scale; y=(y-ymin)*scale; z*=scale
            use_sl=sl_i
            if legs and mat=='Skin' and y < legs_y:
                use_sl=SLOT_I['dark' if y < shoes_y else legs]
            if 0<=ni<len(norms): nx,ny,nz=norms[ni]
            else: nx,ny,nz=0,1,0
            k=(round(x,4),round(y,4),round(z,4),round(nx,3),round(ny,3),round(nz,3),use_sl)
            if k not in key_to_i:
                key_to_i[k]=len(pos)//3
                pos.extend((x,y,z)); nrm.extend((nx,ny,nz)); slot.append(use_sl)
            tri.append(key_to_i[k])
        idx.extend(tri)
    tris=len(idx)//3
    h=max(pos[1::3]) if pos else 0
    print(f'  {name}: {len(slot)} verts, {tris} tris, height {h:.3f} m, dropped {tuple(drop)}')
    if unknown: print('    unknown mats', unknown)
    # quantize
    qpos=[int(max(-32767,min(32767,round(v*1000)))) for v in pos]
    qn=[]
    for i in range(0,len(nrm),3):
        nx,ny,nz=nrm[i:i+3]
        qn.extend([int(max(-127,min(127,round(nx*127)))),
                   int(max(-127,min(127,round(ny*127)))),
                   int(max(-127,min(127,round(nz*127))))])
    return {'name':name,'source':obj_name,'tris':tris,'height':round(h,3),
            'pos':qpos,'norm':qn,'slot':slot,'index':idx}

def main():
    os.makedirs(OUT, exist_ok=True)
    print('Baking people kit from', SRC, 'target', TARGET, 'tris')
    kit={'license':'CC0-1.0',
         'attribution':'Ultimate Animated Character Pack (November 2019) by Quaternius, CC0 1.0 Universal. https://quaternius.com/packs/ultimatedanimatedcharacter.html',
         'slots':['skin','eye','iris','hair','cloth','trim','dark','white'],
         'templates':{}}
    # Period silhouettes: colonial men and soldiers use the pirate coat + tricorn
    # (bandana and scabbard dropped) so 1775 regulars are not in Victorian top hats
    # and 17th/18th-c townsmen are not in baseball caps. Colonial women drop the
    # top hat. Native figures stay on the bare Worker / OldClassy bodies.
    specs=[
        ('woman','OldClassy_Female.obj', dict(drop=('Hat',), target_h=1.58)),
        ('womanBare','OldClassy_Female.obj', dict(drop=('Hat',), target_h=1.58)),
        ('man','Pirate_Male.obj', dict(drop=('Red', 'Brown'), target_h=1.66, legs='dark')),
        ('manBare','Worker_Male.obj', dict(drop=('Hat',), target_h=1.66)),
        ('soldier','Pirate_Male.obj', dict(drop=('Red', 'Brown'), target_h=1.70, legs='white')),
        ('sailor','Pirate_Male.obj', dict(target_h=1.66)),
        ('child','Worker_Female.obj', dict(drop=('Hat',), target_h=1.18)),
    ]
    for name,obj,kw in specs:
        kit['templates'][name]=bake(name,obj,**kw)
    path=os.path.join(OUT,'kit.json')
    with open(path,'w') as f: json.dump(kit,f,separators=(',',':'))
    man={'license':kit['license'],'attribution':kit['attribution'],
         'templates':{t:{'tris':v['tris'],'height':v['height'],'source':v['source']} for t,v in kit['templates'].items()}}
    with open(os.path.join(OUT,'manifest.json'),'w') as f: json.dump(man,f,indent=2)
    print('wrote', path, 'bytes', os.path.getsize(path))
    print(json.dumps(man, indent=2))

if __name__=='__main__':
    main()
