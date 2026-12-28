# crawl_sb.py <folder> <region ...>: saves Serebii's place pages for trainers_sb.py, one at a time with a pause; follows the other generations of a page (kanto johto hoenn sinnoh unova kalos alola galar paldea kitakami lumiosecity; about 30 minutes for all)
import re,os,sys,time,subprocess
D=sys.argv[1]+'/p/';H='https://www.serebii.net'
def get(u):
    f=D+u.strip('/').replace('/','_')
    if not os.path.exists(f):
        r=subprocess.run(['curl','-s','-m','40','-A','Mozilla/5.0','-w','%{http_code}','-o',f,H+u],capture_output=True,text=True);time.sleep(1.1)
        if r.stdout!='200': open(D+'../bad.txt','a').write(r.stdout+' '+u+'\n'); os.path.exists(f) and os.replace(f,f+'.bad'); return ''
    return open(f,encoding='latin1').read()
seen=set();Q=[]
def add(u):
    u=u.split('#')[0]
    if u in seen or not re.match(r"^/pokearth/(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|kitakami|blueberryacademy|lumiosecity)/([1-4](st|nd|rd|th)/)?[^/]+\.shtml$",u) or 'index' in u: return
    seen.add(u);Q.append(u)
for r in sys.argv[2:]:
    s=get(f'/pokearth/{r}/index.shtml')
    for m in re.findall(r'(?:value|href)="(/pokearth/[^"]+)"',s): 
        if m.startswith(f'/pokearth/{r}/'): add(m)
n=0
while Q:
    u=Q.pop(0);s=get(u);n+=1
    for m in re.findall(r'(?:value|href)="(/pokearth/[^"]+)"',s): add(m)
    if n%50==0: print(n,len(Q),flush=True)
print('done',n)
