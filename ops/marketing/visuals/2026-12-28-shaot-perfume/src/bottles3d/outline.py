# outlines of the five bottles in picture px, from the measured shapes (project with the shared camera)
import numpy as np
P=lambda x,z,s,y=-1.5: (651+2914*x*s/(47+y*s),1207-2914*(z*s-9.5)/(47+y*s))
def sym(R,s,y): L=[P(-x,z,s,y) for x,z in R]; return [P(x,z,s,y) for x,z in R]+L[::-1]
t=np.linspace(0,1.5,9)
O=[(1.12,-1.8,[(2.4,0),(3.3,.6),(3.3,6.7),(1.95,7.4),(1.63,7.5),(1.63,8.75),(1.86,8.8),(1.86,10.9)]),
(1.0,-1.3,[(3.55,0),(3.6,8.2),(3.1,8.8),(1.2,8.85),(1.2,9.8),(1.45,10),(1.3,10.35),(1.8,10.4),(2.3,10.9),(2.3,12.1),(1.8,12.7)]),
(.90,-1.7,[(3.4,0),(3.5,.4),(3.5,7.9)]+[(1.12+2.4*np.cos(a),7.9+2.2*np.sin(a)) for a in t]+[(1.2,10.9),(1.12,11),(1.12,14)]+[(1.12*np.cos(a),14.05+.95*np.sin(a)) for a in t]),
(.92,-2.,[(2.7,0),(3.03,.4),(3.03,9.6),(2.7,9.95),(1.78,10),(1.78,13.95)]),
(.90,-1.6,[(4.1,0),(4.15,.6),(3.9,.85),(3.9,9.05),(3.3,9.42),(2.16,9.95),(1.6,10.4),(1.25,11),(1.25,11.4),(1.5,14.4),(1.3,14.9)])]
A='/home/user/eccomerce-il/ops/marketing/visuals/2026-12-28-shaot-perfume/src/app.js'; s=open(A).read(); assert '/*SH*/' in s
out='\n'+''.join('  (g) => poly(g, ['+', '.join(f'[{x:.0f}, {y:.0f}]' for x,y in sym(R,sc,y0))+']),\n' for sc,y0,R in O)
for sc,y0,R in O: print(round(min(p[1] for p in sym(R,sc,y0))/2312,3))
open(A,'w').write(s.replace('/*SH*/',out))
