a=open('app.js').read().split('\n')
def seg(start,end):
    i=next(k for k,l in enumerate(a) if l.startswith(start)); j=next(k for k,l in enumerate(a) if k>i and l.startswith(end)); return '\n'.join(a[i:j])
s={}
cars=seg('const CARS','let cur'); lines=[l for l in a]
helpers=seg('const soft','/* one place'); hang=seg('const mirror','function park'); park=seg('function park','const thrifty'); surf=''
def r(t,x,y):
    assert x in t,x[:80]; return t.replace(x,y)
park=r(park,'function park(s, h) { const M = (s.mat = surfaces(s.c))','function park(s, h, lite) { const M = (s.mat ??= surfaces(s.c))')
park=r(park,'for (const root of [car, low])','for (const root of lite ? [car, low] : [car])')
park=r(park,'s.glow = []; for (const [role, L] of Object.entries(box))','s.glow ??= []; if (lite) for (const [role, L] of Object.entries(box))')
park=r(park,'car.add(sp); s.glow','s.turn.add(sp); s.glow'); park=r(park,'car.add(b); (s.beams','s.turn.add(b); (s.beams')
i=park.index('  s.car = car;'); park=park[:i]+'  if (lite) { s.lite = car; s.low = mirror(low); s.turn.add(car, s.low); } else { s.car = car; s.turn.add(car); s.ready = true; if (s === slots[cur]) said(); } for (const p of s.steer ?? []) p.rotation.y = 0.32 * (s.turned ?? 0); swing(s); dirty = 8; shade = true; }'
voicebits=seg('const swing','const voice')
tip=[l for l in a if l.startswith('let tint')][0]
swkeys=[l for l in a if l.startswith('$("#sw").onkeydown')][0]
startbtn=[l for l in a if l.startswith('{ const b = $("#start")')][0]
env=[l for l in a if l.startswith('{ const e = new T.Scene()')][0]
sims=seg('let rough','function grabAt'); 
grab=seg('function moveHand','function finish')
t=open('tour.tpl.js').read()
for k,v in dict(CARS=cars,ENV=env,HELPERS=helpers,HANG=hang,PARK=park,SWING=voicebits,TINT=tip,SWKEYS=swkeys,STARTBTN=startbtn,SIMS=sims,GRAB=grab).items(): t=r(t,'//@@'+k+'@@',v)
t=t.replace('while (acc >= h && n < 2)','while (acc >= h && n < 2)')
t=r(t,'if (open || script || !s.ready || !s.cloth?.visible) return;','if (!s.covered || script || !s.ready || !s.cloth?.visible) return;')
t=t.replace('yawNow()','s.g.rotation.y')
open('tour.js','w').write(t)
