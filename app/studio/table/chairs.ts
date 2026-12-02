import { seatCount, seatAngleStep } from "../../seating";
import * as T from "three";
import { shadowPaint } from "./settings";
import { curve,dish,Parts,tapered,torus,type Palette,type Point } from "./finish";

const floor=-1.38;
export const chairRadius=3.49;
function crescent(inner:boolean){
  // A steam-bent walnut shell cradles the leather insert. It curves toward
  // the table on both sides of the sitter and remains open below the back.
  const n=32,m=7,p:number[]=[],uv:number[]=[],index:number[]=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=i/n*2-1,v=j/m, a=u*(inner?1.095:1.19);
    const cx=Math.sin(a),cz=Math.cos(a), soft=1-u*u;
    const y=1.14+.14*soft+(.24+.066*soft)*v+(inner?.014:0);
    const swell=inner?-.050-.032*Math.sin(v*Math.PI)*Math.max(0,1-u**8):.006;
    p.push(cx*(.515+swell),y,cz*(.422+swell)+.015+.075*v);
    uv.push(i/n,v);
    if(i<n&&j<m){const h=j*(n+1)+i,k=h+n+1;index.push(h,h+1,k,h+1,k+1,k);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
function frameCurve(atTop:boolean):Point[]{
  const result:Point[]=[];
  for(let i=0;i<=16;i++){
    const u=i/8-1,a=u*1.19,soft=1-u*u;
    result.push([Math.sin(a)*.515,1.14+.14*soft+(atTop?.24+.066*soft:0),Math.cos(a)*.428+.015+(atTop?.075:0)]);
  }
  return result;
}
function chairParts(m:Palette){
  const parts=new Parts();
  m.chairwood.side=m.leather.side=T.DoubleSide;
  for(const side of [-1,1]){
    // The rear stiles continue past the seat into the curved backrest.
    parts.add(tapered([side*.41,.02,-.378],[side*.317,.774,-.25],.039,.055),m.chairwood);
    parts.add(tapered([side*.415,.022,.43],[side*.326,.79,.245],.036,.055),m.chairwood);
    parts.add(curve([[side*.33,.74,.243],[side*.350,.894,.259],[side*.353,1.085,.291],[side*.36,1.248,.321],[side*.351,1.425,.342]],.044,20,9),m.chairwood);
    for(const z of [-.378,.43]){
      parts.add(tapered([side*.412,.014,z],[side*.41,.046,z],.040,.039),m.gold);
    }
  }
  parts.add(curve([[-.32,.74,-.27],[-.35,.72,-.08],[-.34,.72,.21],[-.27,.74,.28]],.052),m.chairwood);
  parts.add(curve([[.32,.74,-.27],[.35,.72,-.08],[.34,.72,.21],[.27,.74,.28]],.052),m.chairwood);
  parts.add(crescent(false),m.chairwood);parts.add(crescent(true),m.leather);
  parts.add(curve(frameCurve(true),.035,36,8),m.chairwood);
  parts.add(curve(frameCurve(false),.029,36,7),m.chairwood);
  // The welt follows the thick upholstered seat and leaves a slim dark reveal.
  const cushion=dish([[.001,0],[.89,0],[.975,.028],[1,.070],[.996,.11],[.956,.146],[.8,.158],[.50,.149],[.001,.143]],48);
  parts.add(cushion,m.leather,[0,.72,0],[0,0,0],[.459,1,.393]);
  parts.add(torus(1,.012,48),m.seam,[0,.83,0],[0,0,0],[.453,.67,.389]);
  const contact=shadowPaint();contact.opacity=.82;
  parts.add(new T.PlaneGeometry(1.28,1.19).rotateX(-Math.PI/2),contact,[0,-.009,.035]);
  return parts.meshes();
}
export function buildChairs(m:Palette){
  const group=new T.Group(),deltas=Array<number>(seatCount).fill(-5),stamp=new T.Object3D();
  const batches=chairParts(m).map(source=>{
    const mesh=new T.InstancedMesh(source.geometry,source.material,seatCount);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.castShadow=source.castShadow;mesh.receiveShadow=true;if(!source.castShadow)mesh.renderOrder=-1;mesh.name="Curved walnut and leather dining chairs";group.add(mesh);return mesh;
  });
  function update(own:number|null,hover:number|null,dt:number,reduced:boolean){
    const step=reduced?1:1-Math.exp(-Math.min(.2,dt)*7);
    for(let i=0;i<seatCount;i++){
      const target=i+1===own?.39:i+1===hover?.14:0;
      const offset=deltas[i]<-1?target:T.MathUtils.lerp(deltas[i],target,step);
      if(Math.abs(deltas[i]-offset)<.0001)continue;
      deltas[i]=offset;
      const yaw=i*seatAngleStep;
      stamp.position.set(Math.sin(yaw)*(chairRadius+offset),floor,Math.cos(yaw)*(chairRadius+offset));
      stamp.rotation.set(0,yaw+offset*.145,0);stamp.updateMatrix();
      for(const batch of batches){batch.setMatrixAt(i,stamp.matrix);batch.instanceMatrix.needsUpdate=true;}
    }
  }
  update(null,null,0,true);return {group,update,deltas};
}
