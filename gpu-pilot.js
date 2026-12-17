/* Independent renderer experiment. Source meshes and visibility are dispatched by
 * the existing CPU/WASM model, which remains the authoritative picking backend.
 * WebGL2 is optional; no third-party assets, no changes to stable release.
 * Solid, partial, half, cross and explode clipping support. Old complete HTML
 * replay verified silhouette only; actual candidate integration, depth order,
 * Approximate procedural studio reflections and depth-based screen-space AO added.
 * Not HDR IBL or physically exact shadows; full integration, GPU picking and
 * mobile performance remain unverified.
 */
(()=>{
"use strict";
const V=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
uniform vec4 uView;
uniform vec4 uScreen;
uniform vec2 uSize;
uniform vec4 uRotation;
uniform vec3 uOffset;
out vec3 vNormal;
out vec3 vPos;
out vec3 vWorld;
void main(){
 float a=atan(uRotation.y,uRotation.x)+float(gl_InstanceID)*atan(uRotation.w,uRotation.z);
 float c=cos(a),s=sin(a);
 vec3 p=vec3(aPos.x,aPos.y*c-aPos.z*s,aPos.y*s+aPos.z*c)+uOffset;
 vec3 n=vec3(aNormal.x,aNormal.y*c-aNormal.z*s,aNormal.y*s+aNormal.z*c);
 float sy=uView.x,cy=uView.y,se=uView.z,ce=uView.w;
 vec3 q=vec3(cy*p.x-sy*p.z,ce*p.y-se*(sy*p.x+cy*p.z),se*p.y+ce*(sy*p.x+cy*p.z));
 vNormal=vec3(cy*n.x-sy*n.z,ce*n.y-se*(sy*n.x+cy*n.z),se*n.y+ce*(sy*n.x+cy*n.z));
 vPos=q;vWorld=p;
 gl_Position=vec4(2.0*(uScreen.y+q.x*uScreen.x)/uSize.x-1.0,1.0-2.0*(uScreen.z-q.y*uScreen.x)/uSize.y,-q.z/20.0,1.0);
}`;
const F=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vPos;
in vec3 vWorld;
uniform vec4 uCut;
uniform float uPlane;
uniform int uClip;
uniform vec3 uBase;
uniform float uLum;
out vec4 outColor;
vec3 lamp(vec3 n,vec3 v,vec3 l,vec3 base,float strength){
 float nl=max(dot(n,l),0.0),nv=max(dot(n,v),0.001);
 vec3 h=normalize(l+v);float nh=max(dot(n,h),0.0),vh=max(dot(v,h),0.0);
 float rough=0.46,a2=pow(rough,4.0),d=nh*nh*(a2-1.0)+1.0;
 float D=a2/(3.14159*d*d),k=pow(rough+1.0,2.0)/8.0;
 float G=nl/(nl*(1.0-k)+k)*nv/(nv*(1.0-k)+k);
 vec3 f0=mix(vec3(0.04),base,0.55),Fr=f0+(1.0-f0)*pow(1.0-vh,5.0);
 return strength*nl*(base*0.45/3.14159+D*G*Fr/max(4.0*nl*nv,0.001));
}
void main(){
 if(uClip==2 && vWorld.x<uPlane)discard;
 if(uClip==1){float a=atan(vWorld.z,vWorld.y)-atan(uCut.y,uCut.x);float e=atan(uCut.w,uCut.z)-atan(uCut.y,uCut.x);a=mod(a+6.28318530718,6.28318530718);e=mod(e+6.28318530718,6.28318530718);if(a<e)discard;}
 vec3 n=normalize(vNormal),v=vec3(0,0,1);
 if(dot(n,v)<0.0)n=-n;
 vec3 base=pow(max(uBase,vec3(0.025)),vec3(2.2));
 vec3 refl=reflect(-v,n);
 float sy=(refl.y-.56)/.34;float strip=exp(-sy*sy)*(.45+.55*max(refl.x,0.0));
 float sx=(refl.x+.72)/.38;float soft=exp(-sx*sx)*.65;
 vec3 env=vec3(.09,.105,.125)+vec3(.86,.85,.81)*strip+vec3(.58,.63,.72)*soft;
 vec3 fres=mix(vec3(.04),base,.60)+(1.0-mix(vec3(.04),base,.60))*pow(1.0-max(dot(n,v),0.0),5.0);
 vec3 color=base*(.14+.12*max(n.y,0.0))+env*fres*.85;
 color+=lamp(n,v,normalize(vec3(-0.4,0.8,0.7)),base,4.3);
 color+=lamp(n,v,normalize(vec3(0.8,0.2,0.65)),base,1.15);
 color+=lamp(n,v,normalize(vec3(0.0,-0.8,0.6)),base,0.35);
 color*=clamp(uLum,0.45,1.35);
 color=color/(color+vec3(0.8));
 outColor=vec4(pow(max(color,vec3(0)),vec3(1.0/2.2)),1.0);
}`;
const PVS=`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0,1);}`;
const PFS=`#version 300 es
precision highp float;
uniform sampler2D uColor,uDepth;
uniform vec2 uSize;
uniform float uScale,uAO;
out vec4 outColor;
float z(ivec2 p){return texelFetch(uDepth,clamp(p,ivec2(0),ivec2(uSize)-1),0).r;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(uColor,p,0);if(c.a<.5){outColor=c;return;}float d=z(p);float dx0=d-z(p-ivec2(1,0)),dx1=z(p+ivec2(1,0))-d,dy0=d-z(p-ivec2(0,1)),dy1=z(p+ivec2(0,1))-d;vec2 grad=vec2(abs(dx0)<abs(dx1)?dx0:dx1,abs(dy0)<abs(dy1)?dy0:dy1);float radius=clamp(uScale*.028,3.0,22.0),sum=0.0,weight=0.0;for(int i=0;i<16;i++){float a=float(i)*2.39996323;float r=radius*sqrt((float(i)+.5)/16.0);ivec2 o=ivec2(round(vec2(cos(a),sin(a))*r));float nd=z(p+o);float delta=(d+dot(grad,vec2(o))-nd)*40.0;float w=1.0-r/(radius*1.6);float occ=smoothstep(.002,.014,delta)*(1.0-smoothstep(.045,.12,delta));sum+=w*occ;weight+=w;}float ao=1.0-uAO*sum/max(weight,.001);outColor=vec4(c.rgb*pow(ao,1.0/2.2),c.a);}`;
let enabled=false,gl=null,cv=null,button=null,program=null,uniforms={},active=false,frameOK=false;
let post=null,fb=null,ctex=null,dtex=null,quad=null,pw=0,ph=0,frameScale=1,aoEnabled=true,aoButton=null;
let cache=new Map(),temp=[],bytes=0,cutMode=0;
function status(t){if(button)button.textContent=t;}
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
function init(){
 if(gl&&program&&post&&gl.getProgramParameter(program,gl.LINK_STATUS))return;
 cv=document.createElement("canvas");cv.id="gpuPilotCanvas";cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none";
 document.getElementById("model").insertAdjacentElement("afterend",cv);
 gl=cv.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:false});
 if(!gl)throw Error("WebGL2 unavailable");
 cv.addEventListener("webglcontextlost",e=>{e.preventDefault();enabled=false;frameOK=false;cv.style.display="none";const m=document.getElementById('model');if(m)m.style.opacity='';status("GPU lost · CPU fallback");});
 program=gl.createProgram();let vs=shader(gl.VERTEX_SHADER,V),fs=shader(gl.FRAGMENT_SHADER,F);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 for(const n of ["uView","uScreen","uSize","uRotation","uOffset","uBase","uLum","uCut","uPlane","uClip"])uniforms[n]=gl.getUniformLocation(program,n);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 post=gl.createProgram();let pv=shader(gl.VERTEX_SHADER,PVS),pf=shader(gl.FRAGMENT_SHADER,PFS);gl.attachShader(post,pv);gl.attachShader(post,pf);gl.linkProgram(post);gl.deleteShader(pv);gl.deleteShader(pf);
 if(!gl.getProgramParameter(post,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(post));
 quad=gl.createVertexArray();fb=gl.createFramebuffer();ctex=gl.createTexture();dtex=gl.createTexture();
}
function targets(w,h){
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);if(w===pw&&h===ph)return;pw=w;ph=h;
 for(const [t,internal,format,type,attach] of [[ctex,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.COLOR_ATTACHMENT0],[dtex,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.DEPTH_ATTACHMENT]]){
  gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,null);gl.framebufferTexture2D(gl.FRAMEBUFFER,attach,gl.TEXTURE_2D,t,0);
 }
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('incomplete framebuffer');
}
function resolve(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(post);gl.bindVertexArray(quad);
 for(const [unit,tex,name] of [[0,ctex,'uColor'],[1,dtex,'uDepth']]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(gl.getUniformLocation(post,name),unit)}
 gl.uniform2f(gl.getUniformLocation(post,'uSize'),cv.width,cv.height);gl.uniform1f(gl.getUniformLocation(post,'uScale'),frameScale);gl.uniform1f(gl.getUniformLocation(post,'uAO'),aoEnabled?.46:0);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
 const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('WebGL postprocess error '+error);
}
function free(o){gl.deleteVertexArray(o.vao);gl.deleteBuffer(o.vbo);gl.deleteBuffer(o.ibo);}
function geometry(a,n,b,m,buffer,permanent){
 const key=[a,n,b,m].join(":");if(permanent&&cache.has(key))return cache.get(key);
 const o={vao:gl.createVertexArray(),vbo:gl.createBuffer(),ibo:gl.createBuffer()};
 gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.vbo);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buffer,a,n*7),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,12);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(buffer,b,m),gl.STATIC_DRAW);
 const size=n*28+m*4;
 if(permanent&&bytes+size<96*1024*1024){cache.set(key,o);bytes+=size;}else temp.push(o);
 return o;
}
function begin(args){
 const [w,h,sc,sy,cy,se,ce,dx,dy,cutmode,sx,ss,ex,es,plane]=args;
 cutMode=cutmode;frameScale=sc;
 if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
 targets(w,h);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
 gl.uniform4f(uniforms.uView,sy,cy,se,ce);gl.uniform4f(uniforms.uScreen,sc,dx,dy,0);gl.uniform2f(uniforms.uSize,w,h);gl.uniform4f(uniforms.uCut,sx,ss,ex,es);gl.uniform1f(uniforms.uPlane,plane);
}
function draw(args,buffer,workspace){
 if(!frameOK)return;
 const [a,n,b,m,count,ct,st,cs,ss,x,y,z,col,id,clip,lum]=args;
 if(!n||!m||!count)return;
 let g=geometry(a,n,b,m,buffer,a<workspace&&b<workspace);
 gl.bindVertexArray(g.vao);gl.uniform4f(uniforms.uRotation,ct,st,cs,ss);gl.uniform3f(uniforms.uOffset,x,y,z);
 const r=(col>>>16&255)/255,gc=(col>>>8&255)/255,bc=(col&255)/255,l=.2126*r+.7152*gc+.0722*bc;
 gl.uniform3f(uniforms.uBase,.18+.72*l+.70*(r-l),.18+.72*l+.70*(gc-l),.18+.72*l+.70*(bc-l));
 gl.uniform1f(uniforms.uLum,Number.isFinite(lum)?lum:1);
 gl.uniform1i(uniforms.uClip,clip?cutMode:0);gl.drawElementsInstanced(gl.TRIANGLES,m,gl.UNSIGNED_INT,0,count);
}
function fallback(e){frameOK=false;enabled=false;if(cv)cv.style.display="none";status("GPU error · CPU fallback");console.warn("GPU pilot",e);}
function wrap(cpu,getBuffer,getWorkspace,eligible){
 active=enabled&&eligible;frameOK=active;
 if(!active)return cpu;
 try{init();}catch(e){fallback(e);return cpu;}
 return Object.assign({},cpu,{
 begin(...args){cpu.begin(...args);if(frameOK)try{begin(args)}catch(e){fallback(e)}},
 draw(...args){cpu.draw(...args);if(frameOK)try{draw(args,getBuffer(),getWorkspace())}catch(e){fallback(e)}}
 });
}
function end(){
 if(active&&frameOK)try{resolve()}catch(e){fallback(e)}
 if(aoButton)aoButton.hidden=!(active&&frameOK);
 if(cv)cv.style.display=active&&frameOK?"block":"none";
 const model=document.getElementById("model");if(model)model.style.opacity=active&&frameOK?"0":"";
 if(gl){for(const o of temp)free(o);temp=[];}
 if(enabled)status(active&&frameOK?"GPU pilot · on":"GPU pilot · CPU fallback");
}
function setup(){
 let scene=document.getElementById("scene");if(!scene)return;
 button=document.createElement("button");button.type="button";button.textContent="GPU pilot · off";button.style.cssText="position:absolute;bottom:32px;left:8px;z-index:12;background:#172431;border:1px solid #516575;font-size:12px";
 button.title="Experimental GPU comparison; CPU picking remains active; stationary structural views only";
 button.onclick=()=>{enabled=!enabled;if(enabled){try{init()}catch(e){fallback(e)}}else status("GPU pilot · off");if(typeof invalidate==="function")invalidate(false);};
 scene.append(button);
 aoButton=document.createElement('button');aoButton.type='button';aoButton.textContent='AO on';aoButton.hidden=true;aoButton.style.cssText='position:absolute;bottom:32px;left:155px;z-index:12;background:#172431;border:1px solid #516575;font-size:12px';aoButton.onclick=()=>{aoEnabled=!aoEnabled;aoButton.textContent=aoEnabled?'AO on':'AO off';if(typeof invalidate==='function')invalidate(false)};scene.append(aoButton);
}
window.GpuPilot={wrap,end};setup();
})();