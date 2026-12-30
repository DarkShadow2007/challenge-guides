# puts the voice and a small tune (made here, no samples) together, and writes when each scene starts
import numpy as np,json,os,re
D=os.environ['OUT']+'/';SR=44100
TX=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/lines.json'));NL=len(TX)
L=[np.fromfile(D+f'l{i}.f32',dtype='<f4') for i in range(NL)]
def trim(x):
    k=np.where(np.abs(x)>.01)[0];return x[max(0,k[0]-1500):k[-1]+4000]
L=[trim(x) for x in L];st=[];t=0
for i,x in enumerate(L):
    st.append(round(t,3));t+= (.55 if i else .6)+len(x)/SR+.35
END=t+1.1;N=int(END*SR);v=np.zeros(N)
for a,x,i in zip(st,L,range(NL)):
    o=int((a+(.55 if i else .6))*SR);v[o:o+len(x)]+=x*.89/max(abs(x).max(),1e-6)
# when the voice goes on after each comma, full stop or question mark of a line = its longest pauses (seconds from the start of its scene): what is shown keeps to what is said
gap=[]
for x,i in zip(L,range(NL)):
    e=np.convolve(np.abs(x),np.ones(882)/882,'same')>.012;g=[];k=0
    while k<len(e):
        if e[k]: k+=1;continue
        j=k
        while j<len(e) and not e[j]: j+=1
        if j<len(e)-.35*SR and k and j-k>.07*SR: g.append((j-k,round((.55 if i else .6)+j/SR,2)))
        k=j
    gap.append(sorted(b for a,b in sorted(g,reverse=True)[:len(re.findall(r'[,.?](?= )',TX[i]))]))
# own little tune: soft plucks, C Am F G
m=np.zeros(N+SR*3);bpm=92;b=60/bpm/2;ch=[[48,60,64,67,72,76],[45,57,60,64,69,72],[41,57,60,65,69,72],[43,55,59,62,67,74]];pt=[1,3,2,4,3,5,4,2]
k=0
while k*b<END-1.6:
    c=ch[(k//8)%4];n=c[pt[k%8]]
    for note,vol,dec in [(n,.16,3.2)]+([(c[0],.3,1.3)] if k%8 in(0,5) else []):
        f=440*2**((note-69)/12);tt=np.arange(int(SR*1.8))/SR;w=(np.sin(2*np.pi*f*tt)+.28*np.sin(4*np.pi*f*tt)+.09*np.sin(6*np.pi*f*tt))*np.exp(-tt*dec)*np.minimum(1,tt/.008);o=int(k*b*SR);m[o:o+len(w)]+=w*vol
    k+=1
m=m[:N];e=np.convolve(np.abs(v),np.ones(8820)/8820,'same');m*=.62*(1-.62*np.minimum(1,e/.05));m*=np.minimum(1,(N-np.arange(N))/SR/1.5)
x=v*.86+m;x/=max(1,np.abs(x).max()/.97)
(x*32767).astype('<i2').tofile(D+'a.s16');json.dump({'st':st,'end':END,'gap':gap},open(D+'plan.json','w'));print(st,END,gap,np.abs(m).max())
