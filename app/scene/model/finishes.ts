import * as T from "three";
import { material, random, TAU, texture } from "./studio";

function wood() {
  return texture(1024,512,c=>{
    c.fillStyle="#603a2a";c.fillRect(0,0,1024,512);
    const rng=random(9527);
    for (let y=0;y<512;y+=2) {
      const tone=80+Math.sin(y*.037)*7+Math.sin(y*.145)*5;
      c.fillStyle=`rgba(${Math.round(tone)},40,25,${.1+rng()*.15})`;
      c.fillRect(0,y,1024,2);
    }
    for(let i=0;i<2600;i++) {
      const y=rng()*515,x=rng()*1040-180,amp=1+rng()*7,len=32+rng()*400;
      c.strokeStyle=rng()>.36?`rgba(59,24,14,${.08+rng()*.22})`:`rgba(239,179,116,${.08+rng()*.15})`;
      c.lineWidth=rng()*.9+.25;c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+len*.28,y+amp,x+len*.61,y-amp*.7,x+len,y+amp*.3);c.stroke();
    }
    for(let i=0;i<7;i++) {
      const x=rng()*1024,y=rng()*512;
      for(let j=0;j<6;j++){
        c.beginPath();c.ellipse(x,y,5+j*7,1+j*.9,.02,0,TAU);c.strokeStyle="rgba(60,27,19,.14)";c.lineWidth=.7;c.stroke();
      }
    }
  });
}
function porcelain() {
  return texture(512,512,c=>{
    c.fillStyle="#eddfcb";c.fillRect(0,0,512,512);c.translate(256,256);
    function circle(r:number,color:string,width:number) {
      c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    circle(237,"#816849",2.8);circle(228,"#687975",2.2);circle(181,"#849187",1.25);
    for(let i=0;i<36;i++){
      c.save();c.rotate(i*TAU/36);c.translate(0,-210);c.rotate(-.45);c.scale(1.2,1.2);
      c.strokeStyle="#58756b";c.lineWidth=1.25;c.beginPath();c.moveTo(-6,7);c.quadraticCurveTo(2,2,7,-8);c.stroke();
      c.fillStyle="#87988a";
      for(const [x,y,r] of [[-2,4,-.85],[3,-2,.9],[6,-6,-.45]]) {
        c.beginPath();c.ellipse(x,y,2,4,r,0,TAU);c.fill();
      }
      if(i%3===0){
        for(const [x,y] of [[3,-8],[6,-11],[9,-8],[5,-6]]){
          c.fillStyle="#a55f67";c.beginPath();c.arc(x,y,2.4,0,TAU);c.fill();
        }
        c.fillStyle="#d09c54";c.fillRect(5,-10,2,2);
      }
      c.restore();
    }
  });
}
function cane() {
  return texture(256,256,c=>{
    c.fillStyle="#745031";c.fillRect(0,0,256,256);
    for(const [a,col,w] of [[0,"#d4ad72",3.6],[Math.PI/2,"#cb9e62",3.6],[Math.PI/4,"#bd945d",2.1],[-Math.PI/4,"#edcd93",1.7]] as const){
      c.save();c.translate(128,128);c.rotate(a);
      for(let i=-240;i<240;i+=10){
        c.strokeStyle="#4c321f";c.lineWidth=w+2;c.beginPath();c.moveTo(i,-240);c.lineTo(i,240);c.stroke();
        c.strokeStyle=col;c.lineWidth=w;c.stroke();
      }
      c.restore();
    }
  });
}
function fabric(wine=false) {
  return texture(256,256,c=>{
    c.fillStyle=wine?"#80404e":"#c8aa97";c.fillRect(0,0,256,256);
    const rng=random(57);
    for(let i=0;i<256;i++){
      c.fillStyle=`rgba(95,66,58,${rng()*.12})`;c.fillRect(i,0,1,256);
      c.fillStyle=`rgba(131,93,72,${rng()*.105})`;c.fillRect(0,i,256,1);
    }
    for(const x of [12,18,23,231,236,242]){
      c.fillStyle=wine?((x===18||x===236)?"#c59b8a":"#a97873"):((x===18||x===236)?"#835358":"#996c61");
      c.fillRect(x,0,(x===18||x===236)?2.8:1.1,256);
    }
  });
}
function parquet() {
  return texture(1024,1024,c=>{
    const rng=random(971);
    c.fillStyle="#412923";c.fillRect(0,0,1024,1024);
    const hues=["#5d392d","#654331","#704b37","#6f4738","#77513e","#66402e","#79503b"];
    for(let row=0;row<8;row++)for(let col=0;col<8;col++){
      c.save();c.translate(col*128+64,row*128+64);
      if((row+col)%2)c.rotate(Math.PI/2);
      for(let pl=0;pl<4;pl++){
        const y=-64+pl*32;
        c.fillStyle=hues[Math.floor(rng()*hues.length)];c.fillRect(-63.3,y+.7,126.7,30.8);
        for(let k=0;k<26;k++){
          const x=-62+rng()*124,yy=y+2+rng()*28;
          c.strokeStyle=k%3?"rgba(38,19,12,.16)":"rgba(187,149,112,.2)";
          c.lineWidth=.7;c.beginPath();c.moveTo(x,yy);c.quadraticCurveTo(x+12,yy+2,Math.min(x+50,62),yy+1);c.stroke();
        }
      }c.restore();
    }
  });
}
function wallpaper(){
  const map=texture(256,512,c=>{
    c.fillStyle="#462932";c.fillRect(0,0,256,512);
    for(let x=0;x<256;x+=32){
      c.fillStyle="rgba(104,67,72,.11)";c.fillRect(x,0,10,512);
      c.fillStyle="rgba(39,22,31,.15)";c.fillRect(x,0,2,512);
    }
    for(let j=0;j<5;j++)for(let i=-1;i<3;i++){
      c.save();c.translate(i*128+(j%2)*64,j*128);
      c.strokeStyle="#50303a";c.lineWidth=2;
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.beginPath();c.moveTo(0,43);
        c.bezierCurveTo(3,22,30,22,18,2);c.bezierCurveTo(43,13,37,36,17,41);c.stroke();
        c.beginPath();c.moveTo(0,22);c.bezierCurveTo(14,7,18,-7,5,-25);
        c.bezierCurveTo(24,-15,22,3,9,12);c.stroke();c.restore();
      }
      c.beginPath();c.ellipse(0,-25,4,12,0,0,TAU);c.fillStyle="#50303a";c.fill();c.restore();
    }
  });
  map.repeat.set(11,3.4);
  const finish=material("#ede0dc",.93);finish.map=map;return finish;
}
export function finishes(){
  const tabletop=material("#ccbab1",.39);tabletop.map=wood();
  const timber=material("#a26943",.35);timber.map=tabletop.map;
  const ceramic=material("#ece1d1",.29);ceramic.map=porcelain();
  const woven=material("#d9c3a9",.88);woven.map=cane();
  const cloth=material("#fff2e7",.94);cloth.map=fabric();cloth.side=T.DoubleSide;
  const napkin=material("#f1d9d8",.92);napkin.map=fabric(true);napkin.side=T.DoubleSide;
  const floor=material("#b5998e",.76);floor.map=parquet();floor.map.repeat.set(4,4);
  return {
    tabletop,timber,ceramic,woven,cloth,napkin,floor,
    veneer:material("#794529",.36), walnut:material("#713d27",.38), brass:material("#a57d49",.36,.68),
    lightGold:material("#d3af7b",.3,.67), silver:material("#cac6bd",.20,.82),
    cream:material("#f2dfbd",.42), china:material("#e9dbbd",.28),
    burgundy:material("#7b3343",.79), ochre:material("#917453",.68), trim:material("#623638",.52),
    panel:material("#40242a",.79), wall:wallpaper(), black:material("#251a17",.87),
    wax:material("#f8e7c4",.54),wick:material("#352018",.94),
    pink:material("#e8a4aa",.64),icing:material("#f4c2bd",.63), berry:material("#9c243a",.37),
    ruby:material("#a53e55",.72), rose:material("#ca6e7c",.72), blush:material("#efadb0",.7),
    leaf:material("#535e42",.78), stem:material("#6c6240",.75),
    glass:new T.MeshStandardMaterial({color:"#f9dfc6",metalness:.17,roughness:.12,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide}),
    wine:new T.MeshStandardMaterial({color:"#d5a35b",roughness:.2,metalness:.25,transparent:true,opacity:.64,depthWrite:false}),
  };
}
export type Finishes = ReturnType<typeof finishes>;
