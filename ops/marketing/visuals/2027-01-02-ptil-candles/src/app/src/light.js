// the room: the light of every candle is a picture, and light adds up. This sums them the way the eye would, in linear light, colours the wax, and draws the flames.
import geo from "./geo.json";
export const NAMES = ["dusk", "taper", "tall", "short", "jar", "bowl", "lantern", "niche"];
const VS = `#version 300 es
in vec2 p;out vec2 u;uniform vec4 view;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);u=view.xy+u*view.zw;gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D L[8];uniform sampler2D M;uniform float g[8];uniform vec3 wax[8];uniform float eye;uniform vec2 px;
vec3 d(vec4 t,float k){return pow(t.rgb,vec3(2.6))*k;}
vec3 agx(vec3 c){const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
c=a*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.22));l=dot(c,vec3(.2126,.7152,.0722));c=l+1.12*(c-l);return clamp(b*c,0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=d(texture(L[0],u),g[0])+d(texture(L[1],u),g[1])+d(texture(L[2],u),g[2])+d(texture(L[3],u),g[3])+d(texture(L[4],u),g[4])+d(texture(L[5],u),g[5])+d(texture(L[6],u),g[6])+d(texture(L[7],u),g[7]);
float a=texture(M,u).r;vec3 w=wax[int(texelFetch(M,ivec2(u*vec2(textureSize(M,0))),0).g*255./32.)];c*=mix(vec3(1),w,a);o=vec4(agx(c*eye)+(h(gl_FragCoord.xy)-.5)/255.,1);}`;
const VF = `#version 300 es
in vec2 p;out vec2 q;uniform vec4 box,view;void main(){q=p;vec2 s=(box.xy+p*box.zw-view.xy)/view.zw;gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0,1);}`;
const FF = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform float t,on,soft,seed;
void main(){float y=(-q.y+.62)/1.24*1.6-.3;float r2=dot(q*vec2(1.,.8),q*vec2(1.,.8));vec3 c=vec3(1.,.46,.15)*.30*pow(max(0.,1.-sqrt(r2)),2.6);
float up=clamp(y,0.,1.),sway=(sin(t*3.1+seed)*.5+sin(t*7.3+seed*2.)*.3)*.05*up*up;float x=(q.x-sway)/.125;float w=pow(up,.55)*pow(max(0.,1.-up),.95)*2.05;float e=w-abs(x);float m=smoothstep(-.02-soft,.30+soft,e)*step(0.,y)*step(y,1.);
vec3 body=mix(vec3(1.,.50,.12),vec3(1.,.90,.62),smoothstep(.1,.75,e))*mix(.35,1.,smoothstep(.02,.34,y));body+=vec3(.05,.13,.45)*(1.-smoothstep(.0,.2,y));o=vec4(c+body*m,0)*on;}`;
export function room(cv, pic) {
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) return null;
  const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); return p; };
  const A = prog(VS, FS), B = prog(VF, FF), U = (p, n) => gl.getUniformLocation(p, n), a = Object.fromEntries(["view", "L", "M", "g", "wax", "eye"].map((n) => [n, U(A, n)])), f = Object.fromEntries(["box", "view", "t", "on", "soft", "seed"].map((n) => [n, U(B, n)])); let ready = false;
  const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const load = (src, i) => { const im = new Image(); im.src = src; return im.decode().then(() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }); };
  const all = Promise.all([...NAMES.map((n, i) => load(pic(`l_${n}`), i)), load(pic("map"), 8)]).then(() => { ready = true; });
  // s: { level: {id: 0..1}, flame: {id: 0..1}, wax: {id: [r,g,b]}, t, match: [x, y] or null, view: [x, y, w, h] in the picture }
  function draw(s) {
    if (!ready) return false; const view = s.view ?? [0, 0, 2880, 1800], v = [view[0] / 2880, view[1] / 1800, view[2] / 2880, view[3] / 1800], beat = (i, t) => 1 + 0.045 * Math.sin(t * 5.3 + i * 2.1) * Math.sin(t * 2.3 + i) + 0.03 * Math.sin(t * 11.7 + i * 4.4) + 0.02 * Math.sin(t * 17.1 + i); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.useProgram(A);
    const g = NAMES.map((n, i) => geo.top[i] * (i ? s.level[n] * beat(i, s.t) : 1)), sum = NAMES.reduce((q, n, i) => q + (i ? s.level[n] : 0), 0); gl.uniform4fv(a.view, v); gl.uniform1iv(a.L, [0, 1, 2, 3, 4, 5, 6, 7]); gl.uniform1i(a.M, 8); gl.uniform1fv(a.g, g); gl.uniform1f(a.eye, 1.25 / (1 + 0.05 * sum)); gl.uniform3fv(a.wax, [...NAMES.slice(1), "box"].flatMap((n) => s.wax[n] ?? [1, 1, 1])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.useProgram(B); gl.uniform4fv(f.view, view); gl.uniform1f(f.t, s.t);
    const one = (x, y, h, on, soft, seed) => { gl.uniform4f(f.box, x, y - h * 0.42, h * 1.25, h * 1.25); gl.uniform1f(f.on, on); gl.uniform1f(f.soft, soft); gl.uniform1f(f.seed, seed); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    for (const n of NAMES.slice(1)) if (s.flame[n] > 0.01) geo.flames[n].forEach(([x, y, k, z], i) => one(x, y, k * z * 3.6 * (0.5 + 0.5 * s.flame[n]), Math.min(1, s.flame[n] * 1.4), k < 16 ? 0.5 : 0, i * 1.7 + x)); if (s.match) one(s.match[0], s.match[1], 92, s.match[2] ?? 1, 0, 9); return true;
  }
  return { draw, all, get ready() { return ready; } };
}
