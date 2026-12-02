import * as T from "three";
import { lettering } from "./calligraphy";

function cotton() {
  let seed = 12719;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 0x100000000);
  const size = 384, canvas = document.createElement("canvas");canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const speck = Math.round(241 + (random() + random() - 1) * 16);
    image.data.set([speck,speck,speck,255], i);
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 6400; i++) {
    const x = random() * size, y = random() * size, a = random() * Math.PI;
    const length = 1.2 + random() ** 2 * 7;
    ctx.strokeStyle = random() < .57 ? "rgba(70,65,50,.13)" : "rgba(255,255,250,.35)";
    ctx.lineWidth = .45 + random() * .55;ctx.beginPath();ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + .24) * length * .55, y + Math.sin(a + .24) * length * .55,
      x + Math.cos(a) * length,y + Math.sin(a) * length);ctx.stroke();
  }
  const tex = new T.CanvasTexture(canvas);tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(.65,.65);tex.anisotropy = 4;return tex;
}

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
function smallCaps(text: string, width: number) {
  const c = document.createElement("canvas");c.width = 1024;c.height = 106;
  const ctx = c.getContext("2d")!;
  ctx.font = '500 44px "DM Sans", Arial, sans-serif';ctx.textBaseline = "middle";
  const tracking = 11;
  const chars = [...text], advances = chars.map(ch=>ctx.measureText(ch).width);
  let x = (c.width - advances.reduce((a,b)=>a+b,0)-tracking*(chars.length-1))/2;
  ctx.fillStyle = "#625347";
  chars.forEach((ch,i)=>{ctx.fillText(ch,x,55);x+=advances[i]+tracking;});
  const texture = new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const material = new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  return new T.Mesh(new T.PlaneGeometry(width,width*c.height/c.width),material);
}

export function foldedPaper() {
  const back = new T.Group(), flap = new T.Group(), insert = new T.Group();
  back.name="Cotton envelope and scored side folds";flap.name="Hinged gummed flap";insert.name="Invitation folio";
  const grain = cotton();
  const sheet = (color: number) => new T.MeshStandardMaterial({
    color, map:grain, bumpMap:grain, bumpScale:.017, roughnessMap:grain, roughness:.91, metalness:.015,
  });
  const backing = sheet(0xd7c7b7), left = sheet(0xe7dbc9), right = sheet(0xe4d6c4);
  const base = sheet(0xfff4e3), face = sheet(0xfff7e9), card = sheet(0xfaf1e2);
  const gold = new T.MeshStandardMaterial({color:0xa28559,metalness:.78,roughness:.38,bumpMap:grain,bumpScale:.003});
  const crease = new T.MeshStandardMaterial({color:0xbfb09b,roughness:.76});
  const textMat = new T.MeshStandardMaterial({color:0x58423e,roughness:.65,metalness:.07});
  const fullW=4.6, fullH=2.88, x=fullW/2, y=fullH/2;
  const body = panel(rectangle(fullW,fullH,.033),backing,-.11,.033,.012);back.add(body);
  const west=new T.Shape();west.moveTo(-x+.008,y-.014);west.quadraticCurveTo(-x+.22,y-.19,.13,-.09);
  west.lineTo(-x+.02,-y+.015);west.lineTo(-x+.008,y-.014);
  const east=new T.Shape();east.moveTo(x-.008,y-.014);east.quadraticCurveTo(x-.22,y-.19,-.13,-.09);east.lineTo(x-.02,-y+.015);east.lineTo(x-.008,y-.014);
  back.add(panel(west,left,-.007,.024),panel(east,right,-.005,.024));
  const bottom = new T.Shape();bottom.moveTo(-x+.008,-y+.021);bottom.quadraticCurveTo(-1.45,-.90,-.22,-.02);
  bottom.quadraticCurveTo(0,.13,.22,-.02);bottom.quadraticCurveTo(1.45,-.9,x-.008,-y+.021);
  bottom.quadraticCurveTo(x-.002,-y+.002,x-.05,-y);bottom.lineTo(-x+.05,-y);bottom.quadraticCurveTo(-x+.008,-y,-x+.008,-y+.021);
  back.add(panel(bottom,base,.023,.018));
  const seam=new T.Path();seam.moveTo(-x+.043,-y+.04);seam.quadraticCurveTo(-1.42,-.88,-.20,-.045);
  seam.quadraticCurveTo(0,.085,.2,-.045);seam.quadraticCurveTo(1.42,-.88,x-.043,-y+.04);
  back.add(line(seam.getPoints(20),.053,.0035,crease));
  // The working hinge sits at the top edge; all flap vertices are below it in local Y.
  flap.position.set(0,y-.009,.035);
  const lid = new T.Shape();lid.moveTo(-x+.016,-.006);lid.lineTo(x-.018,-.006);
  lid.bezierCurveTo(1.89,-.30,.88,-1.19,.24,-1.52);
  lid.quadraticCurveTo(.015,-1.66,-.21,-1.54);lid.bezierCurveTo(-.88,-1.15,-1.86,-.30,-x+.016,-.006);
  const compressedEdge = panel(lid,crease,-.002,.007,.004);
  compressedEdge.position.y = -.013;
  flap.add(compressedEdge, panel(lid,face,0,.025,.008));
  const gild = new T.Path();gild.moveTo(-x+.061,-.035);gild.bezierCurveTo(-1.78,-.405,-.79,-1.23,-.19,-1.53);
  gild.quadraticCurveTo(.02,-1.64,.23,-1.51);gild.bezierCurveTo(.87,-1.16,1.86,-.31,x-.063,-.033);
  flap.add(line(gild.getPoints(32),.034,.0034,gold));
  const address = new T.Mesh(lettering("For you",1.11,.004),textMat);address.position.set(0,-.882,.050);
  back.add(address);
  const sender=smallCaps("FROM SANSKAR MANI",1.69);sender.position.set(0,-1.19,.053);back.add(sender);
  insert.add(panel(rectangle(4.25,2.57,.028),card,0,.024));
  insert.add(line(rectangle(4.01,2.33,.025).getPoints(14),.034,.005,gold));
  insert.add(line(rectangle(3.94,2.26,.025).getPoints(14),.032,.0028,gold));
  const heading = new T.Mesh(lettering("Jadzia’s",1.49,.005),new T.MeshStandardMaterial({color:0x863748,metalness:.47,roughness:.29}));
  heading.position.set(0,.56,.037);insert.add(heading);
  const birthday = smallCaps("26TH BIRTHDAY DINNER",2.35);birthday.position.set(0,.15,.039);insert.add(birthday);
  return {back,flap,insert};
}
