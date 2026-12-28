import sys; from st import *
V=dict(diamond=((.010,.010,.013),(.30,.31,.36)),gold=((.20,.145,.095),(.62,.52,.42)),deco=((.004,.026,.018),(.08,.34,.25)),gems=((.045,.004,.012),(.55,.10,.16)),pearl=((.042,.058,.080),(.34,.44,.55)),bold=((.115,.030,.014),(.62,.27,.16)))
I=dict(solitaire=("diamond",ring_solitaire,"r"),earrings=("diamond",earrings,"f"),necklace=("diamond",lambda: necklace(w=4.4,h=4.9),"n"),bracelet=("diamond",bracelet,"b"),hoops=("gold",hoops,"h"),deco=("deco",ring_deco,"r"),ruby=("gems",ring_ruby,"r"),pearls=("pearl",pearls,"b"),curb=("bold",curb,"b"))
n,SP,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fam,fn,k=I[n]; reset(); setup(); velvet("v",*V[fam])
slot=(lambda X,Y,Z: Z-.45*np.exp(-(np.abs(Y)/.17)**4)*np.clip((1.15-np.abs(X))/.15,0,1)) if k=="r" else None
cloth("v",S=30 if k!="h" else 70,amp=.05 if k!="r" else .1,hole=slot); b=set(bpy.context.scene.objects); fn()
if k=="r": shift(b,Matrix.Translation((0,0,.62)))
C=dict(r=((2.6,-6.2,5.6),(0,-.1,1.3),80,(0,-.4,1.95)),f=((1.4,-5.6,8.2),(0,.12,.1),74,(0,-.3,.3)),n=((1.6,-7.6,10.5),(0,1.75,0),66,(0,-.5,.4)),b=((2.2,-8.8,8.8),(0,-.1,.2),64,(0,-1.9,.3)),h=((1.8,-9.8,6.6),(0,0,.9),68,(0,-.5,1)))[k]
lights(2.6,(0,0,.6),1.0); scene(S,S,SP,C[0],C[1],C[2],7,C[3],dn="nodn" not in sys.argv); studio(float(sys.argv[4]),sc=float(sys.argv[5])); shoot(f"out/p_{n}.png")
