import { seatCount, seatAngleStep } from "../seating";
import * as T from "three";
import type { Ink } from "../places/drawInk";
import { buildSurface,makeMaterials } from "./table/finish";
import { buildCrystal } from "./table/crystal";
import { buildCandles,candlePositions } from "./table/candles";
import { buildCandlelight } from "./table/light";
import { buildPlaceCards } from "./table/placeCards";
import { buildChairs,chairRadius } from "./table/chairs";
import { buildSettings,cardRadius,plateRadius } from "./table/settings";

export interface TableFrame {
  time:number;dt:number;seat:number|null;confirmedSeat?:number|null;occupiedSeats:readonly number[];
  name:string;signature:Ink;hover:number|null;reduced:boolean;
}
export function buildTable(onTextureReady?:()=>void) {
  let disposed=false;
  const fresh=()=>{if(!disposed)onTextureReady?.();};
  const m=makeMaterials(fresh,()=>disposed),positions=candlePositions(),group=new T.Group();
  const light=buildCandlelight(positions),cards=buildPlaceCards(fresh),chairs=buildChairs(m);
  group.name="Jadzia’s supper table";
  group.add(buildSurface(m),buildCrystal(m),buildCandles(positions,m),buildSettings(m),chairs.group,light.group,cards.group);
  const radial=(yaw:number,r:number,y:number)=>new T.Vector3(Math.sin(yaw)*r,y,Math.cos(yaw)*r);
  const anchors=positions.map(s=>radial(s.yaw,cardRadius,.54));
  const hidden=new T.MeshBasicMaterial({visible:false}),proxies:T.Mesh[]=[];
  const sphere=new T.SphereGeometry(1,12,8);
  const seatTargets=positions.map((seat,i)=>{
    const target=new T.Group();target.name=`Selectable place ${i+1}`;target.userData.seat=i+1;
    for(const [role,r,y,sx,sy,sz] of [
      ["plate",plateRadius,.11,.64,.27,.63],["card",cardRadius,.245,.49,.29,.27],["chair",chairRadius,-.37,.58,.84,.55],
    ] as const){
      const volume=new T.Mesh(sphere,hidden);
      volume.position.copy(radial(seat.yaw,r,y));volume.rotation.y=seat.yaw;volume.scale.set(sx,sy,sz);
      volume.userData.seat=i+1;volume.userData.role=role;target.add(volume);proxies.push(volume);
    }
    const candle=new T.Mesh(sphere,hidden);candle.position.copy(seat.foot).lerp(seat.wick,.53);candle.scale.set(.18,.32,.18);
    candle.userData.seat=i+1;candle.userData.role="candle";target.add(candle);proxies.push(candle);group.add(target);return target;
  });
  const lit=Array<boolean>(seatCount).fill(false),hits:T.Intersection[]=[],focus=new T.Vector3();
  function pickSeat(raycaster:T.Raycaster){
    hits.length=0;raycaster.intersectObjects(proxies,false,hits);
    let chosen:number|null=null,best=Infinity;
    for(const hit of hits){
      hit.object.getWorldPosition(focus);
      const d=focus.distanceToSquared(raycaster.ray.origin),center=raycaster.ray.distanceSqToPoint(focus);
      const score=center/Math.max(.01,d)+hit.distance*.000002;
      if(score<best){best=score;chosen=hit.object.userData.seat;}
    }
    return chosen;
  }
  function update(f:TableFrame){
    for(let i=0;i<seatCount;i++)lit[i]=f.seat===i+1||f.occupiedSeats.includes(i+1);
    light.update(f.time,f.dt,lit,f.hover,f.seat,f.reduced);
    cards.update(f.seat,lit,f.name,f.signature,f.confirmedSeat);chairs.update(f.seat,f.hover,f.dt,f.reduced);
    for(let i=0;i<seatCount;i++){
      const proxy=seatTargets[i].children[2],yaw=i*seatAngleStep,r=chairRadius+chairs.deltas[i];
      proxy.position.set(Math.sin(yaw)*r,-.37,Math.cos(yaw)*r);
    }
  }
  function dispose(){
    disposed=true;cards.release();
    const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(Object.values(m)),textures=new Set<T.Texture>();
    group.traverse(o=>{
      if(o instanceof T.PointLight||o instanceof T.InstancedMesh)o.dispose();
      if(o instanceof T.Mesh){geometry.add(o.geometry);for(const material of Array.isArray(o.material)?o.material:[o.material])materials.add(material);}
    });
    for(const material of materials){for(const v of Object.values(material))if(v instanceof T.Texture)textures.add(v);material.dispose();}
    for(const t of textures)t.dispose();for(const g of geometry)g.dispose();group.clear();
  }
  return {group,seatTargets,anchors,pickSeat,update,dispose};
}
