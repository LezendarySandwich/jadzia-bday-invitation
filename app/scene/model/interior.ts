import * as T from "three";
import type { Finishes } from "./finishes";
import { ball, box, lathe, material, random, rod, Studio, TAU, texture } from "./studio";

function carpet(){
  const width=1024,height=768;
  const map=texture(width,height,c=>{
    const rng=random(57283);
    c.fillStyle="#6b3b39";c.fillRect(0,0,width,height);
    for(const [pad,w,hue] of [[3,4,"#b79a73"],[11,7,"#53434a"],[18,3,"#92705b"],[36,27,"#53464a"],[53,4,"#ab8768"],[61,7,"#524046"],[69,2,"#bc9272"]] as const){
      c.strokeStyle=hue;c.lineWidth=w;c.strokeRect(pad,pad,width-2*pad,height-2*pad);
    }
    const flower=(x:number,y:number,r:number,light:boolean)=>{
      c.save();c.translate(x,y);c.fillStyle=light?"#b49172":"#a07062";
      for(let i=0;i<6;i++){c.rotate(TAU/6);c.beginPath();c.ellipse(0,r*.54,r*.27,r*.44,0,0,TAU);c.fill();}
      c.fillStyle=light?"#735759":"#4e4546";c.beginPath();c.arc(0,0,r*.28,0,TAU);c.fill();
      c.restore();
    };
    for(let x=35;x<width-20;x+=28)for(const y of [35,height-35])flower(x,y,9,true);
    for(let y=62;y<height-45;y+=28)for(const x of [35,width-35])flower(x,y,8,true);
    c.save();c.beginPath();c.rect(72,72,width-144,height-144);c.clip();
    for(let row=-1;row<12;row++)for(let col=-1;col<15;col++){
      const x=66+col*83+(row%2)*41.5,y=82+row*65;
      c.strokeStyle="#947159";c.lineWidth=1.6;
      c.beginPath();c.moveTo(x-41,y+31);c.bezierCurveTo(x-34,y+7,x-18,y+9,x,y);
      c.bezierCurveTo(x+21,y-12,x+29,y-5,x+42,y-34);c.stroke();
      c.fillStyle="#666650";
      for(const [dx,dy,rot] of [[-25,13,.8],[-21,8,-.7],[24,-10,1],[30,-18,-.7]]){
        c.beginPath();c.ellipse(x+dx,y+dy,3,7,rot,0,TAU);c.fill();
      }
      flower(x,y,10,row%2===0);flower(x+39,y+29,5,false);
    }
    c.restore();
    c.fillStyle="rgba(64,44,45,.28)";c.fillRect(0,0,width,height);
    for(let i=0;i<70000;i++){
      c.fillStyle=i%2?"rgba(239,203,156,.10)":"rgba(43,27,30,.14)";
      c.fillRect(rng()*width,rng()*height,.6+rng()*2,1);
    }
    for(let i=0;i<height;i+=2){c.fillStyle="rgba(33,20,23,.055)";c.fillRect(0,i,width,1);}
  });
  const m=material("#cab7aa",.98);m.map=map;return m;
}
function landscape(seed:number) {
  const map=texture(640,440,c=>{
    const rng=random(seed),sky=c.createLinearGradient(0,0,0,310);
    sky.addColorStop(0,"#4e5257");sky.addColorStop(.52,"#9b8a7b");sky.addColorStop(1,"#c6a17b");
    c.fillStyle=sky;c.fillRect(0,0,640,440);
    for(let i=0;i<1700;i++){
      const x=rng()*670-14,y=rng()*245;
      c.fillStyle=i%2?"rgba(244,207,161,.052)":"rgba(69,67,69,.057)";
      c.fillRect(x,y,5+rng()*38,.8+rng()*4);
    }
    for(let i=0;i<4;i++){
      const y=200+i*31, base=["#716f71","#66685f","#5b5d4e","#4b4c3e"][i];
      c.fillStyle=base;c.beginPath();c.moveTo(-3,440);
      for(let x=-3;x<655;x+=7)c.lineTo(x,y+19*Math.sin(x*.012+i*1.2)+10*Math.sin(x*.025+i)+rng()*3);
      c.lineTo(646,440);c.fill();
    }
    c.fillStyle="#988c74";c.beginPath();c.moveTo(297,300);c.bezierCurveTo(560,329,260,354,321,370);c.quadraticCurveTo(385,393,416,440);c.lineTo(97,440);c.bezierCurveTo(197,384,329,368,283,355);c.bezierCurveTo(271,345,493,319,297,300);c.fill();
    for(let i=0;i<43;i++){
      const x=rng()*640,y=290+rng()*65,h=8+rng()*43;
      c.fillStyle="#434638";c.fillRect(x,y-h*.8,1.5,h*.8);
      for(let n=0;n<9;n++){c.beginPath();c.ellipse(x+(rng()-.5)*h*.26,y-h*.47-rng()*h*.47,h*.09,h*(.13+rng()*.16),rng()*.5,0,TAU);c.fill();}
    }
    for(const side of [1,-1]){
      const x=side===1?69:594, trunk=side===1?18:12;
      c.strokeStyle="#37382d";c.lineWidth=trunk;c.beginPath();c.moveTo(x,421);c.bezierCurveTo(x+18,345,x-13,264,x+18*side,189);c.stroke();
      for(let i=0;i<400;i++){
        const a=rng()*TAU,r=Math.sqrt(rng()),xx=x+side*13+Math.cos(a)*94*r,yy=180+Math.sin(a)*80*r;
        c.fillStyle=["#343a32","#444735","#555540","#606048"][i%4];c.beginPath();c.ellipse(xx,yy,5+rng()*13,3+rng()*10,rng(),0,TAU);c.fill();
      }
    }
    for(let i=0;i<29000;i++){
      c.fillStyle=i%2?"rgba(236,199,151,.075)":"rgba(40,33,34,.09)";c.fillRect(rng()*640,rng()*440,1+rng()*4,1);
    }
  });
  const m=material("#e2cfc1",.94);m.map=map;return m;
}
function picture(s:Studio,m:Finishes,x:number,y:number,w:number,h:number,seed:number){
  const z=-6.25;
  s.add(box,m.walnut,[x,y,z],[w+.095,h+.095,.067]);
  s.add(new T.PlaneGeometry(w,h),landscape(seed),[x,y,z+.048]);
  for(const [pad,t,depth,mat] of [[.06,.067,.038,m.brass],[.025,.014,.055,m.lightGold],[-.008,.017,.061,m.veneer],[-.023,.006,.068,m.lightGold]] as const){
    for(const sign of [-1,1]){
      s.add(box,mat,[x+sign*(w/2+pad/2),y,z+depth],[t,h+pad+t,.035]);
      s.add(box,mat,[x,y+sign*(h/2+pad/2),z+depth],[w+pad+t,t,.036]);
    }
  }
}
function curtain(s:Studio,m:Finishes,x:number,wide:number){
  const g=new T.PlaneGeometry(wide,4.65,36,12),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const xx=p.getX(i),yy=p.getY(i),u=xx/wide+.5,t=(yy+2.325)/4.65;
    const ripple=Math.cos(u*TAU*7+.24*Math.sin(t*5));
    p.setXYZ(i,xx*(.89+.11*Math.cos(t*Math.PI)),yy+.028*Math.sin(u*TAU*7)*(1-t)**4,
      .10*ripple+.029*Math.cos(2*u*TAU*7)+.09*(1-t)**3);
  }
  g.computeVertexNormals();const velvet=material("#622d3e",.95);velvet.side=T.DoubleSide;
  s.add(g,velvet,[x,2.34,-6.05]);
  s.add(rod([x-wide*.55,4.70,-6.01],[x+wide*.55,4.70,-6.01],.029,.029,12),m.brass);
}
export function interior(s:Studio,m:Finishes){
  s.add(new T.PlaneGeometry(9.75,7.7).rotateX(-Math.PI/2),carpet(),[0,-.011,0]);
  picture(s,m,.38,3.06,2.19,1.44,4188);
  picture(s,m,-3.53,2.85,1.31,1.01,733);
  for(const [x,w] of [[-6.57,2.65],[5.86,2.17]])curtain(s,m,x,w);
  const shade=material("#e6cc99",.73);shade.emissive=new T.Color("#956236");shade.emissiveIntensity=.39;
  for(const x of [-1.60,2.27]){
    s.add(ball,m.brass,[x,2.94,-6.20],[.12,.16,.044]);
    s.add(rod([x,2.91,-6.18],[x,2.88,-5.99],.023),m.brass);
    for(const side of [-1,1]){
      const xx=x+side*.085;
      s.add(rod([x,2.88,-6.0],[xx,3.02,-6.0],.017,.012),m.brass);
      s.add(lathe([[.124,0],[.128,.013],[.080,.212],[.075,.217]],24),shade,[xx,3.02,-6]);
    }
  }
}
