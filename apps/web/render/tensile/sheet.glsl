// Draws a part at several stages of the pull side by side, see components/tensile/sheet.ts.
uniform vec4 seen; // one stage in metres: left, top, width, height
uniform vec3 sheet; // columns, rows, stages
uniform float poses[32]; // how far the machine has pulled at each stage
int stage; float pulled; // what is being drawn; the stage is -1 where the sheet has no more of them
vec2 looked(vec2 u){ vec2 at=vec2(u.x,1.-u.y)*sheet.xy,cell=floor(at); at-=cell;
 stage=int(cell.y*sheet.x+cell.x); if(stage>=int(sheet.z)) stage=-1; pulled=poses[max(stage,0)];
 return vec2(seen.x+at.x*seen.z,seen.y-at.y*seen.w); }
