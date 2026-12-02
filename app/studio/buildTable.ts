import * as THREE from "three";
import type { Ink } from "../places/drawInk";
import { buildSurface } from "./table/finish";
import { buildCrystal } from "./table/crystal";
import { buildCandles, candlePositions } from "./table/candles";
import { buildCandlelight } from "./table/light";
import { buildPlaceCards } from "./table/placeCards";

export interface TableFrame {
  time:number;
  dt:number;
  seat:number|null;
  occupiedSeats:readonly number[];
  name:string;
  signature:Ink;
  hover:number|null;
  reduced:boolean;
}

/** Studio-local coordinates. Index zero in anchors or seatTargets is seat one. */
export function buildTable() {
  const positions=candlePositions();
  const group=new THREE.Group();
  group.name="Supper table";
  const light=buildCandlelight(positions), cards=buildPlaceCards(positions);
  group.add(buildSurface(),buildCrystal(),buildCandles(positions),light.group,cards.group);
  const anchors=positions.map(s=>s.wick.clone().add(new THREE.Vector3(0,.3,0)));
  const pickerShape=new THREE.CylinderGeometry(.39,.50,1.66,14);
  const pickMaterial=new THREE.MeshBasicMaterial({visible:false});
  const seatTargets=positions.map((seat,i)=>{
    const volume=new THREE.Mesh(pickerShape,pickMaterial);
    volume.name=`Seat ${i+1} touch target`;
    volume.position.copy(seat.foot);volume.position.y=.795;
    volume.userData.seat=i+1;group.add(volume);return volume;
  });
  const hitCenter=new THREE.Vector3(),hitAxisStart=new THREE.Vector3(),hitAxisEnd=new THREE.Vector3();
  const hits:THREE.Intersection[]=[];
  function pickSeat(raycaster:THREE.Raycaster):number|null {
    hits.length=0;
    raycaster.intersectObjects(seatTargets,false,hits);
    let chosen:number|null=null,best=Infinity;
    // Adjacent tap volumes can overlap in projection near the far rim. Prefer
    // the candle closest to the actual ray there, with depth as a tie-breaker.
    for(const hit of hits){
      const number=hit.object.userData.seat as number;
      const candle=positions[number-1];
      hitCenter.copy(seatTargets[number-1].position).applyMatrix4(group.matrixWorld);
      hitAxisStart.copy(candle.foot).applyMatrix4(group.matrixWorld);
      hitAxisEnd.copy(candle.wick).applyMatrix4(group.matrixWorld);
      const axis=raycaster.ray.distanceSqToSegment(hitAxisStart,hitAxisEnd);
      const center=raycaster.ray.distanceSqToPoint(hitCenter);
      const depth=raycaster.ray.origin.distanceToSquared(hitCenter);
      const score=(axis+.16*center)/Math.max(.01,depth)+hit.distance*.00000001;
      if(score<best){best=score;chosen=number;}
    }
    return chosen;
  }
  const lit=Array.from({length:10},()=>false);
  function update(frame:TableFrame) {
    for(let i=0;i<10;i++)lit[i]=frame.seat===i+1||frame.occupiedSeats.includes(i+1);
    light.update(frame.time,frame.dt,lit,frame.hover,frame.seat,frame.reduced);
    cards.update(frame.seat,lit,frame.name,frame.signature);
  }
  function dispose() {
    const cardMaterials=cards.release();
    const geometry=new Set<THREE.BufferGeometry>();
    const materials=new Set<THREE.Material>(cardMaterials),textures=new Set<THREE.Texture>();
    group.traverse(object=>{
      if(object instanceof THREE.PointLight)object.dispose();
      if(object instanceof THREE.InstancedMesh)object.dispose();
      if(object instanceof THREE.Mesh){
        geometry.add(object.geometry);
        for(const m of Array.isArray(object.material)?object.material:[object.material])materials.add(m);
      }
    });
    for(const m of materials){
      for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);
      m.dispose();
    }
    for(const texture of textures)texture.dispose();
    for(const g of geometry)g.dispose();
    group.clear();
  }
  return {group,seatTargets,anchors,pickSeat,update,dispose};
}
