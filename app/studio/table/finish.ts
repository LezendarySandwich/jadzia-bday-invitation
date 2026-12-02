import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const TAU=Math.PI*2;
export type Point=[number,number,number];
export const V=(p:Point)=>new T.Vector3(...p);
export const torus=(r:number,w:number,n=64)=>new T.TorusGeometry(r,w,5,n).rotateX(Math.PI/2);
export const turned=(profile:number[][],segments=48)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
export function curve(points:Point[],radius:number,steps=18,radial=6){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V)),steps,radius,radial,false);
}
export function tapered(a:Point,b:Point,r1:number,r2:number,sides=10){
  const start=V(a),end=V(b),axis=end.clone().sub(start);
  return new T.CylinderGeometry(r2,r1,axis.length(),sides)
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
    .translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
}
export function transform(position:Point=[0,0,0],rotation:Point=[0,0,0],scale:Point=[1,1,1]){
  return new T.Matrix4().compose(V(position),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),V(scale));
}
export class Parts {
  private items=new Map<T.Material,T.BufferGeometry[]>();
  add(geometry:T.BufferGeometry,material:T.Material,position:Point=[0,0,0],rotation:Point=[0,0,0],scale:Point=[1,1,1]){
    const g=geometry.clone().applyMatrix4(transform(position,rotation,scale));
    if(!g.index)g.setIndex(Array.from({length:g.getAttribute("position").count},(_,i)=>i));
    if(!g.getAttribute("uv"))g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count*2),2));
    let batch=this.items.get(material);if(!batch){batch=[];this.items.set(material,batch);}batch.push(g);
  }
  meshes(){
    const result:T.Mesh[]=[];
    for(const [material,items] of this.items){
      const geometry=mergeGeometries(items);items.forEach(g=>g.dispose());
      if(geometry){const m=new T.Mesh(geometry,material);m.castShadow=!material.transparent;m.receiveShadow=true;result.push(m);}
    }
    this.items.clear();return result;
  }
}
function physical(color:string,roughness:number,metalness=0){
  return new T.MeshStandardMaterial({color,roughness,metalness});
}
export function makeMaterials(onReady?:()=>void,isDisposed:()=>boolean=()=>false){
  const loader=new T.TextureLoader(),maxAniso=4;
  const interested=new Map<string,T.MeshStandardMaterial[]>();
  function pbr(m:T.MeshStandardMaterial,key:string,repeats:Point,bump:number){
    m.normalScale.setScalar(bump);
    const readers=interested.get(key);
    if(readers){readers.push(m);return m;}
    const materials=[m];interested.set(key,materials);
    for(const role of ["color","normal"] as const) {
      const map=loader.load("/materials/"+key+"-"+role+".webp",texture=>{
        if(isDisposed()){texture.dispose();return;}
        texture.colorSpace=role==="color"?T.SRGBColorSpace:T.NoColorSpace;
        texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(repeats[0],repeats[1]);texture.anisotropy=maxAniso;
        for(const mat of materials){
          if(role==="color")mat.map=texture;else mat.normalMap=texture;
          mat.needsUpdate=true;
        }
        onReady?.();
      },undefined,()=>{map.dispose();});
    }
    return m;
  }
  const walnut=pbr(physical("#aa8980",.40),"walnut",[1.5,1.4,1],.25);
  const chairwood=pbr(physical("#a47a61",.33),"walnut",[.8,1,1],.12);
  const leather=pbr(physical("#df7189",.55),"leather",[1.1,1.3,1],.30);
  const linen=pbr(physical("#9b4c58",.93),"linen",[.65,1.45,1],.43);linen.side=T.DoubleSide;
  const turnback=pbr(physical("#ac5968",.91),"linen",[.65,1.45,1],.43);turnback.side=T.DoubleSide;
  const runner=pbr(physical("#f5dfcb",.92),"linen",[.85,4.4,1],.27);runner.side=T.DoubleSide;
  const clay=physical("#fbf5e7",.29),charger=physical("#ebe2cf",.32);
  const glaze=document.createElement("canvas");glaze.width=glaze.height=512;
  const coat=glaze.getContext("2d")!;coat.fillStyle="#f0e8d4";coat.fillRect(0,0,512,512);
  let seed=83921;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<1400;i++){
    coat.fillStyle=i%2?"rgba(116,95,71,.12)":"rgba(180,156,126,.20)";
    coat.fillRect(random()*512,random()*512,random()*1.4+.4,random()*.8+.4);
  }
  for(const [radius,width,color] of [[241,2.3,"#a18b66"],[234,1.3,"#788474"]] as const){
    coat.beginPath();coat.arc(256,256,radius,0,TAU);coat.lineWidth=width;coat.strokeStyle=color;coat.stroke();
  }
  const slip=new T.CanvasTexture(glaze);slip.colorSpace=T.SRGBColorSpace;slip.anisotropy=4;clay.map=charger.map=slip;
  return {walnut,chairwood,leather,linen,turnback,runner,
    edge:physical("#513028",.37), seam:physical("#a47770",.65),ribbon:physical("#91565d",.84),
    gold:physical("#c0a276",.31,.83),silver:physical("#d4cec3",.21,.88),
    plate:clay,rim:charger,
    ink:physical("#595f51",.46),wax:physical("#f0e0c1",.54),char:physical("#312126",.87),
    crystal:new T.MeshPhysicalMaterial({color:"#fcf8ee",transmission:1,thickness:.085,ior:1.5,roughness:.05,metalness:0,envMapIntensity:1.06}),
    amber:new T.MeshPhysicalMaterial({color:"#ad784b",transmission:.55,thickness:.16,ior:1.36,roughness:.07,metalness:0}),
  };
}
export type Palette=ReturnType<typeof makeMaterials>;
export function dish(profile:number[][],sides:number,flute=0,leaves=20){
  const g=turned(profile,sides),pos=g.attributes.position,uv=g.attributes.uv,r=Math.max(...profile.map(a=>a[0]));
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),a=Math.atan2(z,x),p=Math.hypot(x,z)/r;
    const f=1+flute*Math.cos(a*leaves)*p**4;
    pos.setX(i,x*f);pos.setZ(i,z*f);uv.setXY(i,.5+x/(2*r),.5+z/(2*r));
  }
  g.computeVertexNormals();return g;
}
export function buildSurface(m:Palette){
  const parts=new Parts(),group=new T.Group();
  parts.add(dish([[.002,-.155],[2.99,-.155],[3.065,-.128],[3.093,-.088],[3.097,-.04],[3.081,-.013],[3.05,0],[.002,0]],112),m.walnut);
  parts.add(turned([[2.81,-.35],[2.85,-.345],[2.89,-.309],[2.902,-.19],[2.94,-.164],[2.965,-.153]],96),m.edge);
  parts.add(torus(3.083,.005,112),m.gold,[0,-.109,0]);
  const column=turned([[.51,0],[.70,.025],[.75,.06],[.69,.10],[.54,.14],[.47,.23],[.38,.40],[.35,.62],[.37,.79],[.45,.91],[.57,.99],[.79,1.06],[.8,1.12]],56);
  parts.add(column,m.chairwood,[0,-1.32,0]);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.29;
    const pts:Point[]=[[0,-1.08,0],[.52*Math.sin(a),-1.18,.52*Math.cos(a)],[.92*Math.sin(a),-1.29,.92*Math.cos(a)],[1.22*Math.sin(a),-1.29,1.22*Math.cos(a)]];
    parts.add(curve(pts,.085,16,8),m.chairwood);
  }
  group.add(...parts.meshes());
  // A long woven strip breaks the rim and falls over the table on both sides.
  const across=.79,nx=12,ny=104,points:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const t=j/ny*2-1,u=i/nx*2-1,s=t*3.92;
    const edge=Math.sqrt(3.189**2-(u*across/2)**2),bend=.082;
    const straight=edge-bend,extra=Math.max(0,Math.abs(s)-straight);
    const arc=Math.min(Math.PI/2,extra/bend),tail=Math.max(0,extra-bend*Math.PI/2),drop=tail/.7;
    const z=Math.sign(s)*(Math.min(Math.abs(s),straight)+bend*Math.sin(arc)+tail*.04+.018*Math.sin(u*7+.5)*drop);
    const x=u*across*.5*(1-.095*drop)+.024*Math.sin(z*1.3)*u;
    const y=.023+.005*Math.cos(12*u+.7*s)+.003*Math.cos(s*6-u*3)-bend*(1-Math.cos(arc))-tail+.02*Math.sin(8*u)*drop;
    points.push(x,y,z);uv.push(i/nx,j/ny*3.05);
    if(j<ny&&i<nx){const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1);}
  }
  const fabric=new T.BufferGeometry();fabric.setAttribute("position",new T.Float32BufferAttribute(points,3));fabric.setAttribute("uv",new T.Float32BufferAttribute(uv,2));fabric.setIndex(indices);fabric.computeVertexNormals();
  const runner=new T.Mesh(fabric,m.runner);runner.rotation.y=.32;runner.castShadow=runner.receiveShadow=true;group.add(runner);
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d")!,falloff=ctx.createRadialGradient(128,128,1,128,128,127);
  falloff.addColorStop(0,"rgba(41,23,26,.78)");falloff.addColorStop(.48,"rgba(50,30,33,.67)");
  falloff.addColorStop(.73,"rgba(42,24,29,.45)");falloff.addColorStop(.88,"rgba(35,19,24,.17)");falloff.addColorStop(1,"rgba(34,18,24,0)");
  ctx.fillStyle=falloff;ctx.fillRect(0,0,256,256);
  const floorMap=new T.CanvasTexture(canvas);floorMap.colorSpace=T.SRGBColorSpace;
  const pool=new T.Mesh(new T.PlaneGeometry(12.1,11.4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:floorMap,transparent:true,depthWrite:false,toneMapped:false}));
  pool.position.y=-1.402;pool.renderOrder=-3;group.add(pool);
  const plane=new T.Mesh(new T.PlaneGeometry(15,15).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.32}));plane.position.y=-1.393;plane.renderOrder=-2;plane.receiveShadow=true;group.add(plane);
  group.name="Walnut pedestal table with a draped linen runner";return group;
}
