import * as THREE from "three";
import { finishes } from "./model/finishes";
import { Studio, TAU, transform } from "./model/studio";
import { chair, room, RX, RZ, table, TABLE_HEIGHT } from "./model/furniture";
import { candle, setting, settingPieces } from "./model/settings";
import { centerpiece } from "./model/centerpiece";
import { interior } from "./model/interior";

export interface DiningSeat {
  group: THREE.Group;
  home: THREE.Vector3;
  outward: THREE.Vector3;
  cardPosition: THREE.Vector3;
  cardRotation: number;
  angle: number;
}

export function buildDiningRoom() {
  const m=finishes(), s=new Studio(), parts=settingPieces();
  const root=new THREE.Group(),seats:DiningSeat[]=[],candlePositions:THREE.Vector3[]=[];
  root.name="Jadzia’s dining room";
  room(s,m);interior(s,m);table(s,m);centerpiece(s,m,candlePositions);
  for(const [x,z,stand,taper] of [[-.65,-.54,.38,.54],[.67,-.51,.474,.63],[-1.41,.37,.31,.47],[1.41,.35,.30,.43]]){
    candlePositions.push(candle(s,m,x,z,TABLE_HEIGHT+.006,stand,taper));
  }
  for(let i=0;i<10;i++){
    const angle=TAU*i/10, sin=Math.sin(angle), cos=Math.cos(angle);
    const outward=new THREE.Vector3(sin/RX,0,cos/RZ).normalize(),yaw=Math.atan2(outward.x,outward.z);
    const edge=new THREE.Vector3(RX*sin,0,RZ*cos);
    const home=edge.clone().addScaledVector(outward,.465);
    const seat=new THREE.Group();
    seat.name=`Bentwood chair ${i+1}`;seat.rotation.y=yaw;seat.position.copy(home);root.add(seat);
    const plate=edge.clone().addScaledVector(outward,-.498);
    s.with(transform([plate.x,TABLE_HEIGHT+.006,plate.z],[1,1,1],[0,yaw,0]),()=>setting(s,m,parts));
    const cardPosition=plate.clone().addScaledVector(outward,-.482);
    cardPosition.y=TABLE_HEIGHT+.012;
    seats.push({group:seat,home,outward,cardPosition,cardRotation:yaw,angle});
  }
  // The ten logical chair transforms remain movable, while matching timber,
  // brass and cane parts share five draws across all ten chairs.
  const chairModel=chair(m);
  for(const part of chairModel.children as THREE.Mesh[]){
    const chairs=new THREE.InstancedMesh(part.geometry,part.material,seats.length);
    chairs.userData.diningChairs=true;
    // Include space for pulling any chair out when testing pointer rays.
    chairs.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),5.65);
    chairs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    chairs.castShadow=chairs.receiveShadow=true;
    chairs.frustumCulled=false;
    const previous=seats.map(()=>new THREE.Vector3(Infinity,Infinity,Infinity));
    function sync(){
      let changed=false;
      seats.forEach((seat,i)=>{
        if(previous[i].equals(seat.group.position))return;
        seat.group.updateMatrix();chairs.setMatrixAt(i,seat.group.matrix);
        previous[i].copy(seat.group.position);changed=true;
      });
      if(changed)chairs.instanceMatrix.needsUpdate=true;
    }
    sync();chairs.onBeforeRender=sync;chairs.onBeforeShadow=sync;
    root.add(chairs);
  }
  root.add(s.group());
  return {root,seats,candlePositions,tableHeight:TABLE_HEIGHT,tableRadius:{x:RX,z:RZ}};
}
