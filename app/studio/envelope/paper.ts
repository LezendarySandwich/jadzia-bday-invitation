import * as T from "three";
import { lettering } from "./calligraphy";

import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cottonStock, shapedStock, flapShadow, stampShadow, stampHeight } from "./stock";

function rectangle(w: number, h: number, r: number) {
  const x = -w / 2, y = -h / 2, p = new T.Shape();
  p.moveTo(x + r,y);p.lineTo(-x - r,y);p.quadraticCurveTo(-x,y,-x,y+r);
  p.lineTo(-x,-y-r);p.quadraticCurveTo(-x,-y,-x-r,-y);p.lineTo(x+r,-y);
  p.quadraticCurveTo(x,-y,x,-y-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);return p;
}
function panel(shape: T.Shape, mat: T.Material, z: number, thickness: number, bevel = .006) {
  const mesh = new T.Mesh(new T.ExtrudeGeometry(shape,{
    depth:thickness,curveSegments:16,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,
  }),mat);
  mesh.position.z = z;
  return mesh;
}
function line(points: T.Vector2[], z: number, width: number, mat: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,p.y,z)));
  return new T.Mesh(new T.TubeGeometry(path,Math.max(24,points.length*2),width,5,false),mat);
}
function printLine(text: string, width: number, face = '500 76px "DM Sans", Arial, sans-serif', tracking = 8, color = "#634f44") {
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")!;
  ctx.font=face;
  const chars=[...text], advances=chars.map(ch=>ctx.measureText(ch).width);
  canvas.width=Math.ceil(advances.reduce((a,b)=>a+b,0) + tracking*(chars.length-1) + 24);
  canvas.height=122;
  ctx.font=face;ctx.fillStyle=color;ctx.textBaseline="middle";
  let x=12;
  chars.forEach((ch,i)=>{ctx.fillText(ch,x,63);x+=advances[i]+tracking;});
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  return new T.Mesh(new T.PlaneGeometry(width,width*canvas.height/canvas.width),mat);
}

// A small blind-pressed foliate ornament cut into the wide crown of the flap.
function fleuron(material:T.Material) {
  const curves:T.BufferGeometry[]=[];
  for (const sign of [-1,1]) {
    function stem(coords:number[][], radius:number) {
      const pts=coords.map(([x,y])=>new T.Vector3(sign*x,y,0));
      curves.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(12,pts.length*4),radius,6,false));
    }
    stem([[.035,-.045],[.14,-.065],[.27,-.045],[.39,.028],[.46,.054]],.006);
    for (const [x,y,scale] of [[.12,-.06,1],[.225,-.055,.9],[.32,-.012,.72]]) {
      stem([[x,y],[x+.032*scale,y+.064*scale],[x+.026*scale,y+.107*scale],
        [x-.009*scale,y+.068*scale],[x,y]],.0055);
    }
    stem([[.17,-.058],[.238,-.098],[.30,-.089],[.252,-.057],[.17,-.058]],.0055);
  }
  const g=mergeGeometries(curves)!;curves.forEach(curve=>curve.dispose());
  const position=g.getAttribute("position");
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)-.395;
    position.setXYZ(i,x,y,position.getZ(i)+stampHeight(x,y)+.0038);
  }
  g.computeVertexNormals();
  return new T.Mesh(g,material);
}

export function foldedPaper() {
  const back = new T.Group(), flap = new T.Group(), insert = new T.Group();
  back.name="Cotton envelope and scored side folds";flap.name="Hinged gummed flap";insert.name="Invitation folio";
  const grain = cottonStock();
  const sheet = (color: number) => new T.MeshStandardMaterial({
    color, map:grain, bumpMap:grain, bumpScale:.021, roughnessMap:grain, roughness:.88, metalness:0,
  });
  const backing = sheet(0xc8b29b), left = sheet(0xddd0ba), right = sheet(0xe8d9c4);
  const base = sheet(0xfff4e3), face = sheet(0xfff7e9), card = sheet(0xfaf1e2);
  base.vertexColors=true;face.vertexColors=true;
  const gold = new T.MeshStandardMaterial({color:0xa28559,metalness:.78,roughness:.38,bumpMap:grain,bumpScale:.003});
  const textMat = new T.MeshStandardMaterial({color:0x4c3431,roughness:.65,metalness:.07});
  const fullW=4.6, fullH=2.88, x=fullW/2, y=fullH/2;
  const body = panel(rectangle(fullW,fullH,.033),backing,-.11,.033,.012);back.add(body);
  const west=new T.Shape();west.moveTo(-x+.008,y-.014);west.quadraticCurveTo(-x+.22,y-.19,.13,-.09);
  west.lineTo(-x+.02,-y+.015);west.lineTo(-x+.008,y-.014);
  const east=new T.Shape();east.moveTo(x-.008,y-.014);east.quadraticCurveTo(x-.22,y-.19,-.13,-.09);east.lineTo(x-.02,-y+.015);east.lineTo(x-.008,y-.014);
  back.add(panel(west,left,-.007,.024),panel(east,right,-.005,.024));
  back.add(shapedStock("pocket",base));
  const foldShadow=flapShadow(),waxShadow=stampShadow();back.add(foldShadow,waxShadow);
  flap.position.set(0,y-.009,.041);
  flap.add(shapedStock("flap",face));
  const emboss = new T.MeshStandardMaterial({color:0xd8c6a9,roughness:.62,metalness:.12});
  flap.add(fleuron(emboss));
  const address = new T.Mesh(lettering("For you",1.27,.005),textMat);address.position.set(.018,-.848,.124);address.rotation.z=.043;
  back.add(address);
  const sender=printLine("FROM SANSKAR MANI",1.29,'600 70px "DM Sans", Arial, sans-serif',12);
  sender.position.set(.01,-1.20,.122);back.add(sender);
  insert.add(panel(rectangle(4.25,2.57,.028),card,0,.024));
  insert.add(line(rectangle(4.01,2.33,.025).getPoints(14),.034,.005,gold));
  insert.add(line(rectangle(3.94,2.26,.025).getPoints(14),.032,.0028,gold));
  const message=new T.Group();message.name="Printed birthday invitation";
  const heading = new T.Mesh(lettering("Jadzia’s",1.60,.005),new T.MeshStandardMaterial({color:0x702e3c,metalness:.30,roughness:.37}));
  heading.position.set(0,.59,.037);
  const birthday=printLine("26th Birthday Dinner",2.52,'500 83px Georgia, serif',.6,"#52323d");
  birthday.position.set(0,.13,.040);
  const date=printLine("Saturday 12 December 2026",2.52,'600 78px "DM Sans", Arial, sans-serif',.6);
  date.position.set(0,-.33,.040);
  const hour=printLine("Around 8 pm · East London",2.13,'500 78px "DM Sans", Arial, sans-serif',.2);
  hour.position.set(0,-.62,.040);
  message.add(heading,birthday,date,hour);insert.add(message);
  return {back,flap,insert,message,foldShadow,waxShadow};
}
