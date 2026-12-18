"use strict";
// Shared scene dispatch, independent WebGL2 path. All attachments use the same
// installed mesh, clip test and depth winner. No CPU raster or full ID readback.
// C39/C40 camera, instancing and depth study, extended to radial assemblies,
// multi-target picking, deferred shading, pass-through inspection and recovery.
const EngineRenderer=(()=>{
 const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in float tone;
uniform vec4 basis,screen,rotation,offset;
uniform vec2 dims;
uniform uint part;
flat out uint code;
out vec3 world;
out vec4 face;
void main(){
 float a=rotation.x+float(gl_InstanceID)*rotation.y;
 float c=cos(a),s=sin(a);
 mat2 r=mat2(c,s,-s,c);
 vec3 p=vec3(pos.x,r*pos.yz),n=vec3(normal.x,r*normal.yz);
 if(rotation.z<0.){p=vec3(p.y,-p.x,p.z);n=vec3(n.y,-n.x,n.z);}
 world=p+offset.xyz;
 vec3 X=vec3(basis.y,0.,-basis.x),Y=vec3(-basis.z*basis.x,basis.w,-basis.z*basis.y);
 vec3 Z=vec3(basis.w*basis.x,basis.z,basis.w*basis.y);
 vec2 xy=screen.yz+vec2(dot(world,X),-dot(world,Y))*screen.x+vec2(.5);
 gl_Position=vec4((2.*xy/dims-1.)*vec2(1.,-1.),-dot(world,Z)/12.,1.);
 face=vec4(dot(n,X),dot(n,Y),dot(n,Z),tone*offset.w);
 code=(part<<12u)|uint(gl_InstanceID);
}`;
 const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 world;
in vec4 face;
flat in uint code;
uniform vec4 cut,base;
uniform float plane;
uniform int mode;
layout(location=0) out vec4 paint;
layout(location=1) out vec4 normal;
layout(location=2) out vec4 identity;
void main(){
 if(mode==2 && world.x<plane) discard;
 if(mode==1 && world.z*cut.x>world.y*cut.y && world.y*cut.w>world.z*cut.z)discard;
 vec3 n=face.xyz*inversesqrt(max(1.e-12,dot(face.xyz,face.xyz)));
 if(n.z<0.)n=-n;
 paint=base;
 normal=vec4(.5+.5*n,face.w*.5);
 identity=vec4(float(code&255u),float((code>>8u)&255u),float(code>>16u),255.)/255.;
}`;
 const full=`#version 300 es
 void main(){vec2 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}`;
 const light=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D paint,normal,identity,depth,ghostPaint,ghostNormal,ghostId,ghostDepth;
uniform bool ghost;
uniform int taps;
uniform float scale;
uniform ivec4 selection;
uniform ivec2 limit;
out vec4 color;
int decode(vec4 v){ivec3 b=ivec3(v.xyz*255.+.5);return b.x|(b.y<<8)|(b.z<<16);}
float z(ivec2 p){return texelFetch(depth,clamp(p,ivec2(0),limit),0).r;}
// Screen-space obscurance in camera-space units. Use the surface normal,
// not absolute depth difference, to reject a smooth wall's own tangent.
float visibility(ivec2 p,float d,vec3 n){
 float sum=0.,w=0.;
 float r=clamp(scale*.061,5.,56.);
 vec2 v=vec2(.83,.56);
 for(int i=0;i<16;++i){
  if(i>=taps)break;
  float t=(float(i)+.55)/float(taps);
  ivec2 o=ivec2(round(v*(1.25+r*t*t)));
  v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  float dz=(d-z(p+o))*24.*scale;
  vec3 ray=vec3(vec2(o),dz);
  float len2=dot(ray,ray);
  float a=max(0.,(dot(n,ray)-.65)*inversesqrt(len2+.01)-.035);
  float falloff=1.-smoothstep(.25,2.7,len2/(r*r));
  sum+=a*falloff;w+=1.;
 }
 return clamp(1.-1.55*sum/w,.45,1.);
}
float band(float a,float k){float f=1./(1.+a*a*k*k);return f*f;}
vec3 shade(vec4 m,vec4 f,vec3 n,float occ,int id){
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float front=max(0.,dot(n,vec3(-.52,.77,.42)));
 float diffuse=.34+.38*front+.175*n.z+.135*n.y;
 float fill=band(r.y-.64+.21*r.x,3.8)*.5+band(r.y+.57-.17*r.x,4.7)*.35+band(r.x+.77,4.2)*.36;
 float spec=band(r.y-.75+.28*r.x,10.)*.49+band(r.x-.87+.16*r.y,9.)*.36+band(r.y+.68,11.)*.23;
 float rim=pow(max(0.,1.-n.z),4.);
 vec3 col=(m.rgb*(diffuse+fill*m.a+.12*rim)+vec3(.96,1.,1.06)*(.57*spec*m.a+.18*rim))*occ*f.w*2.;
 int item=id>>12,slot=id&4095;
 if(selection.x>0){
  if(item==selection.x && (selection.y<0 || selection.y==slot))
   col=col*(selection.y<0?vec3(.37,.67,.68):vec3(.28,.32,.32))+(selection.y<0?vec3(9,86,91):vec3(16,166,145))/255.;
  else if(selection.y<0)col=col*.65+vec3(11,18,25)/255.;
 }
 if(item==selection.z && (selection.w<0 || selection.w==slot))col=mix(col,vec3(1.,.745,.227),.34);
 return clamp(col,0.,1.);
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 float d=z(p);
 bool front=ghost && texelFetch(ghostDepth,p,0).r<d;
 if(!front && d>=1.){color=vec4(0);return;}
 vec3 body=vec3(0);
 if(d<1.){
  vec4 f=texelFetch(normal,p,0);
  vec3 n=normalize(f.xyz*2.-1.);
  body=shade(texelFetch(paint,p,0),f,n,visibility(p,d,n),decode(texelFetch(identity,p,0)));
 }
 if(front){
  vec4 f=texelFetch(ghostNormal,p,0);
  vec3 top=shade(texelFetch(ghostPaint,p,0),f,normalize(f.xyz*2.-1.),1.,decode(texelFetch(ghostId,p,0)));
  color=d>=1.?vec4(top,.365):vec4(mix(body,top,.31),1.);
 }else color=vec4(body,1.);
}`;
 let gl,cv,main,post,body,fade,small,empty,fbo,mask,cutmode,scale,quality,picked,st;
 let active=false,failed='',initialized=false,memory=0,frames=0,stats={},anchor=null;
 let cache=new Map(),dynamic=[],drawIndex=0,req='auto',soft=false;
 const userMode=()=>{try{return new URLSearchParams(location.search).get('renderer')||'auto'}catch{return 'auto'}};
 function program(v,f,names){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const h=gl.createShader(type);gl.shaderSource(h,src);gl.compileShader(h);
   if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
   gl.attachShader(p,h);gl.deleteShader(h)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={p};for(const k of names.split(' '))u[k]=gl.getUniformLocation(p,k);
  return u
 }
 function show(on){
  active=on;if(cv)cv.style.display=on?'block':'none';
  const m=document.getElementById('model');m.style.opacity=on?'0':'';
  m.dataset.renderer=on?'webgl2':'wasm';
 }
 function fail(err){
  failed=String(err.message||err);show(false);
  if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
 function init(){
  req=userMode();if(req==='cpu'||req==='wasm'){failed='CPU selected';return}
  cv=document.createElement('canvas');cv.id='engineSurface';cv.setAttribute('aria-hidden','true');
  cv.style.cssText='display:none;position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  document.getElementById('model').after(cv);
  gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false,failIfMajorPerformanceCaveat:req!=='gpu'});
  if(!gl)throw Error('WebGL2 unavailable or major performance caveat');
  cv.addEventListener('webglcontextlost',ev=>{
   ev.preventDefault();failed=failed||'WebGL context lost';show(false);lastPick=null;invalidate(false)
  });
  const dbg=gl.getExtension('WEBGL_debug_renderer_info');
  soft=!!(dbg&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)));
  if(soft&&req!=='gpu')throw Error('Software adapter');
  gl.disable(gl.DITHER);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LESS);
  main=program(vertex,fragment,'basis screen dims rotation offset part cut base plane mode');
  post=program(full,light,'paint normal identity depth ghostPaint ghostNormal ghostId ghostDepth scale limit taps ghost selection');
  gl.useProgram(post.p);['paint','normal','identity','depth','ghostPaint','ghostNormal','ghostId','ghostDepth'].forEach((k,i)=>gl.uniform1i(post[k],i));
  empty=gl.createVertexArray()
 }
 function supported(){
  if(!initialized){initialized=true;try{init()}catch(e){fail(e)}}
  return !failed&&!!gl
 }
 function dispose(t){if(!t)return;for(const v of t.tex)gl.deleteTexture(v);gl.deleteFramebuffer(t.fb)}
 function target(t,w,h,single=false){
  if(t&&t.w===w&&t.h===h)return t;
  dispose(t);t={fb:gl.createFramebuffer(),tex:[],w,h};gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);
  const draw=[];
  for(let i=0;i<(single?1:4);i++){
   const u=gl.createTexture();t.tex.push(u);gl.bindTexture(gl.TEXTURE_2D,u);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texStorage2D(gl.TEXTURE_2D,1,i===3?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h);
   const pt=i===3?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0+i;
   gl.framebufferTexture2D(gl.FRAMEBUFFER,pt,gl.TEXTURE_2D,u,0);if(i<3)draw.push(pt)
  }
  gl.drawBuffers(draw);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('incomplete depth/ID target');
  return t
 }
 function geometry(a,n,b,m){
  const fixed=a<workspace&&b<workspace;
  let key=fixed?a:drawIndex++,g=fixed?cache.get(key):dynamic[key];
  if(!g){
   g={vao:gl.createVertexArray(),vertices:gl.createBuffer(),indices:gl.createBuffer()};
   gl.bindVertexArray(g.vao);gl.bindBuffer(gl.ARRAY_BUFFER,g.vertices);
   for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12)}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.indices);
   if(fixed){cache.set(key,g);memory+=n*28+m*4}else dynamic[key]=g
  }else{
   gl.bindVertexArray(g.vao);if(fixed)return;
   gl.bindBuffer(gl.ARRAY_BUFFER,g.vertices)
  }
  const usage=fixed?gl.STATIC_DRAW:gl.STREAM_DRAW;
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buffer,a,n*7),usage);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(buffer,b,m),usage);
 }
 function begin(w,h,sc,sy,cy,se,ce,dx,dy,mode,x,y,z,v,plane){
  drawIndex=0;anchor=null;scale=sc;cutmode=mode;
  const resize=cv.width!==w||cv.height!==h||Boolean(fade)!==Boolean(mask);
  if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
  if(cv.width!==gl.drawingBufferWidth||cv.height!==gl.drawingBufferHeight)throw Error('drawing buffer limit');
  body=target(body,w,h);
  if(mask)fade=target(fade,w,h);else if(fade){dispose(fade);fade=null}
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.useProgram(main.p);
  for(const t of [fade,body])if(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  fbo=body;gl.uniform4f(main.basis,sy,cy,se,ce);gl.uniform4f(main.screen,sc,dx,dy,0);gl.uniform2f(main.dims,w,h);
  gl.uniform4f(main.cut,x,y,z,v);gl.uniform1f(main.plane,plane);
  stats={resize,w,h,draws:0,triangles:0,quality,frames:++frames};
 }
 function draw(a,n,b,m,count,ct,sn,cs,ss,x,y,z,col,id,clip,lum){
  if(!count||!n||!m)return;
  const t=mask?.has(id)?fade:body;
  if(fbo!==t){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);fbo=t}
  geometry(a,n,b,m);
  gl.uniform4f(main.rotation,Math.atan2(sn,ct),Math.atan2(ss,cs),count,0);
  gl.uniform4f(main.offset,x,y,z,lum);
  gl.uniform4f(main.base,(col>>>16&255)/255,(col>>>8&255)/255,(col&255)/255,(col>>>24)/255);
  gl.uniform1ui(main.part,id);gl.uniform1i(main.mode,clip?cutmode:0);
  gl.drawElementsInstanced(gl.TRIANGLES,m,gl.UNSIGNED_INT,0,Math.abs(count));
  stats.draws++;stats.triangles+=Math.abs(count)*m/3
 }
 function end(camera,slot){
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(post.p);gl.bindVertexArray(empty);
  let i=0;for(const t of [body,fade||body])for(const tex of t.tex){gl.activeTexture(gl.TEXTURE0+i++);gl.bindTexture(gl.TEXTURE_2D,tex)}
  gl.uniform2i(post.limit,cv.width-1,cv.height-1);gl.uniform1f(post.scale,scale);gl.uniform1i(post.taps,quality?16:8);
  gl.uniform1i(post.ghost,+!!mask);gl.uniform4i(post.selection,st.part&&!isolate(st)?st.part.index:0,slot,picked?.p.index||0,picked?.slot??-1);
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(frames===1||stats.resize||req==='gpu'){
   const err=gl.getError();if(err!==gl.NO_ERROR)throw Error('WebGL error '+err)
  }
  if(gl.isContextLost())throw Error('WebGL context lost');
  stats.memory=memory;return {camera}
 }
 const sink={begin,draw,end};
 function paint(s,w,h,q,c,pick){
  st=s;quality=q;picked=pick;mask=Study.fadeMask(s);
  try{render(s,w,h,q,c,sink);show(true);return true}catch(e){fail(e);return false}
 }
 function ids(t,x,y,w,h){
  const arr=new Uint8Array(w*h*4);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,t.fb);gl.readBuffer(gl.COLOR_ATTACHMENT2);
  gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,arr);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);return arr
 }
 const code=(arr,i)=>arr[i]|(arr[i+1]<<8)|(arr[i+2]<<16);
 function pick(x,y){
  if(!active||x<0||y<0||x>=body.w||y>=body.h)return 0;
  const read=t=>code(ids(t,x,body.h-1-y,1,1),0);
  return read(body)||(fade?read(fade):0)
 }
 // Labels share one reduced ID map on a settled frame. A tap always reads
 // the exact original pixel. Never force a GPU fence in the moving frame.
 function anchors(){
  if(!active||!quality)return null;
  if(anchor)return anchor;
  const w=Math.ceil(body.w/5),h=Math.ceil(body.h/5);
  small=target(small,w,h,true);
  function read(t){
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,t.fb);gl.readBuffer(gl.COLOR_ATTACHMENT2);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,small.fb);
   gl.blitFramebuffer(0,0,t.w,t.h,0,h,w,0,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,small.fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);
   const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a
  }
  const a=read(body),b=fade&&read(fade),pixels=new Uint32Array(w*h);
  for(let j=0;j<w*h;j++)pixels[j]=code(a,4*j)||(b?code(b,4*j):0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);return anchor={pixels,w,h}
 }
 // Full attachment readback is reserved for the repeatable offline QA harness.
 function testIds(){
  const {w,h}=body,a=ids(body,0,0,w,h),b=fade&&ids(fade,0,0,w,h);
  const out=new Uint32Array(w*h);
  for(let j=0;j<w*h;j++){
   const i=4*((h-1-Math.floor(j/w))*w+j%w);out[j]=code(a,i)||(b?code(b,i):0)
  }
  return out
 }
 return {supported,paint,testIds,hide:()=>{if(active)show(false)},pick,anchors,
  get active(){return active},get info(){return {...stats,failed,soft,active}},
  get canvas(){return cv}}
})();
