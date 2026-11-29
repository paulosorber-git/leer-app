// 3D-sticker: een 2D-sticker met daarin een glanzend 3D-object (zie fase 2).
// WebGL-shader zonder bibliotheken. Zonder WebGL of met "minder beweging" blijft de
// sticker staan als stilstaand plaatje.

import { reducedMotion } from './dom.js';

export const KINDS = { gold: 0, chrome: 1, emerald: 2, bronze: 3 };

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `
precision highp float;
uniform vec2 r; uniform float t; uniform float id;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(float n){return fract(sin(n)*43758.5453);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdStar5(vec2 p,float rr,float rf){
  vec2 k1=vec2(.809016994375,-.587785252292);vec2 k2=vec2(-k1.x,k1.y);
  p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=rr;
  vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0.,1.);float h=clamp(dot(p,ba)/dot(ba,ba),0.,rr);
  return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);
}
float sdRoundBox(vec3 p,vec3 b,float rr){vec3 q=abs(p)-b+rr;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-rr;}
float sdEll(vec3 p,vec3 s){float k0=length(p/s);float k1=length(p/(s*s));return k0*(k0-1.)/k1;}
float obj(vec3 p){
  if(id<.5){
    float d2=sdStar5(p.xy,.78,.48);
    float th=.17-.1*clamp(length(p.xy),0.,1.);
    vec2 w=vec2(d2,abs(p.z)-th);
    return min(max(w.x,w.y),0.)+length(max(w,0.))-.07;
  }
  if(id<1.5){
    float head=sdRoundBox(p-vec3(0.,-.05,0.),vec3(.55,.42,.38),.16);
    float eye=min(length(p-vec3(-.22,0.,.42))-.12,length(p-vec3(.22,0.,.42))-.12);
    head=max(head,-eye);
    float ant=length(p-vec3(0.,.62,0.))-.1;
    vec3 q=p-vec3(0.,.48,0.);
    float stick=length(vec2(length(q.xz),max(abs(q.y)-.12,0.)))-.035;
    float ear=sdRoundBox(vec3(abs(p.x)-.6,p.y+.05,p.z),vec3(.07,.16,.16),.05);
    return min(min(head,ant),min(stick,ear));
  }
  if(id<2.5){
    vec3 q=p;q.y*=.78;
    float o=(abs(q.x)+abs(q.y)+abs(q.z)-.62)*.57735;
    return max(o,abs(p.y)-.62);
  }
  float body=length(p-vec3(0.,-.12,0.))-.52;
  float e1=sdEll(p-vec3(-.28,.48,0.),vec3(.13,.3,.1));
  float e2=sdEll(p-vec3(.28,.48,0.),vec3(.13,.3,.1));
  return smin(body,min(e1,e2),.08);
}
vec3 tint(){return id<.5?vec3(1.,.72,.08):id<1.5?vec3(.25,.85,1.):id<2.5?vec3(.05,1.,.45):vec3(1.,.42,.12);}
vec3 env(vec3 d){
  vec3 tc=tint();
  vec3 e=mix(tc*.12,mix(vec3(1.),tc,.35),smoothstep(-.4,.9,d.y));
  e+=vec3(3.2)*smoothstep(.86,.97,dot(d,normalize(vec3(-.5,.6,.6))));
  e+=mix(vec3(2.),tc*2.5,.5)*smoothstep(.9,.985,dot(d,normalize(vec3(.75,.15,.45))));
  return e;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*r)/(r.y*300./440.);
  vec2 fp=gl_FragCoord.xy/r;
  float fade=smoothstep(0.,.16,fp.x)*smoothstep(0.,.16,1.-fp.x)*smoothstep(0.,.16,fp.y)*smoothstep(0.,.16,1.-fp.y);
  vec2 c=vec2(0.,0.);
  vec3 tc=tint();
  float ang=t*.6;
  float bob=.03*sin(t*1.6);
  float pulse=1.+.04*sin(t*2.2);
  vec3 ro=vec3(0.,0.,4.2);
  vec3 rd=normalize(vec3((uv-c)/pulse,-1.75));
  float dist=0.;float h=1.;float mn=1e3;
  for(int i=0;i<72;i++){
    vec3 p=ro+rd*dist;p.y-=bob;p.xz=rot(ang)*p.xz;
    h=obj(p);mn=min(mn,h);if(h<.001||dist>7.)break;dist+=h;
  }
  vec3 col=vec3(0.);float a=0.;
  float lc=length(uv-c);
  float glow=exp(-mn*7.)*.85+exp(-lc*4.)*.35;
  if(id<.5){
    float an=atan(uv.y-c.y,uv.x-c.x);
    glow+=pow(.5+.5*sin(an*9.+t*.8),6.)*exp(-lc*3.2)*.9;
  }
  col+=tc*glow*1.3;a+=glow;
  for(int k=0;k<10;k++){
    float fk=float(k);
    vec2 pp;float br;
    if(id<.5){
      pp=vec2((hash(fk)-.5)*.75,fract(hash(fk+7.)+t*.12)*1.-.5);
      vec2 g=uv-pp;
      br=(exp(-abs(g.x)*120.)*exp(-abs(g.y)*14.)+exp(-abs(g.y)*120.)*exp(-abs(g.x)*14.))*pow(max(sin(t*2.+fk*1.7),0.),3.);
      col+=vec3(1.,.9,.5)*br*1.5;a+=br;
    }else if(id<1.5){
      float aa=t*1.6+fk*.628;
      pp=c+vec2(cos(aa),sin(aa)*.55)*(.36+.03*sin(t*3.+fk));
      float d=length(uv-pp);
      br=(exp(-d*70.)*1.4+exp(-d*25.)*.25)*(.5+.5*sin(t*9.+fk*3.));
      col+=vec3(.6,.95,1.)*br;a+=br;
    }else if(id<2.5){
      pp=vec2((hash(fk*3.)-.5)*.7,fract(hash(fk+2.)+t*.09)*1.-.45);
      float rad=.012+.02*hash(fk+5.);
      float d=length(uv-pp);
      br=smoothstep(.006,0.,abs(d-rad))*.9+smoothstep(rad,0.,d)*.15;
      col+=vec3(.5,1.,.75)*br;a+=br;
    }else{
      pp=c+vec2(sin(t*.7+fk*1.9)*.34,cos(t*.9+fk*2.7)*.3);
      float d=length(uv-pp);
      br=(exp(-d*55.)*1.2+exp(-d*16.)*.25)*(.6+.4*sin(t*3.+fk));
      col+=vec3(1.,.65,.2)*br;a+=br;
    }
  }
  if(dist<7.){
    vec3 p=ro+rd*dist;
    vec3 q=p;q.y-=bob;q.xz=rot(ang)*q.xz;
    vec2 e=vec2(.002,0.);
    vec3 n=normalize(vec3(obj(q+e.xyy)-obj(q-e.xyy),obj(q+e.yxy)-obj(q-e.yxy),obj(q+e.yyx)-obj(q-e.yyx)));
    n.xz=rot(-ang)*n.xz;
    vec3 rf=reflect(rd,n);
    float fr=pow(1.-clamp(dot(n,-rd),0.,1.),4.);
    vec3 oc;
    if(id>1.5&&id<2.5){
      float inner=.5+.5*sin(dot(n,vec3(3.,5.,2.))*3.+t);
      oc=mix(vec3(0.,.35,.12),vec3(.2,1.,.55),inner)+env(rf)*(.25+.9*fr);
    }else{
      vec3 F0=id<.5?vec3(1.,.72,.12):id<1.5?vec3(.85,.95,1.):vec3(1.,.5,.2);
      oc=mix(F0,vec3(1.),fr*.6)*env(rf)+tc*fr*1.2;
    }
    oc=1.-exp(-oc*1.15);
    col=oc;a=1.;
  }else{
    col=1.-exp(-col);
    col*=fade;a*=fade;
    a=clamp(a,0.,1.);
    col=min(col,vec3(a));
  }
  gl_FragColor=vec4(col,a);
}`;

// Start de animatie op een canvas; geeft een functie terug die alles opruimt.
export function mountSticker(canvas, kind) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return () => {};
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return () => {};
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ur = gl.getUniformLocation(pr, 'r');
  const ut = gl.getUniformLocation(pr, 't');
  const uid = gl.getUniformLocation(pr, 'id');
  const W = 540, H = 660; // lagere resolutie dan het ontwerp: zuiniger op tablets
  canvas.width = W; canvas.height = H;
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0);
  const still = reducedMotion();
  const t0 = performance.now() - Math.random() * 4000;
  let raf = 0;
  let alive = true;
  const frame = () => {
    if (!alive) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(ur, W, H);
    gl.uniform1f(ut, still ? 1.2 : (performance.now() - t0) / 1000);
    gl.uniform1f(uid, KINDS[kind] ?? 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still) raf = requestAnimationFrame(frame);
  };
  frame();
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
  };
}
