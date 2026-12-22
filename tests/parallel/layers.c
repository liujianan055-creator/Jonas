// Compile separately from raster.c so adding these accessors does not
// change the optimizer's arithmetic order in the rasterizer.
#define API __attribute__((visibility("default")))
typedef unsigned int U;
typedef float F;
extern U surface[],picks[],normals[];
extern F depth[];
extern int W,H;
// Imported fragments stay unshaded until depth has been resolved in submission order.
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
