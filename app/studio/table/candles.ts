import { seatCount, seatAngleStep } from "../../seating";
import * as THREE from "three";
import { turned, type Palette } from "./finish";

export interface CandlePosition {
  foot: THREE.Vector3;
  wick: THREE.Vector3;
  yaw: number;
  holder: number;
  wax: number;
}
export function candlePositions(): CandlePosition[] {
  return Array.from({length:seatCount},(_,i)=>{
    const yaw=i*seatAngleStep;
    const foot=new THREE.Vector3(Math.sin(yaw)*1.74-Math.cos(yaw)*.475,.022,Math.cos(yaw)*1.74+Math.sin(yaw)*.475);
    const holder=.205+.046*Math.sin(2*yaw+.4);
    const wax=.288+.060*Math.cos(3*yaw+.12);
    const wick=foot.clone();wick.y+=holder+wax+.015;
    return {foot,wick,yaw,holder,wax};
  });
}

export function buildCandles(seats:CandlePosition[],m:Palette) {
  const group=new THREE.Group();
  const brass=m.gold,polished=m.gold,paraffin=m.wax,char=m.char;
  // Smooth ogee foot, elongated teardrop stem, rolled bobeche and a narrow cup.
  const metal=turned([
    [.001,.001],[.148,.001],[.165,.006],[.174,.015],[.175,.024],[.168,.032],
    [.146,.037],[.113,.047],[.094,.058],[.078,.078],[.067,.104],[.060,.143],
    [.053,.195],[.046,.280],[.043,.353],[.046,.417],[.055,.472],[.065,.504],
    [.086,.523],[.118,.531],[.129,.538],[.130,.546],[.124,.552],[.100,.556],
    [.078,.568],[.066,.582],[.062,.601],[.064,.626],[.068,.635],[.054,.642],
  ],28);
  const pos=metal.getAttribute("position");
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i), angle=Math.atan2(pos.getZ(i),pos.getX(i));
    const relief=.032*Math.exp(-Math.pow((y-.29)/.19,2))*Math.cos(12*angle+y*1.8);
    pos.setX(i,pos.getX(i)*(1+relief));pos.setZ(i,pos.getZ(i)*(1+relief));
  }
  metal.computeVertexNormals();
  const candle=turned([[.001,0],[.052,0],[.054,.015],[.053,.12],[.051,.43],[.047,.71],[.042,.91],[.038,.979],[.032,1],[.020,.994],[.008,.978]],24);
  const waxPos=candle.getAttribute("position");
  for(let i=0;i<waxPos.count;i++){
    const y=waxPos.getY(i), angle=Math.atan2(waxPos.getZ(i),waxPos.getX(i));
    if(y>.9)waxPos.setY(i,y+.005*Math.sin(3*angle+.3)*Math.pow((y-.9)*10,2));
  }
  candle.computeVertexNormals();
  const wick=turned([[.004,0],[.0047,.022],[.0033,.025]],8);
  const collar=new THREE.TorusGeometry(.171,.0028,5,48).rotateX(Math.PI/2);
  const stamp=new THREE.Object3D();
  function copies(g:THREE.BufferGeometry,m:THREE.Material,configure:(seat:CandlePosition)=>void){
    const mesh=new THREE.InstancedMesh(g,m,seats.length);
    for(let i=0;i<seats.length;i++){
      stamp.position.copy(seats[i].foot);stamp.rotation.set(0,seats[i].yaw,0);stamp.scale.set(1,1,1);
      configure(seats[i]);stamp.updateMatrix();mesh.setMatrixAt(i,stamp.matrix);
    }
    mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  copies(metal,brass,seat=>{stamp.scale.set(.70,seat.holder/.642,.70);});
  copies(collar,polished,()=>{stamp.position.y+=.008;stamp.scale.set(.70,.6,.70);});
  copies(candle,paraffin,seat=>{stamp.position.y+=seat.holder-.004;stamp.scale.set(.77,seat.wax,.77);});
  copies(wick,char,seat=>{stamp.position.copy(seat.wick);stamp.position.y-=.024;stamp.rotation.z=.12;});
  group.name="Sculpted brass candlesticks with ivory tapers";
  return group;
}
