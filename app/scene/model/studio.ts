import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type P = [number, number, number];
type Material = T.Material;
const one: P = [1, 1, 1];
const zero: P = [0, 0, 0];
export const TAU = Math.PI * 2;
export const box = new T.BoxGeometry(1, 1, 1);
export const ball = new T.SphereGeometry(1, 10, 6);
export const cylinder = new T.CylinderGeometry(1, 1, 1, 16);
export const fineCylinder = new T.CylinderGeometry(1, 1, 1, 10);
export const v = (point: P) => new T.Vector3(...point);
export const lathe = (points: number[][], segments = 48) =>
  new T.LatheGeometry(points.map(([r,y]) => new T.Vector2(r,y)), segments);
export function transform(pos: P = zero, scale: P = one, rot: P = zero) {
  return new T.Matrix4().compose(v(pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), v(scale));
}
export function ring(radius: number, thickness: number, segments=64) {
  return new T.TorusGeometry(radius, thickness, 4, segments).rotateX(Math.PI / 2);
}
export function tube(points: P[], radius: number, steps = 20, sides = 5) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)), steps, radius, sides, false);
}
export function rod(a: P,b: P,r: number,top=r,sides=8) {
  const start=v(a), end=v(b), direction=end.clone().sub(start);
  const g=new T.CylinderGeometry(top,r,direction.length(),sides);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
  const p=start.add(end).multiplyScalar(.5);
  return g.applyQuaternion(q).translate(p.x,p.y,p.z);
}
export class Studio {
  private geometries = new Map<Material,T.BufferGeometry[]>();
  parent: T.Matrix4 = new T.Matrix4();
  add(g:T.BufferGeometry,m:Material,p:P=zero,s:P=one,r:P=zero) {
    const geom=g.clone().applyMatrix4(this.parent.clone().multiply(transform(p,s,r)));
    if (!geom.index) {
      const indices=Array.from({length:geom.attributes.position.count},(_,i)=>i);
      geom.setIndex(indices);
    }
    if (!geom.attributes.uv) {
      geom.setAttribute("uv",new T.BufferAttribute(new Float32Array(geom.attributes.position.count*2),2));
    }
    let list=this.geometries.get(m);
    if (!list) {list=[]; this.geometries.set(m,list);}
    list.push(geom);
  }
  with(matrix:T.Matrix4,fn:()=>void) {
    const prev=this.parent;
    this.parent=prev.clone().multiply(matrix);
    fn();
    this.parent=prev;
  }
  group() {
    const root=new T.Group();
    for (const [material,geos] of this.geometries) {
      const combined=mergeGeometries(geos);
      if (!combined) continue;
      const mesh=new T.Mesh(combined,material);
      mesh.castShadow=!material.transparent;
      mesh.receiveShadow=true;
      root.add(mesh);
      for (const geom of geos) geom.dispose();
    }
    this.geometries.clear();
    return root;
  }
}
export function random(seed:number) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export function texture(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");
  if (ctx) paint(ctx);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping; map.anisotropy=4;
  return map;
}
export const material = (color:T.ColorRepresentation, roughness=.65, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
