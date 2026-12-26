#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Figma 프레임과 실제 화면을 값으로 비교한다(SKILL.md ⑥ "값으로 잰다").

  parity.py spec <node> --out <dir>    # 프레임의 글자 · 상자 · 아이콘 값 → <dir>/figma-<node>.json
  (parity_dump.mjs로 화면 값을 <dir>/screen-<node>.json에 받은 뒤)
  parity.py diff <node> --out <dir>    # 차이 목록. 심각도 3 글자 크기·굵기 · 2 눈에 보임 · 1 작음

차이 목록은 후보다. 판정은 두 그림을 보고 사람이 한다 — 예시 데이터(이름 · 숫자)가 달라서 나온 줄, 접힌 자리, 반응형 폭 때문에 나온 줄은 뺀다.
2026-12-26 전수조사(Ready 프레임 532개 → 고칠 것 257건)에 쓴 도구를 옮겨 왔다.
"""
import argparse
import json
import os
import re
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import figma_nodes as F  # noqa: E402


def col(ps):
    ps=[p for p in ps or [] if p.get('visible',True)]
    if not ps: return None
    p=ps[-1]
    if 'color' not in p: return p['type'].lower()
    c=p['color']; a=round(c.get('a',1)*p.get('opacity',1),2)
    h='#%02x%02x%02x'%tuple(round(c[k]*255) for k in 'rgb')
    return h if a==1 else f'{h}/{a}'
def effective(n):
    """글자에 실제로 걸린 (스타일, 채움, 스타일 id, 글자마다 다른 속성 이름들).

    Figma는 글자 상자의 기본 스타일(`style`)과 글자마다 덮어쓴 스타일(`characterStyleOverrides` → `styleOverrideTable`)을
    따로 준다. 상자 기본값만 읽으면 화면에 보이는 값과 다르다(2026-12-26 PC 대시보드 공연명 — 상자 28, 글자 24).
    가장 많은 글자에 걸린 값을 돌려주고, 글자마다 다른 속성은 이름으로 알려 비교에서 뺀다.
    """
    base=n['style']; table=n.get('styleOverrideTable') or {}; chars=n.get('characters','')
    ids=(n.get('characterStyleOverrides') or [])+[0]*len(chars)
    ids=[i for i,c in zip(ids,chars) if c.strip()]
    def run(i):
        o=table.get(str(i),{}) if i else {}
        return {**base,**o},o.get('fills') or n.get('fills'),o.get('inheritTextStyleId') or (n.get('styles') or {}).get('text')
    look=lambda r:dict(font=r[0].get('fontFamily'),size=r[0].get('fontSize'),weight=r[0].get('fontWeight'),lh=round(r[0].get('lineHeightPx',0),1),color=col(r[1]))
    looks=[look(run(i)) for i in set(ids)]
    return (*run(max(set(ids),key=ids.count)),[k for k in looks[0] if len({l[k] for l in looks})>1])
def ext(root,styles,comps,sets):
    o=root['absoluteBoundingBox']; R=dict(id=root['id'],name=root['name'],w=o['width'],h=o['height'],texts=[],boxes=[],assets=[])
    def pos(n):
        b=n.get('absoluteBoundingBox') or n.get('absoluteRenderBounds')
        return b and dict(x=round(b['x']-o['x'],1),y=round(b['y']-o['y'],1),w=round(b['width'],1),h=round(b['height'],1))
    VEC={'VECTOR','BOOLEAN_OPERATION','ELLIPSE','STAR','POLYGON','LINE'}
    def allvec(n):
        cs=[c for c in n.get('children',[]) if c.get('visible',True)]
        return n['type'] in VEC or (cs and all(allvec(c) for c in cs))
    def walk(n,path,op):
        if n.get('visible',True) is False or n.get('opacity',1)==0: return
        p=pos(n); t=n['type']
        if p is None: return
        base=dict(id=n['id'],name=n['name'],**p)
        if t=='TEXT':
            ch=n.get('characters','')
            if ch.strip():
                s,fills,sid,mixed=effective(n)
                R['texts'].append(dict(base,text=ch,font=s.get('fontFamily'),size=s['fontSize'],weight=s['fontWeight'],lh=round(s.get('lineHeightPx',0),1),ls=round(s.get('letterSpacing',0),2),color=col(fills),align=s.get('textAlignHorizontal'),style=styles.get(sid,{}).get('name'),mixed=mixed,path=path[-4:]))
            return
        img=any(f.get('type')=='IMAGE' and f.get('visible',True) for f in n.get('fills') or [])
        if n is not root and (img or (allvec(n) and p['w']<=400 and p['h']<=400)):
            c=comps.get(n.get('componentId'),{}); st=sets.get(c.get('componentSetId'),{})
            R['assets'].append(dict(base,kind='image' if img else 'vector',component=(st.get('name') or '')+'/'+c['name'] if c else None,color=None if img else col(next(iter(leaf(n)),{}).get('fills')) ))
            if not img: return
        if t not in VEC and n is not root and (col(n.get('fills')) or col(n.get('strokes')) or t=='INSTANCE'):
            c=comps.get(n.get('componentId'),{}); st=sets.get(c.get('componentSetId'),{})
            R['boxes'].append(dict(base,fill=col(n.get('fills')),stroke=col(n.get('strokes')),sw=n.get('strokeWeight') if col(n.get('strokes')) else 0,r=n.get('cornerRadius',n.get('rectangleCornerRadii',0)),pad=[n.get('padding'+k,0) for k in('Top','Right','Bottom','Left')],gap=n.get('itemSpacing',0),component=((st.get('name') or '')+'/'+c['name']) if c else None))
        for c in n.get('children',[]): walk(c,path+[n['name']],op)
    def leaf(n):
        if n['type'] in VEC: return [n]
        return [x for c in n.get('children',[]) if c.get('visible',True) for x in leaf(c)]
    walk(root,[],1); return R


def spec(node, out, file):
    d = F.get(f"/files/{F.FILES[file]}/nodes?ids={urllib.parse.quote(node)}")['nodes'].get(node)
    if not d:
        sys.exit(f'노드를 찾지 못했다: {node}')
    r = ext(d['document'], d['styles'], d['components'], d['componentSets'])
    path = f"{out}/figma-{node.replace(':', '-')}.json"
    json.dump(r, open(path, 'w'), ensure_ascii=False, indent=1)
    print(f"{path} — {r['name']} {r['w']}×{r['h']} · 글자 {len(r['texts'])} · 상자 {len(r['boxes'])} · 에셋 {len(r['assets'])}")


def diff(node, D):
    nid = node.replace(':', '-')
    S = json.load(open(f'{D}/figma-{nid}.json'))
    I = json.load(open(f'{D}/screen-{nid}.json'))
    norm=lambda s:re.sub(r'[\s​]+','',s)
    shape=lambda s:re.sub(r'[0-9]','0',norm(s))
    cy=lambda a:a['y']+a['h']/2
    E=[dict(t,i=i) for i,t in enumerate(I['texts'])]; used=set(); pairs=[]; miss=[]
    off=0
    def cand(t,key):
        c=[e for e in E if e['i'] not in used and key(e['text'])==key(t['text'])]
        return min(c,key=lambda e:abs(cy(e)-cy(t)-off)+abs(e['x']-t['x'])*.5) if c else None
    T=sorted(S['texts'],key=lambda t:(t['y'],t['x'])); left=[]
    for t in T:
        e=cand(t,norm)
        if e: used.add(e['i']); pairs.append((t,e,'같은 문구')); off=cy(e)-cy(t)
        else: left.append(t)
    anchors=sorted(((cy(t),cy(e)-cy(t)) for t,e,_ in pairs))
    def near(y):
        return min(anchors,key=lambda a:abs(a[0]-y))[1] if anchors else 0
    for t in left:
        o=near(cy(t)); c=[e for e in E if e['i'] not in used and shape(e['text'])==shape(t['text']) and abs(cy(e)-cy(t)-o)<200]
        how='숫자만 다름'
        if not c: c=[e for e in E if e['i'] not in used and abs(cy(e)-cy(t)-o)<=14 and abs(e['x']-t['x'])<=30]; how='같은 자리, 문구 다름'
        if c:
            e=min(c,key=lambda e:abs(cy(e)-cy(t)-o)+abs(e['x']-t['x'])); used.add(e['i']); pairs.append((t,e,how))
        else: miss.append(t)
    pairs.sort(key=lambda p:(cy(p[0]),p[0]['x']))
    def inside(b,t,pad=1): return b['x']<=t['x']+pad and b['y']<=t['y']+pad+4 and b['x']+b['w']>=t['x']+(t['w'] or 0)-pad and b['y']+b['h']>=t['y']+t['h']-pad-4
    def enc(bs,t,W):
        c=[b for b in bs if inside(b,t) and not(b['w']>=W and b['h']>900)]
        c=[b for b in c if b.get('fill') or b.get('stroke')]
        return min(c,key=lambda b:b['w']*b['h']) if c else None
    out=[]; prev=None
    def add(kind,sev,what,f,i,t=None,e=None): out.append(dict(kind=kind,sev=sev,what=what,figma=f,impl=i,y=t and t['y'],node=t and t.get('id'),sel=e and e.get('sel')))
    seenbox=set()
    for t,e,how in pairs:
        q=t['text'].strip().replace('\n',' ')[:28]
        if how=='같은 자리, 문구 다름': add('문구',2,q,t['text'],e['text'],t,e)
        mixed=t['mixed']
        if 'size' not in mixed and abs(t['size']-e['size'])>.4: add('타이포',3,q+' 글자 크기',t['size'],e['size'],t,e)
        if 'weight' not in mixed and 'font' not in mixed and t['weight']!=e['weight']: add('타이포',3,q+' 굵기',t['weight'],e['weight'],t,e)
        if 'lh' not in mixed and e['lh'] and t['lh'] and abs(t['lh']-e['lh'])>1 : add('타이포',1 if t['h']<t['lh']*1.6 else 2,q+' 행간',t['lh'],e['lh'],t,e)
        if 'color' not in mixed and t['color']!=e['color']: add('색',2,q+' 글자 색',t['color'],e['color'],t,e)
        if t['align']=='LEFT' and abs(t['x']-e['x'])>2: add('위치',1,q+' 왼쪽',t['x'],e['x'],t,e)
        if prev and abs(prev[0]['x']-t['x'])<S['w']*.6:
            a=cy(t)-cy(prev[0]); b=cy(e)-cy(prev[1])
            if abs(a-b)>2 and a>4: add('간격',2 if abs(a-b)>=4 else 1,f"「{prev[0]['text'].strip()[:14]}」→「{q[:14]}」 세로 거리",round(a,1),round(b,1),t,e)
        prev=(t,e)
        fb,ib=enc(S['boxes'],t,S['w']),enc(I['boxes'],e,I['w'])
        if fb and ib and fb['id'] not in seenbox and fb['w']<S['w']*.98:
            seenbox.add(fb['id']); n=f"「{q[:16]}」 상자({fb['name'][:20]})"
            for k,l,tol in(('w','폭',3),('h','높이',2)):
                if abs(fb[k]-ib[k])>tol: add('크기',2 if abs(fb[k]-ib[k])>=4 else 1,n+' '+l,fb[k],ib[k],t,e)
            fr=fb['r'] if isinstance(fb['r'],(int,float)) else fb['r'][0]
            if abs(min(fr,fb['h']/2)-min(ib['r'],ib['h']/2))>1: add('모서리',2,n,fr,ib['r'],t,e)
            if fb['fill']!=ib['fill'] and (fb['fill'] or ib['fill']): add('색',2,n+' 채움',fb['fill'],ib['fill'],t,e)
            if (fb['stroke'] if fb['sw'] else None)!=ib['stroke']: add('색',1,n+' 테두리',fb['stroke'],ib['stroke'],t,e)
        elif bool(fb)!=bool(ib) and fb and fb['w']<S['w']*.98 and fb['id'] not in seenbox:
            seenbox.add(fb['id']); add('상자 없음',2,f"「{q[:16]}」을 감싼 상자({fb['name'][:20]})",f"{fb['w']}×{fb['h']} {fb['fill']}",None,t,e)
    # 에셋: 가장 가까운 앵커 글자로 보정한 자리에서 찾는다
    ua=set()
    for a in sorted(S['assets'],key=lambda a:a['y']):
        if a['w']<4 or a['h']<4: continue
        o=near(cy(a)); c=[(abs(x['x']+x['w']/2-a['x']-a['w']/2)+abs(cy(x)-cy(a)-o),k) for k,x in enumerate(I['assets']) if k not in ua]
        c=[z for z in c if z[0]<max(24,a['w']*.4)]
        if not c: add('에셋',2,f"{a['component'] or a['name']} ({a['kind']}) 짝 없음",f"{a['w']}×{a['h']}",None,a); continue
        k=min(c)[1]; ua.add(k); x=I['assets'][k]
        if a['component'] is None and a['kind']=='vector' : pass
        if abs(a['w']-x['w'])>3 or abs(a['h']-x['h'])>3: add('에셋',2,f"{a['component'] or a['name']} 크기",f"{a['w']}×{a['h']}",f"{x['w']}×{x['h']}",a,x)
    for k,x in enumerate(I['assets']):
        if k not in ua: add('에셋',1,'화면에만 있음 '+(x['name'] or x['src'] or x['sel'][-40:]),None,f"{x['w']}×{x['h']} @{x['x']},{x['y']}",None,x)
    for t in miss: add('문구',2,'Figma에만 있음',t['text'],None,t)
    for e in E:
        if e['i'] not in used: add('문구',1,'화면에만 있음',None,e['text'],None,e)
    json.dump(out, open(f'{D}/diff-{nid}.json', 'w'), ensure_ascii=False, indent=1)
    print(f"# {S['name']} {S['id']} Figma {S['w']}×{S['h']} · 화면 {I['w']}×{I['docH']} · 글자 짝 {len(pairs)}/{len(T)} · 차이 {len(out)}")
    for x in sorted(out, key=lambda x: -x['sev']):
        print(f"[{x['sev']}] {x['kind']} | {x['what']} | Figma {x['figma']!r} | 화면 {x['impl']!r} | {x['node'] or ''} {(x['sel'] or '')[-70:]}")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('cmd', choices=['spec', 'diff'])
    a.add_argument('node')
    a.add_argument('--out', required=True)
    a.add_argument('--file', default='gui', choices=['gui', 'wire', 'ds'])
    v = a.parse_args()
    node = v.node.replace('-', ':')
    os.makedirs(v.out, exist_ok=True)
    spec(node, v.out, v.file) if v.cmd == 'spec' else diff(node, v.out)


if __name__ == '__main__':
    main()
