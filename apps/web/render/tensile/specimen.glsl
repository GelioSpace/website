// The number 404 cut out of a steel plate, at every stage of being pulled apart, side by side on one sheet.
uniform vec4 steel; // length, even stretch, where it tears and how far around that it thins
uniform vec3 hold; // the lower grip, the upper one at rest, how much of the plate is inside it
int torn(){ int last=int(sheet.z)-1; return stage==last?2:stage==last-1?1:0; } // 1 the lower half after the tear, 2 the upper one, 0 whole

/* The same stretch as in specimen.ts: where a point of the plate is now, and how strained it is there. */
vec2 stretched(float y){ float s=1./(1.+exp((steel.z-y/steel.x)/steel.w)),even=min(pulled,steel.y),local=max(0.,pulled-steel.y);
 return vec2(y+even*y/steel.x+local*s,(even+local*s*(1.-s)/steel.w)/steel.x); }
float before(float y){ float a=-.01,b=.45; for(int i=0;i<13;i++){ float c=.5*(a+b); if(stretched(c).x<y) a=c; else b=c; } return .5*(a+b); }

float rect(vec2 p,vec2 a,vec2 b){ vec2 q=abs(p-.5*(a+b))-.5*(b-a); return length(max(q,0.))+min(max(q.x,q.y),0.); }
float octagon(vec2 q,vec2 b,float c){ q=abs(q)-b; return max(max(q.x,q.y),(q.x+q.y+c)*.7071); }
float behind(vec2 p,vec2 a,vec2 b){ vec2 e=normalize(b-a); return dot(p-a,vec2(e.y,-e.x)); } // negative on the left of ab
float four(vec2 p,float w){
 float d=rect(p,vec2(.09-.017*w,.005),vec2(.09+.017*w,steel.x-.005));
 d=min(d,rect(p,vec2(0,.152),vec2(.126,.186)));
 return min(d,max(max(behind(p,vec2(.037,.186),vec2(.092,.335)),-behind(p,vec2(0,.186),vec2(.06,.335))),max(max(.17-p.y,-p.x),p.y-.335))); }
float plate(vec3 p){ // p.y from the lower grip, before the stretch
 float w=pow(1.+stretched(p.y).y,-.6); vec2 q=p.xy; float l=steel.x;
 float d=min(four(q-vec2(-.212,0),w),four(q-vec2(.086,0),w));
 vec2 o=q-vec2(0,.5*l); float h=.5*l-.045;
 d=min(d,max(octagon(o,vec2(.046+.017*w,h),.03),-octagon(o,vec2(.046-.017*w,h-.034),.016)));
 d=min(d,rect(vec2(abs(q.x),q.y),vec2(-.222,0),vec2(.222,.026)));
 d=min(d,rect(q,vec2(-.222,l-.026),vec2(.222,l+hold.z)));
 d=min(d,min(rect(q,vec2(-.014,.02),vec2(.014,.06)),rect(q,vec2(-.014,l-.06),vec2(.014,l-.02))));
 vec2 e=vec2(d,abs(p.z)-.015*w)+.0012; return length(max(e,0.))+min(max(e.x,e.y),0.)-.0012; }
/* Grains pulled out of each other: the tear is ragged, and a bit of a cone on every bar. */
float tear(vec3 p){ return steel.z*steel.x+.016*(noise(vec3(p.x*95.,3.,p.z*60.))-.5)+.005*(noise(vec3(p.x*420.,9.,p.z*420.))-.5); }

/* 1 the face of the plate, 2 the tear, 3 the machine around, which only casts shadows and reflections */
float whole(vec3 p,out int m){
 m=1; if(stage<0) return 1e3;
 vec3 q=p-vec3(0,hold.x,0); float top=hold.y-hold.x;
 float d=box(q-vec3(0,.5*(top+pulled+hold.z),0),vec3(.224,.5*(top+pulled+hold.z),.016),0.);
 if(d<.02){ q.y=before(q.y); d=plate(q); int part=torn(); if(part>0){ float c=(q.y-tear(q))*(part==1?1.:-1.); if(c>d){ m=2; d=c; } d*=.75; } }
 if(!direct){ float r=box(p-vec3(0,hold.x-.19,0),vec3(.23,.19,.178),.003);
  r=min(r,box(p-vec3(0,hold.y+pulled+.2,0),vec3(.23,.2,.178),.003)); r=min(r,length(vec2(abs(p.x)-.3,p.z))-.055);
  if(r<d){ d=r; m=3; } }
 return d; }

void paint(vec3 p,inout vec3 n,int m,out vec3 al,out float ro,out float f0){
 if(m==3){ al=vec3(.15,.16,.12); ro=.5; f0=.04; return; }
 vec3 q=vec3(p.x,before(p.y-hold.x),p.z); float strain=stretched(q.y).y;
 if(m==2){ float g=noise(q*vec3(900.,500.,900.)); n=normalize(n+.9*(vec3(noise(q*700.),noise(q*700.+9.),noise(q*700.+5.))-.47)); al=vec3(.2,.195,.19)*(.5+g); ro=.5; f0=.35; return; }
 float big=fbm(q*9.+4.),fine=fbm(q*60.); bool face=abs(n.z)>.7;
 vec3 plain=n;
 // ground along the plate, so the light smears across the scratches; the edge has the ribs of the cutter
 float scratch=noise(vec3(q.x*26.,q.y*1500.,2.))*.6+noise(vec3(q.x*90.+q.y*40.,q.y*700.,7.))*.4;
 if(face) n=normalize(n+vec3(.05*(big-.45)+.04*(rnd()-.5),.16*(scratch-.5)+.3*(rnd()-.5),0)+vec3(0,.1*(noise(vec3(p.x*3.,q.y*14.,1.))-.5),0));
 else n=normalize(n+vec3(0,.35*(noise(vec3(q.x*60.,q.y*480.,p.z*25.))-.5),0));
 float peel=smoothstep(.5,1.6,strain); // strongly stretched steel goes matt, like orange peel
 n=normalize(n+peel*.28*(vec3(noise(q*330.),noise(q*330.+7.),noise(q*330.+3.))-.5));
 float stain=smoothstep(.5,.66,fbm(q*21.+11.)*.75+big*.35);
 al=mix(vec3(.3,.3,.3),vec3(.16,.1,.06),stain*.6)*mix(.8,1.1,fine); ro=mix(.24,.4,max(stain,peel)); f0=mix(.62,.3,stain)*(.75+.5*scratch);
 // yellow paint: it does not stretch, so it cracks across the pull and comes off where the steel thins
 float cracks=fbm(vec3(q.x*38.,q.y*150.,p.z*38.))+.25*(big-.45);
 if(strain*.42<cracks-.12+(face?0.:-.05)&&fbm(q*27.+3.)<.66){ al=vec3(.86,.5,.012)*mix(.75,1.05,fine)*mix(1.,.72,smoothstep(.45,.7,big)); ro=.33; f0=.045; n=normalize(mix(plain,n,.25)); }
}
