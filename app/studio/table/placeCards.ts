import * as THREE from "three";
import { paintPlaceCard, type Ink } from "../../places/drawInk";
import type { CandlePosition } from "./candles";

export function buildPlaceCards(seats:CandlePosition[]) {
  const group=new THREE.Group();
  const makePage=()=>{
    const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=430;
    const image=new THREE.CanvasTexture(canvas);
    image.colorSpace=THREE.SRGBColorSpace;image.anisotropy=4;
    const material=new THREE.MeshStandardMaterial({map:image,roughness:.65,metalness:.035,side:THREE.DoubleSide});
    return {canvas,image,material};
  };
  const own=makePage(), occupied=makePage();
  paintPlaceCard(occupied.canvas,"Reserved",[]);occupied.image.needsUpdate=true;
  const width=.70,slant=.85,faceHeight=width*430/1024;
  const height=faceHeight*Math.cos(slant),foot=faceHeight*Math.sin(slant);
  // Both sides meet along a common folded crease and rest on the tabletop.
  const frontGeometry=new THREE.PlaneGeometry(width,faceHeight);
  const paper=new THREE.MeshStandardMaterial({color:"#d4c0a4",roughness:.85,side:THREE.DoubleSide});
  const crease=new THREE.MeshStandardMaterial({color:"#bc9863",roughness:.53,metalness:.24});
  const foldGeometry=new THREE.CylinderGeometry(.003,.003,width,6).rotateZ(Math.PI/2);
  const cards=seats.map((s,i)=>{
    const card=new THREE.Group();card.rotation.y=s.yaw;
    const radius=2.62;
    card.position.set(Math.sin(s.yaw)*radius,.009,Math.cos(s.yaw)*radius);
    const front=new THREE.Mesh(frontGeometry,occupied.material);
    front.position.set(0,height/2,foot/2);front.rotation.x=-slant;card.add(front);
    const back=new THREE.Mesh(frontGeometry,paper);
    back.position.set(0,height/2,-foot/2);back.rotation.x=slant+Math.PI;card.add(back);
    const fold=new THREE.Mesh(foldGeometry,crease);fold.position.y=height;card.add(fold);
    card.name=`Folded place card for seat ${i+1}`;
    card.visible=false;group.add(card);return {card,front};
  });
  let lastName="",lastInk:Ink|undefined,lastSeat:number|null=null;
  let enabled=false;
  let disposed=false;
  function paintOwn(){
    if(disposed||!enabled)return;
    paintPlaceCard(own.canvas,lastName.trim()||"Your place",lastInk||[]);own.image.needsUpdate=true;
  }
  if(document.fonts)void document.fonts.load('400 48px "Pinyon Script"').then(()=>{
    if(disposed)return;
    paintPlaceCard(occupied.canvas,"Reserved",[]);occupied.image.needsUpdate=true;paintOwn();
  }).catch(()=>{});
  function update(seat:number|null,lit:readonly boolean[],name:string,ink:Ink){
    enabled=seat!==null;
    if(seat!==lastSeat||name!==lastName||ink!==lastInk){
      lastSeat=seat;lastName=name;lastInk=ink;paintOwn();
    }
    cards.forEach(({card,front},i)=>{
      card.visible=lit[i];front.material=seat===i+1?own.material:occupied.material;
    });
  }
  return {group,update,release(){
    disposed=true;
    // Either material can be unattached if no guest selected a place.
    return [own.material,occupied.material];
  }};
}
