import { seatCount, seatAngleStep } from "../../seating";
import * as T from "three";
import { curve,dish,Parts,tapered,torus,turned,type Palette } from "./finish";

export const plateRadius=2.43,cardRadius=1.82;
export function shadowPaint(){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d")!,g=ctx.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,"rgba(32,15,18,.65)");g.addColorStop(.57,"rgba(32,15,18,.55)");g.addColorStop(.81,"rgba(32,15,18,.33)");g.addColorStop(1,"rgba(32,15,18,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  return new T.MeshBasicMaterial({color:"#000000",map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:.8});
}
function fork(parts:Parts,m:Palette){
  const x=-.53;
  parts.add(tapered([x,.04,.263],[x,.053,-.105],.014,.009),m.silver);
  parts.add(new T.SphereGeometry(1,10,6),m.silver,[x,.039,.217],[0,0,0],[.025,.011,.093]);
  parts.add(new T.SphereGeometry(1,10,6),m.silver,[x,.058,-.133],[0,0,0],[.048,.011,.045]);
  for(const xOffset of [-.036,-.012,.012,.036]){
    parts.add(curve([[x+xOffset,.057,-.143],[x+xOffset,.055,-.180],[x+xOffset,.064,-.222],[x+xOffset,.064,-.256]],.005,5,5),m.silver);
  }
}
function knife(parts:Parts,m:Palette){
  const x=.53;
  const blade=new T.Shape();
  blade.moveTo(-.014,.045);blade.lineTo(-.014,-.242);blade.quadraticCurveTo(.007,-.286,.033,-.244);
  blade.quadraticCurveTo(.048,-.142,.033,-.032);blade.lineTo(.015,.052);blade.closePath();
  parts.add(new T.ExtrudeGeometry(blade,{depth:.006,bevelEnabled:false}).rotateX(Math.PI/2),m.silver,[x,.047,0]);
  parts.add(new T.SphereGeometry(1,10,6),m.silver,[x,.040,.172],[0,0,0],[.025,.014,.147]);
}
function clothPoint(u:number,t:number,lower:boolean){
  // Two corners fan out to different lengths. The middle gathers through the
  // ring; the raised ridges continue through the mouth instead of ending there.
  const back=-.30+.041*u,front=lower?.20+.075*u:.285-.105*u;
  const z=back+(front-back)*t;
  const gather=Math.exp(-((z+.022)**2)/.0058);
  const width=.160-.094*gather-.017*t;
  const x=u*width+.023*Math.sin(7*z)+.010*t*t;
  const furrow=.018*(1+Math.cos(2.13*Math.PI*u+.67*Math.sin(6*z)+.4));
  const spine=.037*gather*(1-u*u)+.040*Math.exp(-((u+.25+.17*Math.sin(4*z))**2)/.080);
  const lift=.017+.007*Math.sin(10*z+u)+furrow+spine+(lower?-.012:0);
  return [x+(lower?.009:0),lift,z+.010*(1-u*u)*Math.sin(z*8)] as [number,number,number];
}
function linen(lower:boolean,hem=false){
  const columns=16,rows=hem?1:25;
  const g=new T.PlaneGeometry(1,1,columns,rows).rotateX(-Math.PI/2);
  const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,t=p.getZ(i)+.5,along=hem?.962+t*.013:t;
    const v=clothPoint(u,along,lower);
    p.setXYZ(i,v[0],v[1]+(hem?.0023:0),v[2]);
    uv.setXY(i,u*.5+.5,along);
  }
  g.computeVertexNormals();return g;
}
export function buildSettings(m:Palette){
  const parts=new Parts(),shadow=shadowPaint(),flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  parts.add(flat,shadow,[0,.024,0],[0,0,0],[1.07,1,1.07]);
  parts.add(dish([[.001,0],[.25,0],[.34,.006],[.42,.030],[.470,.044],[.481,.052],[.478,.060],[.45,.057],[.36,.026],[.27,.014],[.001,.014]],64,.008,16),m.rim,[0,.027,0]);
  parts.add(dish([[.001,0],[.22,0],[.277,.007],[.326,.021],[.384,.041],[.395,.048],[.393,.055],[.377,.052],[.297,.026],[.22,.014],[.001,.014]],64,.013,16),m.plate,[0,.057,0]);
  parts.add(linen(true),m.turnback,[-.012,.083,.018],[0,-.35,0]);
  parts.add(linen(false),m.linen,[-.012,.083,.018],[0,-.35,0]);
  parts.add(linen(false,true),m.ribbon,[-.012,.083,.018],[0,-.35,0]);
  const band=turned([[.086,-.039],[.095,-.039],[.099,-.034],[.098,-.029],[.096,-.025],[.097,.026],[.099,.031],[.098,.036],[.094,.039],[.086,.039],[.086,-.039]],36).rotateX(Math.PI/2);
  parts.add(band,m.gold,[-.011,.149,-.005],[0,-.35,0],[1,.70,1]);
  fork(parts,m);knife(parts,m);
  const stem=turned([[.001,0],[.084,0],[.097,.004],[.102,.012],[.091,.017],[.026,.026],[.011,.045],[.011,.144],[.017,.16],[.060,.178],[.094,.203],[.123,.257],[.130,.315],[.121,.372],[.106,.413],[.102,.413],[.116,.372],[.124,.315],[.117,.257],[.087,.203],[.052,.182],[.012,.164]],28);
  const gx=.595,gz=-.335;
  parts.add(flat,shadow,[gx,.021,gz],[0,0,0],[.26,1,.26]);
  parts.add(stem,m.crystal,[gx,.024,gz]);
  parts.add(torus(.104,.0025,40),m.rim,[gx,.438,gz]);
  const pose=new T.Object3D(),root=new T.Group();
  for(const source of parts.meshes()){
    const batch=new T.InstancedMesh(source.geometry,source.material,seatCount);
    batch.castShadow=source.castShadow && source.material!==m.crystal;
    batch.receiveShadow=true;
    for(let i=0;i<seatCount;i++){
      const yaw=i*seatAngleStep;
      pose.position.set(Math.sin(yaw)*plateRadius,0,Math.cos(yaw)*plateRadius);pose.rotation.set(0,yaw,0);pose.updateMatrix();batch.setMatrixAt(i,pose.matrix);
    }
    root.add(batch);
  }
  root.name="Ceramic place settings with crystal wine glasses and folded linen";
  return root;
}
