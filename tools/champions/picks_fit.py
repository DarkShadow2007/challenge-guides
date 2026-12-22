# Fits the pick weights (PKW in champ.js, same order as pkFeat) on picks.js output: python3 picks_fit.py out*.json
import json,sys,numpy as np
R=[r for f in sys.argv[1:] for r in json.load(open(f))]
F='mu cov cov2 muL tw twL tr*slow trL*slow tr fo foL im imL rd rdL sc scL dis disL slow slowL sp spL sash sashL choiceL mg mgL spd spdL wx wxL ter terL hh'.split()
h=np.array([r[0] for r in R]); y=np.array([r[1] for r in R]); X=np.array([np.array(r[2])-np.array(r[3]) for r in R]); assert X.shape[1]==len(F)
def fit(X,y,l=20):
    w=np.zeros(X.shape[1])
    for _ in range(30):
        p=1/(1+np.exp(-X@w)); g=X.T@(y-p)-l*w; H=(X*(p*(1-p))[:,None]).T@X+l*np.eye(len(w)); d=np.linalg.solve(H,g); w+=d
        if abs(d).max()<1e-6: break
    return w,np.sqrt(np.diag(np.linalg.inv(H)))
def ll(X,y,w): p=1/(1+np.exp(-X@w)); return -np.mean(y*np.log(p)+(1-y)*np.log(1-p)),np.mean((p>.5)==y)
print(len(y)); 
for a in (0,1):
    tr,te=h==a,h!=a; w,_=fit(X[tr],y[tr]); w0,_=fit(X[tr][:,:1],y[tr]); print('held-out teams: matchup only',ll(X[te][:,:1],y[te],w0),'full',ll(X[te],y[te],w))
w,s=fit(X,y)
for n,a,b in zip(F,w,s): print(f'{n:9}{a:7.2f} ±{b:.2f}',end='  ')
print('\nPKW =',[round(float(x),2) for x in w])
