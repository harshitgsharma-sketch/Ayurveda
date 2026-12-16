import random, itertools, math, statistics as st
def rtest(blocks, labels):
    n=len(blocks); k=labels.count('B')
    obs=st.mean([b for b,l in zip(blocks,labels) if l=='B'])-st.mean([b for b,l in zip(blocks,labels) if l=='A'])
    cnt=tot=0
    for idx in itertools.combinations(range(n),k):
        s=set(idx); e=st.mean([blocks[i] for i in s])-st.mean([blocks[i] for i in range(n) if i not in s])
        tot+=1; cnt+= abs(e)>=abs(obs)-1e-12
    return obs,cnt/tot
def sim(nblocks, bdays, wash, eff, sd=1.5, rho=0.4, nsim=400):
    hits=0
    for _ in range(nsim):
        lab=['A']*(nblocks//2)+['B']*(nblocks//2); random.shuffle(lab)
        y=[];prev=0
        for l in lab:
            for d in range(bdays):
                prev=rho*prev+math.sqrt(1-rho**2)*random.gauss(0,sd)
                y.append((eff if l=='B' else 0)+prev)
        blocks=[st.mean(y[i*bdays+wash:(i+1)*bdays]) for i in range(nblocks)]
        hits+= rtest(blocks,lab)[1]<0.05
    return hits/nsim
random.seed(1)
for nb,bd,w,e in [(8,4,1,1.0),(8,4,1,1.5),(10,3,0,1.0),(14,1,0,1.0),(14,1,0,1.5),(6,7,2,1.0),(12,4,1,1.0)]:
    print("blocks=%d x %dd washout=%d effect=%.1f SD=1.5 rho=0.4 -> power %.2f"%(nb,bd,w,e,sim(nb,bd,w,e)))
