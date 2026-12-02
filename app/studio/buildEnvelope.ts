import * as T from "three";
import { glassRibbon } from "./envelope/glass";
import { foldedPaper } from "./envelope/paper";
import { waxSeal } from "./envelope/wax";

export type EnvelopeFrame = {
  time: number;
  dt: number;
  open: number;
  tiltX: number;
  tiltY: number;
  reduced: boolean;
};

const smooth = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b);

/** Centred in XY, with the sealed face towards +Z. open is normalized opening time. */
export function buildEnvelope() {
  const group = new T.Group(), stationery = new T.Group(), pocket = new T.Group();
  group.name = "Floating letter and glass";stationery.name = "Floating stationery";
  const paper = foldedPaper(), seal = waxSeal(), ribbon = glassRibbon();
  seal.group.position.set(.008, -.114, .077);
  seal.group.rotation.z = -.12;
  pocket.add(paper.back,paper.flap);
  stationery.add(pocket,paper.insert,seal.group);
  group.add(ribbon.group,stationery);
  let tx = 0, ty = 0;
  function update({ time, dt, open, tiltX, tiltY, reduced }: EnvelopeFrame) {
    const progress = T.MathUtils.clamp(open, 0, 1);
    const travel = smooth(.24,1,progress);
    const ease = reduced ? 1 : 1 - Math.exp(-Math.max(.001,dt) * 6.7);
    tx += ((reduced ? 0 : tiltX) - tx) * ease;
    ty += ((reduced ? 0 : tiltY) - ty) * ease;
    const idle = reduced ? 0 : time;
    stationery.position.y = (reduced ? 0 : .052 * Math.sin(idle * .77)) * (1-travel);
    stationery.rotation.set(-.018 + ty*.064*(1-travel), -.09 + tx*.115*(1-travel), -.04 + (reduced?0:.012*Math.sin(idle*.4))*(1-travel));
    ribbon.mesh.rotation.z = idle * .11 + .26;
    ribbon.mesh.rotation.y = .08 + .075 * Math.sin(idle * .19);
    ribbon.group.position.z = -.73 - .54 * travel;
    const hinge = smooth(.035,.705,progress);
    paper.flap.rotation.x = -hinge * (Math.PI * .945) - Math.sin(hinge*Math.PI)*.10;
    pocket.position.set(0,-1.16*travel,-.65*travel);
    pocket.rotation.z = -.07*travel;
    const lift = smooth(.19,.77,progress), forward = smooth(.47,1,progress);
    paper.insert.position.set(.055*forward, -.02 + 1.42*lift - 1.14*forward, -.056 + 1.48*forward);
    paper.insert.rotation.set(.095*Math.sin(lift * Math.PI) - .035*forward,.075*Math.sin(forward*Math.PI),-.045*Math.sin(forward*Math.PI));
    seal.update(progress);
  }
  update({time:0,dt:0,open:0,tiltX:0,tiltY:0,reduced:true});
  function dispose() {
    const geometries = new Set<T.BufferGeometry>(),materials = new Set<T.Material>(),textures = new Set<T.Texture>();
    group.traverse(node=>{
      if (!(node instanceof T.Mesh)) return;
      geometries.add(node.geometry);
      const entries = Array.isArray(node.material) ? node.material : [node.material];
      for (const item of entries) materials.add(item);
    });
    for(const m of materials) {
      for (const value of Object.values(m)) if (value instanceof T.Texture) textures.add(value);
      m.dispose();
    }
    for(const g of geometries) g.dispose();
    for(const t of textures) t.dispose();
    group.clear();
  }
  return { group, sealTargets:seal.targets, update, dispose };
}
