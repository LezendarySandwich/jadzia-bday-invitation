import { seatCount, seatAngleStep } from "../../seating";
import * as T from "three";
import { drawInk,type Ink } from "../../places/drawInk";
import { cardRadius } from "./settings";

const cw=512,ch=256,cols=Math.ceil(seatCount/2);
export function buildPlaceCards(onReady?:()=>void){
  const group=new T.Group(),canvas=document.createElement("canvas");canvas.width=cw*cols;canvas.height=ch*2;
  const ctx=canvas.getContext("2d")!,atlas=new T.CanvasTexture(canvas);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
  const paper=new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.10,roughness:.82,side:T.DoubleSide,metalness:.015});
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const width=.86,height=.407,foot=.182;
  function addFace(i:number,rear:boolean){
    const yaw=i*seatAngleStep+.018*Math.sin(i*6.7),s=Math.sin(yaw),c=Math.cos(yaw);
    const outward=new T.Vector3(Math.sin(i*seatAngleStep),0,Math.cos(i*seatAngleStep));
    const origin=outward.multiplyScalar(cardRadius);origin.y=.029;
    const x1=rear?width*.5:-width*.5,x2=-x1,z=rear?-foot:foot;
    const first=positions.length/3, u=(i%cols)/cols,v=1-(Math.floor(i/cols)+1)/2;
    for(const [xx,yy,zz] of [[x1,0,z],[x2,0,z],[x2,height,0],[x1,height,0]])
      positions.push(origin.x+c*xx+s*zz,origin.y+yy,origin.z-s*xx+c*zz);
    const du=1/cols,dv=.5;
    uv.push(u+.0003,v+.0007,u+du-.0003,v+.0007,u+du-.0003,v+dv-.0007,u+.0003,v+dv-.0007);
    indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  for(let i=0;i<seatCount;i++){addFace(i,false);addFace(i,true);}
  const shape=new T.BufferGeometry();shape.setAttribute("position",new T.Float32BufferAttribute(positions,3));shape.setAttribute("uv",new T.Float32BufferAttribute(uv,2));shape.setIndex(indices);shape.computeVertexNormals();
  const cards=new T.Mesh(shape,paper);cards.castShadow=cards.receiveShadow=true;cards.name="Double-sided numbered linen-paper place cards";group.add(cards);
  const states=Array<number>(seatCount).fill(-1);
  let ownSeat:number|null=null,lastName="",lastInk:Ink=[],disposed=false;
  function draw(i:number,state:number){
    const own=state>=2,taken=state===1,dark=own||taken;
    ctx.save();ctx.translate((i%cols)*cw,Math.floor(i/cols)*ch);
    ctx.fillStyle=own?"#552334":taken?"#533d40":"#eee4cb";ctx.fillRect(0,0,cw,ch);
    ctx.strokeStyle=dark?"#bda279":"#ae9578";ctx.lineWidth=1.4;ctx.strokeRect(11,11,cw-22,ch-22);
    ctx.fillStyle=dark?"#fff0cc":"#41262b";
    ctx.textAlign="center";ctx.textBaseline="alphabetic";
    ctx.font=own?'113px Georgia, serif':'151px Georgia, serif';
    ctx.fillText(String(i+1).padStart(2,"0"),own?94:cw/2,own?157:161);
    if(own){
      ctx.fillStyle="#b49a72";ctx.fillRect(176,48,1.5,127);
      if(lastInk.some(stroke=>stroke.length)){
        ctx.save();ctx.translate(192,82);ctx.beginPath();ctx.rect(0,0,292,72);ctx.clip();drawInk(ctx,lastInk,292,66);ctx.restore();
      }else{
        const title=lastName.trim()||"Your place";let fs=77;
        do{ctx.font=`400 ${fs}px "Pinyon Script","Cormorant Garamond",Georgia,serif`;fs-=2;}while(ctx.measureText(title).width>284&&fs>19);
        ctx.textBaseline="middle";ctx.fillStyle="#fbe1ab";ctx.fillText(title,333,111,282);
      }
    }
    ctx.textBaseline="alphabetic";ctx.font='600 34px "DM Sans", Arial, sans-serif';
    ctx.fillStyle=dark?"#f0d8af":"#604749";
    ctx.fillText(state===2?"YOUR SEAT":state===3?"SELECTED":taken?"TAKEN":"OPEN",cw/2,218);
    ctx.restore();
  }
  function update(seat:number|null,lit:readonly boolean[],name:string,ink:Ink,confirmed:number|null=seat){
    const signatureChanged=lastName!==name||lastInk!==ink||ownSeat!==seat;
    ownSeat=seat;lastName=name;lastInk=ink;
    let dirty=false;
    for(let i=0;i<seatCount;i++){
      const next=confirmed===i+1?2:seat===i+1?3:lit[i]?1:0;
      if(states[i]===next&&!(next>=2&&signatureChanged))continue;
      states[i]=next;draw(i,next);dirty=true;
    }
    if(dirty)atlas.needsUpdate=true;
  }
  update(null,Array(seatCount).fill(false),"",[]);
  if(document.fonts)void Promise.all([document.fonts.load('48px "Pinyon Script"'),document.fonts.load('600 34px "DM Sans"')]).then(()=>{
    if(disposed)return;states.forEach((v,i)=>draw(i,v));atlas.needsUpdate=true;onReady?.();
  }).catch(()=>{});
  return {group,update,release(){disposed=true;}};
}
