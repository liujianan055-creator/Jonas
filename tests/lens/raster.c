// Orthographic and pinhole triangle renderer. All coordinates are relative to fan radius.
// In-memory material and hit buffers keep inspection independent of GPU availability.
typedef unsigned int U;
typedef float F;
#define API __attribute__((visibility("default")))
#define max(a,b) __builtin_fmaxf(a,b)
#define min(a,b) __builtin_fminf(a,b)
#define absf(a) __builtin_fabsf(a)
#define root(a) __builtin_sqrtf(a)
#define clip(a) min(1.f,max(0.f,a))
// HQ worker: full-frame projection with storage for one horizontal band.
// Keep projection, sampling, noise and tile coordinates in global pixels.
#ifdef ATLAS_BAND
#define PIX 1460000
static int top,bottom,out0,out1;
API int region(int width,int height,int y0,int y1){
 if(width<=0||height<=0||width>4096||height>4096||width*height>3180000||
    y0<0||y1>height||y0>=y1)return 0;
 // Include neighbours for all 12 AO taps and align depth tile boundaries.
 top=y0>24?((y0-24)&~7):0;
 bottom=y1+24<height?((y1+31)&~7):height;
 if(bottom>height)bottom=height;
 if((bottom-top)*width>PIX)return 0;
 out0=y0;out1=y1;return 1;
}
#define FIRST top
#define LIMIT bottom
#define BUFFER_ROW(y) ((y)-top)
#elif defined(ATLAS_LANE)
#define PIX 700000
#else
#define PIX 3300000
#endif
#ifndef ATLAS_BAND
#define FIRST 0
#define LIMIT H
#define BUFFER_ROW(y) (y)
#endif
static U target[PIX], surface[PIX], picks[PIX], normals[PIX];
static F depth[PIX];
typedef struct {F x,y,z,nx,ny,nz,tone;} Vertex;
typedef struct {F x,y,z,nx,ny,nz,tone,s,t;int c;} Point;
static Point work[32000];
static int W,H;
static F S,sy,cy,se,ce,ox,oy,ca,sa,cb,sb,ax,plane;
static int cut;
static F pivot,invD,invFocal;
// Optional pinhole camera. Only the bounded, assembled engine uses it.
// The default 16-argument ABI maps the absent int to zero in JS.
API int lensVersion(void){return 1;}
API U colorPtr(void){return (U)target;}
API U idPtr(void){return (U)picks;}
#if defined(ATLAS_LANE)||defined(ATLAS_BAND)
#define FAST_PIX 1
#else
#define FAST_PIX 702000
#endif
static F depth0[FAST_PIX];
static U mat0[FAST_PIX],pick0[FAST_PIX],norm0[FAST_PIX];
API void retain(void){
 if(W*H<=FAST_PIX)for(int i=0;i<W*H;i++){
  depth0[i]=depth[i];pick0[i]=picks[i];mat0[i]=surface[i];norm0[i]=normals[i];
 }
}
API void restore(void){
 if(W*H<=FAST_PIX)for(int i=0;i<W*H;i++){
  depth[i]=depth0[i];picks[i]=pick0[i];surface[i]=mat0[i];normals[i]=norm0[i];
 }
}
// Conservative depth hierarchy. A stale minimum can only cause extra work:
// depth grows monotonically until the next begin. Never reuse across cameras.
#ifdef ATLAS_BAND
static F zmin[3300000/64+4096];
#else
static F zmin[PIX/64+4096];
#endif
static int tiles,level,submitted,threshold;
API void captureTiles(void){
 tiles=W>>3;int rows=LIMIT>>3;
 if(!rows||!tiles){level=0;return;}
 for(int y=FIRST>>3;y<rows;y++)for(int x=0;x<tiles;x++){
  int i=BUFFER_ROW(8*y)*W+8*x;F d=1.e9f;
  for(int j=0;j<8;j++,i+=W){
   if(depth[i]<-1.e6f){d=-1.e7f;break;}
   F u=min(min(depth[i],depth[i+1]),min(depth[i+2],depth[i+3]));
   F v=min(min(depth[i+4],depth[i+5]),min(depth[i+6],depth[i+7]));
   d=min(d,min(u,v));if(d<-1.e6f)break;
  }
  zmin[y*tiles+x]=d;
 }
 level=1;
}
API void begin(int w,int h,F sc,F ys,F yc,F es,F ec,F dx,F dy,int ct,F a,F b,F c,F d,F p,F sign,int focalMilliUnits,F aimX){
 pivot=focalMilliUnits>0?aimX:0.f;
 invD=focalMilliUnits>0?1000.f/focalMilliUnits:0.f;
 invFocal=invD/sc;
 level=0;submitted=0;threshold=65000;
 W=w;H=h;S=sc;sy=ys;cy=yc;se=es;ce=ec;ox=dx;oy=dy;cut=ct;ca=a;sa=b;cb=c;sb=d;plane=p;ax=sign;
 for(int i=0;i<w*(LIMIT-FIRST);i++){depth[i]=-1e7f;picks[i]=0;}
}
static inline U channel(F x){return (U)min(255.f,max(0.f,x));}
static inline U pack(F x,F y,F z){return 0xff000000u|(channel(z)<<16)|(channel(y)<<8)|channel(x);}
// Keep the original scalar evaluation order even if the optimizer can
// reassociate other terms. Depth ties also decide part and slot picking.
static inline F layerDepth(F z,F a,F b){
#pragma clang fp reassociate(off)
 return (z+a)+b;
}
static inline F lengthSquared(F nx,F ny,F nz){
#pragma clang fp reassociate(off)
 return ((ny*ny+.000001f)+nx*nx)+nz*nz;
}
static inline void tri(const Point *a,const Point *b,const Point *c,U mat,U pid){
 if(a->c&b->c&c->c)return;
 F dx1=b->x-a->x, dy1=b->y-a->y,dx2=c->x-a->x,dy2=c->y-a->y;
 F det=dx1*dy2-dy1*dx2;
 if(absf(det)<.002f)return;
 int x0=(int)max(0.f,__builtin_ceilf(min(a->x,min(b->x,c->x)))),x1=(int)min(W-1.f,__builtin_floorf(max(a->x,max(b->x,c->x))));
 if(x0>x1)return;
 int y0=(int)max(0.f,__builtin_ceilf(min(a->y,min(b->y,c->y)))),y1=(int)min(H-1.f,__builtin_floorf(max(a->y,max(b->y,c->y))));
#ifdef ATLAS_BAND
 if(y0<top)y0=top;
 if(y1>=bottom)y1=bottom-1;
#endif
 if(y0>y1)return;
 // Reject only when every tile crossed by the triangle already has
 // closer coverage on all pixels. Border tiles are not in the hierarchy.
 if(level && x1<(tiles<<3) && y1<(LIMIT&~7)){
  F high=max(a->z,max(b->z,c->z))+.02f;
  int i=(y0>>3)*tiles+(x0>>3);
  if(zmin[i]>high){
   if(((x0^x1)|(y0^y1))<8)return;
   if(x1-x0<128 && y1-y0<128){
    for(int j=y0>>3;j<=(y1>>3);j++)for(int k=x0>>3;k<=(x1>>3);k++)
     if(zmin[j*tiles+k]<=high)goto visiblePixel;
    return;
   }
  }
 }
 visiblePixel:;
 if(x0==x1 && y0==y1 && depth[BUFFER_ROW(y0)*W+x0]>max(a->z,max(b->z,c->z))+.02f)return;
 F inv=1.f/det,ux=dy2*inv,vx=-dy1*inv,uy=-dx2*inv,vy=dx1*inv;
 F z1=b->z-a->z,z2=c->z-a->z,nx1=b->nx-a->nx,nx2=c->nx-a->nx,ny1=b->ny-a->ny,ny2=c->ny-a->ny,nz1=b->nz-a->nz,nz2=c->nz-a->nz;
 F s1=b->s-a->s,s2=c->s-a->s,t1=b->t-a->t,t2=c->t-a->t;
 int test=(a->c|b->c|c->c)&1;
 for(int y=y0;y<=y1;y++){
  F u=ux*(x0-a->x)+uy*(y-a->y),v=vx*(x0-a->x)+vy*(y-a->y);
  int xs=x0,xe=x1;
  if(x1-x0>9){
   F low=0,high=x1-x0;
   if(ux>1e-8f)low=max(low,(-u-.00005f)/ux);else if(ux< -1e-8f)high=min(high,(-u-.00005f)/ux);
   if(vx>1e-8f)low=max(low,(-v-.00005f)/vx);else if(vx< -1e-8f)high=min(high,(-v-.00005f)/vx);
   if(ux+vx>1e-8f)high=min(high,(1.00005f-u-v)/(ux+vx));else if(ux+vx< -1e-8f)low=max(low,(1.00005f-u-v)/(ux+vx));
   if(low>high)continue;
   xs+=(int)low;xe=x0+(int)high;
   u+=ux*(xs-x0);v+=vx*(xs-x0);
  }
  for(int x=xs,k=BUFFER_ROW(y)*W+xs;x<=xe;x++,k++,u+=ux,v+=vx){
   if(u<-.00004f||v<-.00004f||u+v>1.00004f)continue;
   F z=layerDepth(a->z,z1*u,z2*v);
   if(z<=depth[k])continue;
#ifdef ATLAS_BAND
   // Band bounds change optimizer decisions. Match the scalar kernel's
   // rounding order for plane tests and quantized normal components.
   if(test&&(layerDepth(a->s,s1*u,s2*v)>0)&&(layerDepth(a->t,t1*u,t2*v)>0))continue;
   F nx=layerDepth(a->nx,nx1*u,nx2*v),ny=layerDepth(a->ny,ny1*u,ny2*v),nz=layerDepth(a->nz,nz1*u,nz2*v);
#else
   if(test&&(a->s+s1*u+s2*v>0)&&(a->t+t1*u+t2*v>0))continue;
   F nx=a->nx+nx1*u+nx2*v,ny=a->ny+ny1*u+ny2*v,nz=a->nz+nz1*u+nz2*v;
#endif
   F tone=a->tone+u*(b->tone-a->tone)+v*(c->tone-a->tone);
   if(invD){
    // Rotate the interpolated normal into the local eye-ray basis.
    F vx=(ox-x)*invFocal,vy=(y-oy)*invFocal;
    F vz=1.f/root(1.f+vx*vx+vy*vy);
    vx*=vz;vy*=vz;
    F h=nx*vx+ny*vy,t=nz+h/(1.f+vz);
    nx-=vx*t;ny-=vy*t;nz=h+nz*vz;
    // 1/w = 1 + (d/w)/distance.
    tone/=1.f+z*invFocal;
   }
   F fac=(nz<0?-127.f:127.f)/root(lengthSquared(nx,ny,nz));
   normals[k]=((U)(nx*fac+127.5f))|((U)(ny*fac+127.5f)<<8)|((U)(nz*fac+127.5f)<<16)|((U)(tone*255.f)<<24);
   surface[k]=mat;depth[k]=z;picks[k]=pid;
  }
 }
}
// Opt-in marker for explicit negative pick-code input (legacy JS uses positive part IDs).
API int sectionSlots(void){return 1;}
// instances are specified by a unit complex seed and angular step
API void draw(Vertex* src,int n,U* ix,int ni,int times,F cr,F sr,F cs,F ss,F xoff,F yoff,F zoff,U rgb,int id,int enable,F light){
 // Negative instance count maps the local shaft axis to engine -Y.
 int radial=times<0;
 if(radial)times=-times;
 int mode=enable?cut:0;
 if(submitted>threshold){captureTiles();threshold=submitted+threshold*4;}
 submitted+=times*(ni/3);
 // Instance bounds are valid for this call only, including temporary cut meshes.
 int check=(level||mode) && ni>=108 && times>=2;
 F x0=0,x1=0,y0=0,y1=0,z0=0,z1=0;
 if(check){
  x0=x1=src[0].x;y0=y1=src[0].y;z0=z1=src[0].z;
  for(int j=1;j<n;j++){
   x0=min(x0,src[j].x);x1=max(x1,src[j].x);
   y0=min(y0,src[j].y);y1=max(y1,src[j].y);
   z0=min(z0,src[j].z);z1=max(z1,src[j].z);
  }
 }
 for(int it=0;it<times;it++){
  if(check){
   // An entire convex box can be rejected only if all corners lie
   // strictly inside BOTH removed sector half-spaces (or behind the slice).
   int clipped=mode!=0;
   F u0=1.e9f,u1=-1.e9f,v0=u0,v1=u1,near=u1;
   for(int j=0;j<8;j++){
    F a=(j&1)?x0:x1,b=(j&2)?y0:y1,c=(j&4)?z0:z1;
    F x=a+xoff,y=b*cr-c*sr+yoff,z=b*sr+c*cr+zoff;
    if(radial){x=b*cr-c*sr+xoff;y=-a+yoff;}
    if(clipped){
     if(mode==1)clipped=(z*ca-y*sa>1.e-5f)&&(y*sb-z*cb>1.e-5f);
     else clipped=ax*(plane-x)>1.e-5f;
    }
    // Perspective extrema of a convex box in front of the eye still
    // occur at the corners. Test the same projection as the vertex pass.
    x-=pivot;
    F h=sy*x+cy*z,d=se*y+ce*h,k=invD?S/(1.f-d*invD):S;
    F u=ox+k*(cy*x-sy*z),v=oy-k*(ce*y-se*h);
    u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v);near=max(near,k*d);
   }
   if(clipped||u0>W||u1< -1||v0>LIMIT||v1< FIRST-1)goto nextInstance;
   if(level&&u0>=1&&v0>=FIRST+1&&u1+1<tiles*8&&v1+1<(LIMIT&~7)){
    int l=((int)(u0-1))>>3,r=((int)(u1+1))>>3;
    int lo=((int)(v0-1))>>3,hi=((int)(v1+1))>>3;
    for(int j=lo;j<=hi;j++)for(int k=l;k<=r;k++)if(zmin[j*tiles+k]<=near+.05f)goto visible;
    goto nextInstance;
   }
  }
  visible:;
  int all=63;
  for(int i=0;i<n;i++){
   Vertex v=src[i];Point *o=&work[i];
   F x=v.x+xoff,y=v.y*cr-v.z*sr+yoff,z=v.y*sr+v.z*cr+zoff;
   if(radial){x=v.y*cr-v.z*sr+xoff;y=-v.x+yoff;}
   F px=x-pivot,h=sy*px+cy*z,d=se*y+ce*h;
   F recip=invD?1.f/(1.f-d*invD):1.f;
   F k=S*recip;
   o->x=ox+k*(cy*px-sy*z);o->y=oy-k*(ce*y-se*h);o->z=k*d;
   F ny=v.ny*cr-v.nz*sr,nz=v.ny*sr+v.nz*cr,nh=sy*v.nx+cy*nz;
   if(radial){v.nx=ny;ny=-src[i].nx;nh=sy*v.nx+cy*nz;}
   o->nx=cy*v.nx-sy*nz;o->ny=ce*ny-se*nh;o->nz=se*ny+ce*nh;o->tone=v.tone*light;
   F f=mode==1?z*ca-y*sa:(mode==2?ax*(plane-x):-1.f);
   F g=mode==1?y*sb-z*cb:1.f;o->s=f;o->t=g;
   // Positive homogeneous weights preserve the two clipping signs.
   // Interpolate attributes/w. Normals can be normalized directly.
   if(invD){
    o->nx*=recip;o->ny*=recip;o->nz*=recip;
    o->s*=recip;o->t*=recip;o->tone*=recip;
   }
   o->c=(f>0&&g>0)|((o->x<0)<<1)|((o->x>W)<<2)|((o->y<FIRST)<<3)|((o->y>LIMIT)<<4);all&=o->c;
  }
  if(!all){
   const U pick=id<0?(U)(-id):((U)id<<12)|(U)it;
   for(int j=0;j<ni;j+=3)tri(&work[ix[j]],&work[ix[j+1]],&work[ix[j+2]],rgb,pick);
  }
  nextInstance:;
  F t=cr*cs-sr*ss;sr=cr*ss+sr*cs;cr=t;
 }
}
static inline F sq(F x){return x*x;}
static inline F band(F t,F w){F v=1.f/(1.f+sq(t*w));return v*v;}
API void shade(int hq,int sel,int tone){
 int d=hq? (int)max(3.f,min(S*.032f,23.f)) : 4;
 int off[]={1,-1,W,-W,d,-d,d*W,-d*W,d*(W+1),d*(1-W),-d*(1+W),d*(W-1)};
#ifdef ATLAS_BAND
 for(int y=out0,k=(out0-top)*W;y<out1;y++)
#else
 for(int y=0,k=0;y<H;y++)
#endif
 for(int x=0;x<W;x++,k++){
  U p=picks[k];
  if(!p){target[k]=0;continue;}
  U m=surface[k],n=normals[k];
  F nx=((int)(n&255)-127)/127.f,ny=((int)((n>>8)&255)-127)/127.f,nz=((int)((n>>16)&255)-127)/127.f;
  F v=(n>>24)/255.f;
  F rx=nx*nz*2.f,ry=ny*nz*2.f,rz=2.f*nz*nz-1.f;
  F edge=0,ao=0,shine=0;
  if(x>d&&x<W-d-1&&y>d&&y<H-d-1){
   int nTap=hq?12:4;
   for(int j=0;j<nTap;j++){
    int q=k+off[j];
    F z=depth[q]-depth[k];
    if(j<4){
     if(z>1.8f)edge+=.125f;
     if(z< -2.2f)shine+=.036f;
     if((picks[q]>>12)!=(p>>12))edge+=.038f;
    }else{
     F sx=(j==4||j==8||j==9)?d:(j==5||j==10||j==11)?-d:0;
     F sy=(j==6||j==8||j==11)?-d:(j==7||j==9||j==10)?d:0;
     F dot=nx*sx+ny*sy+nz*z;
     ao+=clip((dot-.35f)*(.88f/d))*(1.f-clip(absf(z)/(.21f*S)));
    }
   }
  }
  F occ=max(.36f,(1.f-min(.40f,edge))*(1.f-ao*.098f));
  F diffuse=.38f+.35f*max(0.f,-.52f*nx+.77f*ny+.42f*nz)+.18f*nz+.12f*ny;
  F fill=band(ry-.68f+rx*.22f,3.65f)*.58f+band(ry+.64f-rx*.19f,5.4f)*.38f+band(rx+.80f,4.4f)*.43f+band(ry+.18f,8.f)*.125f;
  F spec=band(ry-.76f+.28f*rx,11.f)*.55f+band(rx-.88f+.16f*ry,9.f)*.40f+band(ry+.72f,11.f)*.25f;
  F fres=sq(sq(1.f-nz));
  F focus=(m>>24)/255.f;
  F coeff=(diffuse+fill*focus+.14f*fres)*v*occ;
  F glint=(spec*focus*150.f+fres*42.f+shine*230.f)*occ*v;
  F r=((m>>16)&255)*coeff+glint*.96f,g=((m>>8)&255)*coeff+glint,b=(m&255)*coeff+glint*1.08f+5.f;
  if(hq){
   U hash=((U)(k+FIRST*W)*1597334677u)^(y*3812015801u);hash^=hash>>16;
   F noise=((int)(hash&15)-7)*.43f;r+=noise;g+=noise;b+=noise;
  }
  if((p>>12)==sel){r=r*.37f+9;g=g*.67f+86;b=b*.68f+91;}
  else if(tone){F f=tone*.01f;r=11.f+f*r;g=18.f+f*g;b=25.f+f*b;}
  target[k]=pack(r,g,b);
 }
}


#ifdef ATLAS_BAND
API U outputOffset(void){return (out0-top)*W*4;}
#endif
API U depthPtr(void){return (U)depth;}
API U surfacePtr(void){return (U)surface;}
API U normalPtr(void){return (U)normals;}
#ifdef ATLAS_LANE
typedef struct { U i; F depth; U surface,normals,id; } Sample;
API int fragments(Sample* dst,int capacity){
 int n=0;
 for(int i=0;i<W*H;i++)if(picks[i]){
  if(n==capacity)return -1;
  dst[n++]=(Sample){i,depth[i],surface[i],normals[i],picks[i]};
 }
 return n;
}
#endif
