// The black bellows between the cylinder and the beam that goes up.
uniform vec4 ends; // the bottom and the top at rest

/* 0 the machine around, which hides the bellows but is not drawn, 3 the bellows */
float whole(vec3 p,out int m){
 m=3; if(stage<0) return 1e3;
 float top=ends.y+pulled,fold=(top-ends.x)/12.,l=length(p.xz);
 // a pleat keeps its length, so the folds get shallower as they open
 float deep=sqrt(.026*.026-.25*fold*fold),wave=abs(fract((p.y-ends.x)/fold)-.5)*2.;
 wave=sqrt(wave*wave+.012)-.04; // round edges
 float d=rod(l,p.y,.117+deep*(1.-wave),ends.x-.006,top+.02,.001)*.5*fold/.026;
 float near=abs(l-.13)-.02; if(near>.01) d=max(d,near*.8);
 float r=box(p-vec3(0,top+.11,0),vec3(.245,.11,.16),.01); r=min(r,box(p-vec3(0,2.86,0),vec3(.375,.16,.2),.008));
 r=min(r,rod(l,p.y,.118,ends.x-.3,ends.x,.006)); r=min(r,rod(length(vec2(abs(p.x)-.175,p.z)),p.y,.03,2.15,top+.1,.002));
 if(r<d){ d=r; m=0; }
 return d; }
void paint(vec3 p,inout vec3 n,int m,out vec3 al,out float ro,out float f0){
 if(m==0){ al=vec3(.15,.16,.12); ro=.5; f0=.04; return; }
 float dust=smoothstep(.2,.9,n.y)*(.4+fbm(p*24.)); // it lies on what faces up
 al=mix(vec3(.022,.021,.02)*mix(.7,1.6,fbm(p*31.)),vec3(.1,.09,.075),dust*.55); ro=.4+.2*dust; f0=.04; }
