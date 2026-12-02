import * as T from "three";
import { type Finishes } from "./finishes";
import { dish } from "./furniture";
import { ball, lathe, ring, rod, Studio, transform, tube } from "./studio";

export function napkin(){
  const geom=new T.PlaneGeometry(.205,.50,9,15).rotateX(-Math.PI/2);
  const p=geom.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),gather=Math.exp(-Math.pow((z+.025)/.072,2));
    p.setXYZ(i,x*(1-.40*gather)+.013*Math.sin(13*z),
      .02*(1+Math.cos(89*x+15*z))*(.65+.48*Math.abs(z)*4)*(1-.45*gather)+.024*Math.sin(Math.PI*(z+.25)*2),
      z+.009*Math.sin(43*x)*(1-gather));
  }
  geom.computeVertexNormals();return geom;
}
function addFork(s:Studio,m:Finishes){
  s.add(ball,m.silver,[0,.015,.153],[.025,.009,.079]);
  s.add(rod([0,.016,.14],[0,.024,-.116],.013,.008),m.silver);
  s.add(ball,m.silver,[0,.029,-.132],[.039,.009,.038]);
  for(const dx of [-.027,-.009,.009,.027]){
    s.add(tube([[dx,.029,-.135],[dx,.033,-.164],[dx,.040,-.205],[dx,.039,-.223]],.0044,4,4),m.silver);
  }
}
function addKnife(s:Studio,m:Finishes){
  s.add(ball,m.silver,[0,.014,.12],[.022,.012,.118]);
  const blade=new T.Shape();
  blade.moveTo(-.012,-.04);blade.lineTo(-.012,-.213);
  blade.quadraticCurveTo(.004,-.242,.026,-.210);blade.quadraticCurveTo(.039,-.14,.027,-.05);blade.lineTo(.01,.033);blade.lineTo(-.014,.033);
  const geom=new T.ExtrudeGeometry(blade,{depth:.005,bevelEnabled:false}).rotateX(Math.PI/2);
  s.add(geom,m.silver,[0,.023,0]);
}
export function settingPieces(){
  return {
    charger:dish([[.001,.001],[.22,.001],[.373,.031],[.398,.041],[.390,.046],[.351,.038],[.230,.014],[.001,.014]],64,.017,16),
    plate:dish([[.001,.003],[.19,.003],[.325,.034],[.337,.045],[.328,.049],[.28,.032],[.21,.016],[.001,.016]],64,.020,16),
    napkin:napkin(),
    goblet:lathe([[.001,.003],[.083,.003],[.096,.009],[.089,.014],[.029,.022],[.012,.035],[.010,.119],[.016,.137],[.053,.156],[.093,.205],[.104,.245],[.098,.291],[.090,.322],[.087,.322],[.095,.291],[.10,.246],[.091,.211],[.048,.161],[.009,.143]],20),
    liquid:lathe([[.001,.154],[.046,.165],[.083,.205],[.094,.231],[.092,.236],[.001,.236]],18),
    water:lathe([[.001,0],[.065,0],[.071,.011],[.077,.128],[.076,.153],[.072,.153],[.073,.128],[.066,.014],[.001,.014]],18),
  };
}
type SettingPieces=ReturnType<typeof settingPieces>;
export function setting(s:Studio,m:Finishes,parts:SettingPieces) {
  s.add(parts.charger,m.ceramic);
  s.add(parts.plate,m.ceramic,[0,.026,0]);
  s.with(transform([-.028,.064,.018],[1,1,1],[0,-.22,0]),()=>{
    s.add(parts.napkin,m.napkin);
    s.add(ring(.071,.006,20),m.brass,[0,.032,-.025],[1.12,.55,.61],[Math.PI/2,0,0]);
  });
  s.with(transform([-.455,0,.017]),()=>addFork(s,m));
  s.with(transform([.443,0,.01]),()=>addKnife(s,m));
  s.add(ball,m.silver,[.52,.023,-.113],[.038,.009,.059]);
  s.add(rod([.52,.014,.169],[.52,.019,-.084],.010,.007),m.silver);
  s.add(ball,m.silver,[.52,.014,.165],[.015,.007,.038]);
  s.add(parts.goblet,m.glass,[.386,.008,-.343]);
  s.add(ring(.089,.0027,20),m.lightGold,[.386,.33,-.343]);
  s.add(parts.liquid,m.wine,[.386,.008,-.343]);
  s.add(parts.water,m.glass,[.558,.007,-.255]);
  s.add(ring(.075,.0021,18),m.silver,[.558,.160,-.255]);
}

export function candle(s:Studio,m:Finishes,x:number,z:number,base:number,holder:number,height:number){
  const profile=[[.001,0],[.113,0],[.126,.012],[.126,.028],[.10,.041],[.081,.044],[.08,.064],[.061,.079],[.048,.084],[.031,.128],[.025,.16],[.040,.20],[.044,.23],[.030,.25],[.023,.31],[.025,.36],[.041,.38],[.045,.397],[.074,.41],[.079,.419],[.077,.435],[.049,.438],[.047,.46],[.039,.48]];
  s.add(lathe(profile,26),m.brass,[x,base,z],[1,holder/.48,1]);
  for(const [y,r] of [[.03,.112],[.225,.04],[.423,.077]])s.add(ring(r,.004,26),m.lightGold,[x,base+y*holder/.48,z]);
  const taper=lathe([[.001,0],[.037,0],[.037,.09],[.034,.55],[.029,.89],[.027,.974],[.018,1],[.006,.975]],18);
  s.add(taper,m.wax,[x,base+holder-.012,z],[1,height,1]);
  s.add(rod([x,base+holder+height-.022,z],[x+.002,base+holder+height+.006,z],.004,.003,7),m.wick);
  return new T.Vector3(x+.002,base+holder+height+.006,z);
}
