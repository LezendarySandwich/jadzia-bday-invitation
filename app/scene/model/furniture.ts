import * as T from "three";
import { type Finishes } from "./finishes";
import { box, cylinder, lathe, ring, rod, Studio, TAU, tube, type P } from "./studio";

export const TABLE_HEIGHT=1.17, RX=3.32, RZ=2.58;

// Project the glaze and wood grain from above; map the rolled rim continuously.
export function dish(profile:number[][],segments:number,scallop=0,lobes=16) {
  const g=lathe(profile,segments);
  const max=Math.max(...profile.map(p=>p[0])), p=g.attributes.position, uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)/max;
    const wave=1+scallop*Math.cos(lobes*Math.atan2(z,x))*Math.pow(r,3);
    p.setX(i,x*wave);p.setZ(i,z*wave);
    uv.setXY(i,.5+x/(2*max),.5+z/(2*max));
  }
  g.computeVertexNormals();return g;
}
export function table(s:Studio,m:Finishes){
  s.add(dish([[.001,-.082],[.97,-.082],[.998,-.052],[1,-.024],[.997,-.010],[.986,0],[.001,0]],128),m.tabletop,[0,TABLE_HEIGHT,0],[RX,1,RZ]);
  for(const [r,y,t] of [[.994,-.044,.006],[.932,.002,.0038],[.941,.002,.0024]]){
    s.add(ring(1,t,128),m.brass,[0,TABLE_HEIGHT+y,0],[RX*r,.8,RZ*r]);
  }
  const skirt=lathe([[.93,0],[.95,.018],[.957,.035],[.956,.115],[.965,.134],[.96,.153]],112);
  s.add(skirt,m.veneer,[0,TABLE_HEIGHT-.23,0],[RX,1,RZ]);
  const column=lathe([[.32,0],[.42,.036],[.44,.08],[.39,.13],[.32,.15],[.28,.22],[.24,.28],[.22,.38],[.25,.5],[.30,.57],[.3,.61],[.23,.66],[.29,.77],[.40,.83],[.50,.91],[.50,.96]],48);
  for(const x of [-1.4,1.4]){
    s.add(column,m.walnut,[x,.055,0]);
    for(const sign of [-1,1]){
      const path:P[]=[[x,.27,0],[x,.24,sign*.39],[x,.12,sign*.67],[x,.095,sign*.88]];
      s.add(tube(path,.094,16),m.veneer);
      s.add(cylinder,m.brass,[x,.055,sign*.9],[.095,.054,.12]);
    }
    s.add(ring(.249,.009),m.brass,[x,.455,0]);
  }
  s.add(box,m.veneer,[0,.29,0],[2.96,.12,.13]);
}
export function chair(m:Finishes) {
  const s=new Studio();
  const front= -.285,back=.29;
  for(const side of [-1,1]){
    s.add(rod([side*.318,.015,-.34],[side*.275,.648,front],.028,.043,9),m.timber);
    s.add(rod([side*.326,.015,.365],[side*.266,.65,back],.028,.043,9),m.timber);
    for(const z of [-.34,.365])s.add(cylinder,m.brass,[side*(z<0?.318:.326),.031,z],[.03,.055,.03]);
    s.add(tube([[side*.267,.62,back],[side*.292,.89,.316],[side*.335,1.22,.38],[side*.32,1.49,.424],[side*.24,1.56,.438]],.038),m.timber);
  }
  // The upper back is formed from a steam-bent hoop with an open lyre below it.
  s.add(tube([[-.30,1.39,.415],[-.30,1.49,.43],[-.20,1.57,.445],[0,1.599,.45],[.2,1.57,.445],[.30,1.49,.43],[.3,1.39,.415]],.057,24),m.walnut);
  s.add(tube([[-.282,.76,.304],[-.21,.856,.322],[-.18,1.04,.353],[0,1.232,.382],[.18,1.04,.353],[.21,.856,.322],[.282,.76,.304]],.025,20),m.timber);
  s.add(tube([[-.284,1.37,.394],[-.205,1.281,.385],[0,1.225,.382],[.205,1.281,.385],[.284,1.37,.394]],.027,16),m.timber);
  s.add(ring(1,.055,40),m.walnut,[0,.634,-.004],[.368,.68,.34]);
  s.add(dish([[.001,-.056],[.98,-.056],[1,-.022],[.98,.001],[.001,.001]],38),m.walnut,[0,.648,-.006],[.37,1,.34]);
  s.add(dish([[.001,0],[.99,0],[1,.004],[.95,.014],[.001,.017]],38),m.woven,[0,.652,-.006],[.325,1,.294]);
  s.add(ring(1,.009,36),m.ochre,[0,.667,-.006],[.327,.5,.296]);
  s.add(ring(1,.083,32),m.timber,[0,.321,.028],[.294,.33,.30]);
  return s.group();
}
export function room(s:Studio,m:Finishes) {
  const floor=new T.PlaneGeometry(25,25).rotateX(-Math.PI/2);
  s.add(floor,m.floor,[0,-.018,0]);
  function paneledWall(length:number) {
    s.add(box,m.wall,[0,3.47,0],[length,7,.16]);
    s.add(box,m.panel,[0,.83,.10],[length,1.7,.11]);
    for(let x=-length/2+.72;x<length/2;x+=1.44){
      for(const xx of [-.62,.62])s.add(box,m.trim,[x+xx,.82,.18],[.045,1.3,.065]);
      for(const y of [.169,1.475])s.add(box,m.trim,[x,y,.18],[1.286,.04,.065]);
    }
    for(const [y,h,d] of [[.08,.16,.24],[1.63,.1,.23],[1.72,.04,.25],[3.79,.075,.15]]){
      s.add(box,m.trim,[0,y,d*.5],[length,h,d]);
    }
  }
  const position=new T.Matrix4().makeTranslation(0,0,-6.4);s.with(position,()=>paneledWall(17));
  for(const dir of [-1,1]){
    const side=new T.Matrix4().makeRotationY(-dir*Math.PI/2).setPosition(dir*8.3,0,0);
    s.with(side,()=>paneledWall(17));
  }
}
