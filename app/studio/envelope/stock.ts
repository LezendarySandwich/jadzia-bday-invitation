import * as T from "three";

// Paper pulp clusters at more than one scale; the short fibres remain visible after mipmapping.
export function cottonStock() {
  let seed = 12719;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/0x100000000);
  const size = 768, c = document.createElement("canvas");
  c.width=c.height=size;
  const ctx = c.getContext("2d")!, image = ctx.createImageData(size,size);
  function noiseField(n: number) {
    const values = Float32Array.from({length:n*n},()=>random()-.5);
    return (px:number,py:number) => {
      const x=px*n/size,y=py*n/size,ix=Math.floor(x),iy=Math.floor(y);
      const fx=x-ix,fy=y-iy;
      const lo=T.MathUtils.lerp(values[(iy%n)*n+ix%n],values[(iy%n)*n+(ix+1)%n],fx);
      const hi=T.MathUtils.lerp(values[((iy+1)%n)*n+ix%n],values[((iy+1)%n)*n+(ix+1)%n],fx);
      return T.MathUtils.lerp(lo,hi,fy);
    };
  }
  const wash=noiseField(12),pulp=noiseField(126);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const p=(y*size+x)*4;
    const n=237+46*wash(x,y)+32*pulp(x,y)+15*(random()-.5);
    image.data[p]=n+3;image.data[p+1]=n;image.data[p+2]=n-5;image.data[p+3]=255;
  }
  ctx.putImageData(image,0,0);ctx.lineCap="round";
  for(let i=0;i<23000;i++){
    const x=random()*size,y=random()*size,a=random()*Math.PI, length=2+random()**2*12;
    ctx.strokeStyle=random()<.62?"rgba(92,74,54,.23)":"rgba(255,253,234,.65)";
    ctx.lineWidth=.55+random()*1.15;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+length*.5*Math.cos(a+.25),y+length*.5*Math.sin(a+.25),x+length*Math.cos(a),y+length*Math.sin(a));
    ctx.stroke();
  }
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(.32,.32);tex.anisotropy=8;
  return tex;
}

const extent=2.294;
const tooth=(t:number)=>.004*Math.sin(67*t+.4)+.0025*Math.sin(151*t+1.2)+.002*Math.sin(211*t);
export function flapEdge(x:number){
  const t=Math.abs(x/extent);
  return -1.625 + 1.61 * Math.pow((Math.sqrt(t*t+.009)-.094868)/.909621,1.13);
}

function flapCurl(s:number,t:number,ax:number){
  return .086*(1-s)**1.6*Math.sin(Math.PI*t)**.65+.069*Math.sin(s*Math.PI)*(1-ax*.76);
}

export function stampHeight(x:number,y:number){
  const edge=flapEdge(x), t=.5+x/(2*extent), ax=Math.abs(x/extent);
  const s=T.MathUtils.clamp((y-edge)/(.002-edge),0,1);
  return .045+flapCurl(s,t,ax);
}

// Both faces and all four edge walls share the curved stock profile. A small
// bevel and a deckled silhouette show real paper thickness in the opening shot.
export function shapedStock(kind:"flap"|"pocket", material:T.MeshStandardMaterial){
  const positions:number[]=[],uvs:number[]=[],colors:number[]=[],triangles:number[]=[];
  const nx=94,ny=18;
  function vertex(x:number,y:number,z:number,tone:number){
    positions.push(x,y,z);uvs.push(x,y);
    colors.push(tone, tone*(.985+.015*tone), tone*(.961+.039*tone));
  }
  for(let face=0;face<2;face++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const t=i/nx,s=j/ny,x=(2*t-1)*extent,ax=Math.abs(2*t-1),paper=kind==="flap";
    const low=paper?flapEdge(x): -1.432+tooth(t*2);
    const high=paper? .002+tooth(t*2)*.55:-1.426+1.49*(1-Math.pow(ax,1.095));
    const y=T.MathUtils.lerp(low,Math.max(low+.005,high),s);
    const deckle=tooth(t*3+.4)*Math.pow(1-s,4)*(.25+.75*Math.sin(t*Math.PI));
    const curling=paper? flapCurl(s,t,ax)
      : .040*(1-ax*.64)*Math.sin(s*Math.PI);
    const edge=Math.min(i,nx-i,j,ny-j);
    const base=paper?.013:.037;
    const h=base+curling+(face===0?.032:-.003)-(edge===0&&face===0?.007:0);
    const compression=paper?(.83+.17*Math.sin(Math.PI*.81*s+.18)):(.92+.08*(1-s));
    const tone=face===1?.77:compression*(.97+.035*Math.sin(t*4+.6))*(edge===0?.87:1);
    vertex(x+tooth(s+1.3)*Math.pow(ax,20),y+deckle,h,tone);
    if(i===nx||j===ny)continue;
    const a=face*(nx+1)*(ny+1)+j*(nx+1)+i;
    if(face===0)triangles.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);
    else triangles.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);
  }
  const n=(nx+1)*(ny+1);
  function wall(a:number,b:number){triangles.push(a,a+n,b,b,a+n,b+n);}
  for(let i=0;i<nx;i++){wall(i+1,i);wall(ny*(nx+1)+i,ny*(nx+1)+i+1);}
  for(let j=0;j<ny;j++){wall(j*(nx+1),(j+1)*(nx+1));wall((j+1)*(nx+1)+nx,j*(nx+1)+nx);}
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  g.setIndex(triangles);g.computeVertexNormals();
  return new T.Mesh(g,material);
}

export function flapShadow(){
  const positions:number[]=[],rgba:number[]=[],tri:number[]=[];
  for(let i=0;i<=90;i++){
    const t=i/90,x=(2*t-1)*extent;
    const edgeY=1.429+flapEdge(x);
    const width=.015+.125*Math.sin(Math.PI*t)**.8;
    for(let j=0;j<5;j++){
      const s=j/4;
      positions.push(x,edgeY-.001-width*s,.111);
      rgba.push(.12,.060,.031,.36*(1-s)**2*Math.sin(Math.PI*t)**.55);
      if(i===90||j===4)continue;
      const k=i*5+j;tri.push(k,k+1,k+5,k+1,k+6,k+5);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(rgba,4));g.setIndex(tri);
  return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
}

export function stampShadow(){
  const c=document.createElement("canvas");c.width=c.height=192;
  const ctx=c.getContext("2d")!, gradient=ctx.createRadialGradient(96,96,24,96,96,93);
  gradient.addColorStop(0,"rgba(47,24,20,.53)");gradient.addColorStop(.56,"rgba(47,24,20,.52)");
  gradient.addColorStop(.78,"rgba(52,28,22,.26)");gradient.addColorStop(1,"rgba(58,31,25,0)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,192,192);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(1.10,1.01),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  mesh.position.set(.035,-.152,.188);return mesh;
}
