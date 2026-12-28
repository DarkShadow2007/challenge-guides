"""trainers_sb.py <folder with saved pages> : every trainer on Serebii's place pages -> trainers/<game>.json
Pages: www.serebii.net/pokearth/<region>/[<generation>/]<place>.shtml, saved as pokearth_<region>_[<generation>_]<place>.shtml (slowly, one at a time: crawl_sb.py).
One line per trainer: [place (as in the address), part of the place, "Class Name", note, double battle, [[number, form in the picture, name, level, moves, item, ability] ...], m/f if the class has both]. route.js puts them into the games."""
import re,sys,os,json
from html import unescape
T=lambda x:re.sub(r'\s+',' ',unescape(re.sub(r'<[^>]*>',' ',x))).strip()
def cells(row): return [m.group(1) for m in re.finditer(r'<td([^>]*>.*?)(?=<td[ >]|$)',row,re.S)]
def parse(s):
    s=re.sub(r'<table>\s*<tr>\s*<td>.*?</table>',lambda m:''.join('{'+x+'}' for x in re.findall(r'title="([^"]+)"',m.group(0))) if 'itemdex' in m.group(0) or '<td></td>' in m.group(0) else m.group(0),s,flags=re.S)
    out=[];sec='';head=''
    for m in re.finditer(r'<a name="([^"]*)"[^>]*>(.*?)</a>|<table class="trainer">(.*?)</table>|<(?:b|u|h[1-4]|font)[^>]*>\s*(?:<[bu]>\s*)*([^<>]{3,60})<',s,re.S|re.I):
        if m.group(1) is not None:
            if 'trainers' in m.group(1): sec=m.group(1)
            t=T(m.group(2)); head=t or head; continue
        if m.group(3) is None: continue
        rows=re.split(r'<tr[^>]*>',m.group(3))[1:]
        t={'sec':sec,'head':head,'n':None,'p':[]}
        pic=re.search(r'/pokearth/trainers/([^"]+)\.(png|gif)',m.group(3)); t['pic']=pic and pic.group(1)
        c0=cells(rows[0])[1:] if rows else []
        for c in c0:
            d=re.search(r'/(\d{3,4})(-[a-z0-9]+)?\.(?:png|gif|jpg)',c) or re.search(r'dex[^/"]*/(\d{3,4})()\.shtml',c)
            t['p'].append({'d':int(d.group(1)) if d else 0,'f':(d.group(2) or '') if d else ''})
        for r in rows[1:]:
            C=cells(r)
            if not C: continue
            if t['n'] is None: 
                t['n']=T('<td'+C[0]); 
                for q,c in zip(t['p'],C[1:]): x=T('<td'+c); q['n']=re.sub(r'\s*[♀♂]$','',x) if x[:7]!='Nidoran' else x; q['g']='F' if x.endswith('♀') else 'M' if x.endswith('♂') else ''
                continue
            if 'Battle Type' in C[0]:
                b=re.search(r'Battle Type</b>\s*:?(?:<br ?/?>)?\s*([^<]*)',C[0]); t['b']=b.group(1).strip() if b else ''
                it=re.search(r'Items</b>(.*)',C[0],re.S); t['it']=T(it.group(1)) if it else ''
            lv=[c for c in C if 'class="level"' in c]
            if lv:
                for q,c in zip(t['p'],lv): x=re.search(r'(\d+)',T('<td'+c)); q['lv']=int(x.group(1)) if x else 0
                continue
            if 'Attacks' in r:
                A=[c for c in C if 'Attacks' in c]
                for q,c in zip(t['p'],A): q['m']=[T(a) for a in re.findall(r'attackdex[^>]*>(.*?)</a>',c,re.S) if T(a)]
            elif 'Hold Item' in r:
                A=[c for c in C if 'Hold Item' in c]
                for q,c in zip(t['p'],A): x=T('<td'+c).split(':',1)[-1].strip(); q['i']='' if x in('No Item','') else x
            elif 'abilitydex' in r:
                A=[c for c in C if 'type/' in c or 'abilitydex' in c]
                for q,c in zip(t['p'],A): a=re.search(r'abilitydex/[^>]*>(.*?)</a>',c,re.S); q['a']=T(a.group(1)) if a else ''
            elif '<i>' in r: t['note']=T('<td'+C[0])
        out.append(t)
    return out
GAME={('kanto/1st','rb'):'rb',('kanto/1st','y'):'yellow',('kanto/2nd',''):'gs',('kanto/2nd','y'):'crystal',('johto/2nd',''):'gs',('johto/2nd','y'):'crystal',('johto/2nd','c'):'crystal',('kanto/2nd','c'):'crystal',
 ('hoenn/3rd','rs'):'rs',('hoenn/3rd','em'):'emerald',('hoenn','em'):'emerald',('sinnoh/4th','dp'):'dp',('sinnoh/4th','pt'):'platinum',('unova','bw'):'bw',('unova','bw2'):'b2w2'}
PIC={'frlg':'frlg','hgss':'hgss','oras':'oras','rse':'emerald','dp':'dp','pt':'platinum'}
REG={'alola':'sm','galar':'swsh','kanto':'lgpe','sinnoh':'bdsp','paldea':'sv','kitakami':'sv','blueberryacademy':'sv','lumiosecity':'za','kalos':'xy','unova':'bw','hoenn':'oras','johto':'hgss','kanto/3rd':'frlg','kanto/4th':'hgss'}
# classes with a man's and a woman's picture: the numbers of the women's pictures (looked at once), so that the guide shows the right one
WO={'gsc':[11,65,45],'frlg':[14,43,45],'hgss':[25,21,43],'dp':[25,54,13,17,40,50,56,43,45],'pt':[25,54,13,17,40,50,56,43,45],'oras':[3,26,57,59,62,71,77,87],'rse':[17,25,55,58,60,68,75,79,91],'unova':[49,28,48,91,18,25,60,14,36,5,46,85,71],'kalos':[48,23,13,34,53,4,9,100,7,87,46,19,26,80],'rby':[23]}
TWOS=re.compile(r"^(Jr\. Trainer|Cool ?[Tt]rainer|Ace Trainer|Swimmer|Pok.*[Ff]an|Pok.* Ranger|PKMN Ranger|PKMN Breeder|Psychic|Cyclist|Pok.* Breeder|Skier|Tuber|Expert|School ?[Kk]id|Backpacker|Clerk|Preschooler|Scientist|Veteran|Artist|Rising Star|Roller Skater|Sky Trainer|Tourist)\b")
def sex(g,n,pic):
    if '\u2640' in n or re.search(r' F ',n): return 'f'
    if '\u2642' in n or re.search(r' M ',n): return 'm'
    m=re.match(r'(\w+)/(\d+)$',pic or ''); r=g.split('/')[0]
    if not m or not TWOS.match(n): return ''
    k=r if r in ('unova','kalos') else m.group(1)
    return '' if k not in WO else 'f' if int(m.group(2)) in WO[k] else 'm'
def game(g,sec,pic):
    x=re.sub('^trainers-?','',sec)
    if (g,x) in GAME: return GAME[g,x],''
    y=re.match(r"(.*)-(rb|y|c|rs|em|dp|pt|bw2?)$",x)
    if y and (g,y.group(2)) in GAME: return GAME[g,y.group(2)],y.group(1)
    if x.startswith('usum'): return 'usum',x[4:]
    a=(pic or '').split('/')[0]
    if g=='unova': return ('b2w2' if a=='bw2' or 'bw2' in x else 'bw'),x
    if a in PIC: return PIC[a],x
    return REG.get(g,'?'+g),x[2:] if x.startswith('sm') else x
if __name__=='__main__':
    D=sys.argv[1];O={};un={}
    for f in sorted(os.listdir(D)):
        if not f.endswith('.shtml') or 'index' in f: continue
        b=open(os.path.join(D,f),'rb').read()
        try: h=b.decode('utf8')
        except UnicodeDecodeError: h=b.decode('cp1252','replace')
        q=f[9:-6].split('_');g=q[0]+('/'+q[1] if len(q)>2 and re.match(r'\d',q[1]) else '')
        for t in parse(h):
            gm,part=game(g,t['sec'],t['pic'])
            if not t['p'] or not t['n']: continue
            if gm[0]=='?': un[gm]=un.get(gm,0)+1; continue
            O.setdefault(gm,[]).append([q[-1],part,re.sub('PKMN|Pkmn|Pokemon','Pok\u00e9mon',t['n']),t.get('note') or '',1 if 'ouble' in t.get('b','') else 0,[[x['d'],x['f'],x.get('n',''),x.get('lv',0),x.get('m',[]),x.get('i',''),x.get('a','')] for x in t['p']],sex(g,t['n'],t['pic'])])
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'trainers');os.makedirs(out,exist_ok=True)
    for k,v in O.items():
        open(os.path.join(out,k+'.json'),'w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in v)+'\n]\n'); print(k,len(v),len({x[0] for x in v}),'places')
    print('not placed',un)
