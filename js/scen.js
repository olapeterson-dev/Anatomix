'use strict';
// Anatomix – Tillstånd, 3D-scen och shaders (inklusive omformningen man/kvinna i warp).
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Tillstånd ---------- */

let A, ITEMS, byName = {}, byNerve = {}, SUBS = []; // atlas, poster, alla delar
const G = {};                                   // laddad geometri per system
const st = { on:new Set(['musk','skel']), solo:'musk', sex:'m', sexT:0, sexV:0, reg:'kropp', side:0, sel:null, layer:1, iso:false, att:false, xr:false, hid:new Set(), pin:new Set(), lab:'sv' };
let free = false, dirty = true, animating = 0, stillAt = 0, settled = false;

/* ---------- Scen ---------- */

const canvas = $('#c');
let R = null, glError = '';
try {
  R = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'high-performance'});
  if (!R.capabilities.isWebGL2) { R.dispose(); R = null; glError = 'WebGL 2 krävs för att visa 3D-modellen.'; }
  else {
    R.outputColorSpace = THREE.LinearSRGBColorSpace;      // shadern gör egen gammakorrektion
    R.setClearColor(0, 0);
  }
} catch { glError = 'Kunde inte starta 3D-grafik (WebGL).'; }
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  $('#load').style.opacity = 1; $('#load p').textContent = '3D-grafiken tappade kontakten'; $('#load small').textContent = 'Försöker återställa…';
});
canvas.addEventListener('webglcontextrestored', () => {
  $('#load').style.opacity = 0; dirty = true; if (typeof wake === 'function') wake();
});
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .05, 12);
let W = 1, H = 1;
const U = { uSex:{value:0}, uBg:{value:new THREE.Color()}, uSel:{value:new THREE.Color()}, uKey:{value:new THREE.Vector3()}, uDark:{value:0} };

const WARP = `
float ss(float a,float b,float x){return smoothstep(a,b,x);}
vec3 warp(vec3 p,float s,float skin){
  if(s<=0.)return p;
  float sg=p.x<0.?-1.:1.,x=abs(p.x),y=p.y,z=p.z;
  // armar: smalare kring sin egen axel
  float t=clamp((y-1.09)/.29,0.,1.),ax=mix(.243,.165,t),az=mix(-.025,-.03,t);
  if(y<1.09){float q=clamp((1.09-y)/.24,0.,1.);ax=mix(.243,.270,q);az=mix(-.025,.018,q);}
  float arm=ss(.095,.06,length(vec2(x-ax,z-az)))*ss(1.40,1.30,y)*ss(.69,.72,y)*ss(.10,.17,x+(1.3-y)*.14);
  x=mix(x,ax+(x-ax)*.88,arm);z=mix(z,az+(z-az)*.88,arm);
  // bålens och benens bredd
  float f=1.-.10*ss(1.14,1.32,y)+.0*y; f-=.09*ss(.98,1.07,y)*ss(1.2,1.1,y); f+=.075*ss(.70,.88,y)*ss(1.02,.93,y); f+=.06*ss(1.44,1.50,y);
  f-=.03*ss(.5,.2,y);
  x+=(f-1.)*min(x,.15);
  float d=1.-.07*ss(1.1,1.25,y)*ss(1.5,1.42,y); z=-.03+(z+.03)*d;
  z-=.010*ss(.74,.87,y)*ss(1.0,.92,y)*ss(0.,-.07,z);
  vec2 b=vec2((x-.080)/.064,(y-1.245)/(y>1.245?.085:.052));float g=exp(-pow(dot(b,b),1.25)*.95)*ss(.02,.09,z)*step(.5,skin);
  z+=.062*g;y-=.012*g;x+=.006*g;
  return vec3(sg*x,y,z)*vec3(.94);
}`;
const VERT = `
precision highp float;precision highp sampler2D;
attribute float sid;attribute vec2 aw;
uniform sampler2D tState,tCol,tAxis;uniform float uMir,uSex,uN,uPass,uBase,uSkin,uLift;
varying vec3 vP,vN,vW;varying vec2 vA;varying vec4 vS;varying vec3 vC,vC2;varying vec4 vF;varying vec3 vId;
${WARP}
void main(){
  int i=int(sid+.5);int k=uMir<0.?1:0;
  vS=texelFetch(tState,ivec2(i,k),0);
  float a=(uPass==1.||uPass==2.)?vS.g:vS.r;
  vec4 ax=texelFetch(tAxis,ivec2(i,0),0);
  if(a<.004||(uMir<0.&&ax.w<.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vP=position;vA=aw;vec4 c=texelFetch(tCol,ivec2(i,0),0);vC=c.rgb*c.rgb;vF=vec4(ax.xyz,c.a);vC2=texelFetch(tCol,ivec2(i,1),0).rgb;vC2*=vC2;
  vec3 p=position*vec3(uMir,1.,1.);
  if(uSex>0.&&ax.w>1.5)p=vec3(0.,.829,.03)+(p-vec3(0.,.829,.03))*mix(vec3(1.),vec3(.86,.66,.72),uSex);
  vW=warp(p,uSex,uSkin);vN=normal*vec3(uMir,1.,1.);
  if(uSex>0.&&uSkin>.5){vec3 t=normalize(cross(vN,abs(vN.y)<.9?vec3(0,1,0):vec3(1,0,0))),q=cross(vN,t);vec3 w1=warp(p+t*.003,uSex,uSkin)-warp(p-t*.003,uSex,uSkin),w2=warp(p+q*.003,uSex,uSkin)-warp(p-q*.003,uSex,uSkin);vec3 m=normalize(cross(w1,w2));vN=normalize(mix(vN,dot(m,vN)<0.?-m:m,uSex));}
  float id=uBase+float(i)*2.+float(k)+1.;vId=vec3(mod(id,256.),mod(floor(id/256.),256.),floor(id/65536.))/255.;
  vW=mix(p,vW,uSex);gl_Position=projectionMatrix*viewMatrix*vec4(vW+normalize(cameraPosition-vW)*uLift,1.);
}`;
const FRAG = `
precision highp float;
uniform float uPass,uSkin,uMusc,uDark;uniform vec3 uBg,uSel,uKey;
varying vec3 vP,vN,vW;varying vec2 vA;varying vec4 vS;varying vec3 vC,vC2;varying vec4 vF;varying vec3 vId;
float h2(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float bayer(vec2 p){ivec2 q=ivec2(mod(p,4.));int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(b[q.x+q.y*4])+.5)/16.;}
void main(){
  if(uPass==3.){if(vS.r<.5)discard;gl_FragColor=vec4(vId,1.);return;}
  if(uPass==1.){gl_FragColor=vec4(0.);return;}
  if(uPass==0.&&vS.r<.99&&bayer(gl_FragCoord.xy)>vS.r)discard;
  vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
  vec3 col=mix(vC,vC2,smoothstep(.15,.85,vA.y));
  float ao=vA.x;
  if(uMusc>.5){ // muskelfibrer längs muskelns huvudriktning
    vec3 ax=normalize(vF.xyz),u=normalize(cross(ax,abs(ax.z)<.8?vec3(0,0,1):vec3(1,0,0))),w=cross(ax,u);
    vec3 q=vP+.0016*vec3(vn(vP.xy*60.),vn(vP.yz*60.),vn(vP.zx*60.));
    vec2 s=vec2(dot(q,u),dot(q,w));float fi=vn(s*820.)*.55+vn(s*330.)*.45;
    col*=mix(1.+(fi-.5)*.46*vF.w,1.+(fi-.5)*.14,vA.y);
  }else col*=1.+(vn(vP.xy*190.+vP.z*140.)-.5)*.07*vF.w;
  float nv=max(dot(N,V),0.);
  if(uPass==2.){float f=pow(1.-nv,uSkin>.5?2.2:1.6);float a=vS.g*(uSkin>.5?mix(.035,.62,f):mix(.22,.75,f));vec3 g=mix(col,uDark>.5?vec3(.75):vec3(.30,.27,.25),uSkin>.5?.75:.25);
    if(vS.b>.1)g=mix(col,uSel,.25);
    gl_FragColor=vec4(pow(g,vec3(1./2.2))*a,a);return;}
  vec3 L=normalize(uKey);
  float k=dot(N,L),wrap=max((k+.35)/1.35,0.);
  float up=N.y*.5+.5;
  vec3 amb=mix(vec3(.30,.255,.235),vec3(.50,.51,.52),up)*mix(.22,1.,pow(ao,1.15));
  vec3 lit=col*(amb+vec3(1.0,.97,.92)*wrap*.80*mix(.45,1.,ao));
  lit+=col*col*(1.-wrap)*.10*ao;                                   // lite ljus genom vävnaden
  vec3 Hh=normalize(L+V);float gl=uMusc>.5?mix(38.,60.,vA.y):26.;
  lit+=pow(max(dot(N,Hh),0.),gl)*(uMusc>.5?.16:.07)*ao;
  lit+=pow(1.-nv,3.5)*.13*ao*mix(vec3(1.),col,.4);
  lit=mix(lit,mix(vec3(dot(lit,vec3(.3,.6,.1)))*vec3(1.02,1.,.97),uBg,.50),vS.a*.72);   // tona ned det som inte är valt
  if(vS.b>.01){lit=mix(lit,lit*1.12+uSel*.10,vS.b);lit+=uSel*pow(1.-nv,2.)*.65*vS.b;}
  lit=lit*(1.+lit*.06)/(1.+lit*.16);
  gl_FragColor=vec4(pow(max(lit,0.),vec3(1./2.2)),1.);
}`;

/* Samma omformning i JS, för kamera och träffpunkter */
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function warp(p, s) {
  if (!s) return p;
  let x = Math.abs(p[0]), y = p[1], z = p[2], sg = p[0] < 0 ? -1 : 1;
  let f = 1 - .10 * sst(1.14, 1.32, y); f -= .09 * sst(.98, 1.07, y) * sst(1.2, 1.1, y); f += .075 * sst(.70, .88, y) * sst(1.02, .93, y) + .06 * sst(1.44, 1.5, y) - .03 * sst(.5, .2, y);
  x += (f - 1) * Math.min(x, .15);
  const q = [sg * x * .94, y * .94, z * .94];
  return q.map((v, i) => p[i] + (v - p[i]) * s);
}
