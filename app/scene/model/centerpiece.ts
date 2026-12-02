import * as T from "three";
import { type Finishes } from "./finishes";
import { ball, cylinder, lathe, random, ring, rod, Studio, TAU, transform, tube, type P } from "./studio";
import { TABLE_HEIGHT } from "./furniture";

function petalShape(){
  const w=5,h=4,vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const t=j/h,u=i/w*2-1;
    const width=(.16+.84*Math.sin(t*Math.PI*.58))*.07;
    vertices.push(u*width,.112*t-.021*t*t*u*u+.005*Math.sin(i*2.6)*t*t,
      .065*t*t-.031*u*u*t+.011*Math.sin(4*t+u)*t);
    uv.push(i/w,t);
    if(i<w&&j<h){const a=j*(w+1)+i,b=a+w+1;indices.push(a,b,a+1,b,b+1,a+1);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function leafShape(){
  const g=new T.SphereGeometry(1,8,5),p=g.attributes.position;
  for(let k=0;k<p.count;k++){
    const z=p.getZ(k),x=p.getX(k);
    p.setXYZ(k,x*.038,.01*p.getY(k)+z*z*.02,.073*z);
  }
  g.computeVertexNormals();return g;
}
function flowers(s:Studio,m:Finishes,x:number,z:number,flip:number){
  const rng=random(flip>0?7879:4993);
  const jar=lathe([[.002,0],[.073,0],[.083,.014],[.078,.026],[.09,.05],[.108,.134],[.095,.178],[.066,.194],[.06,.211],[.068,.222],[.071,.232],[.05,.232]],40);
  s.add(jar,m.brass,[x,TABLE_HEIGHT+.012,z]);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    s.add(tube([[x+.081*Math.sin(a),TABLE_HEIGHT+.044,z+.081*Math.cos(a)],[x+.104*Math.sin(a),TABLE_HEIGHT+.120,z+.104*Math.cos(a)],[x+.096*Math.sin(a),TABLE_HEIGHT+.17,z+.096*Math.cos(a)]],.0025,7,4),m.lightGold);
  }
  const petal=petalShape(),leaf=leafShape();
  m.ruby.side=m.rose.side=m.blush.side=T.DoubleSide;
  const starts:P=[x,TABLE_HEIGHT+.228,z];
  for(let i=0;i<7;i++){
    const a=i*2.4+flip,r=i===0?0:.105+.09*rng();
    const head:P=[x+Math.sin(a)*r,TABLE_HEIGHT+.34+rng()*.125,z+Math.cos(a)*r],
      mid:P=[x+Math.sin(a)*r*.44,TABLE_HEIGHT+.314,z+Math.cos(a)*r*.44];
    s.add(tube([starts,mid,head],.006,8,5),m.stem);
    const tint=i%4===2?m.blush:i%3===1?m.rose:m.ruby;
    s.with(transform(head,[1,1,1],[(rng()-.5)*.48,a,(rng()-.5)*.42]),()=>{
      s.add(ball,tint,[0,.052,0],[.058,.047,.058]);
      for(let layer=0;layer<3;layer++){
        const n=layer===0?9:layer===1?7:5,rad=.059-layer*.021;
        for(let p=0;p<n;p++){
          const angle=p*TAU/n+layer*.72,scale=.86-layer*.12+rng()*.14;
          s.with(transform([Math.sin(angle)*rad,.014+layer*.014,Math.cos(angle)*rad],[scale,scale,scale],[0,angle,0]),()=>{
            s.add(petal,tint,[0,0,0],[1,1,1],[.44-layer*.31,0,(rng()-.5)*.2]);
          });
        }
      }
    });
  }
  for(let i=0;i<10;i++){
    const a=i*2.4+.3,r=.15+.10*rng(),tip:P=[x+Math.sin(a)*r,TABLE_HEIGHT+.3+.11*rng(),z+Math.cos(a)*r];
    s.add(rod(starts,tip,.004,.002,5),m.stem);
    s.add(leaf,m.leaf,tip,[1,1,1],[.38,a,-.3]);
  }
}
function cherry(s:Studio,m:Finishes,p:P,angle:number,scale:number){
  s.with(transform(p,[scale,scale,scale],[0,angle,0]),()=>{
    s.add(ball,m.berry,[0,.028,0],[.039,.033,.039]);
    s.add(tube([[0,.051,0],[.004,.075,.003],[.017,.117,.011],[.037,.137,.016]],.003,10,5),m.stem);
  });
}
function cake(s:Studio,m:Finishes,flames:T.Vector3[]){
  const base=TABLE_HEIGHT+.018,z=.045;
  const foot=lathe([[.001,0],[.13,0],[.151,.012],[.147,.029],[.107,.043],[.074,.062],[.060,.087],[.059,.135],[.082,.159],[.16,.178],[.29,.186],[.335,.193],[.345,.205],[.34,.215],[.001,.216]],48);
  s.add(foot,m.china,[0,base,z]);
  s.add(ring(.341,.0045,80),m.lightGold,[0,base+.207,z]);
  const frosting=lathe([[.001,0],[.25,0],[.271,.015],[.277,.032],[.278,.211],[.274,.236],[.262,.25],[.245,.254],[.001,.254]],48);
  const bottom=base+.216,top=bottom+.254;
  s.add(frosting,m.pink,[0,bottom,z]);
  for(let k=0;k<48;k++){
    const a=k*TAU/48,x=.265*Math.sin(a),zz=z+.265*Math.cos(a);
    s.add(ball,m.icing,[x,top+.002,zz],[.021,.018,.029],[.19,a+.56,.12]);
    s.add(ball,m.icing,[x,bottom+.018,zz],[.020,.017,.026],[.12,a+.75,.05]);
  }
  for(let k=0;k<12;k++){
    const a=k*TAU/12,b=(k+1)*TAU/12;
    const pts:P[]=[];
    for(let i=0;i<=6;i++){
      const angle=a+(b-a)*i/6;
      pts.push([.279*Math.sin(angle),top-.045-.037*Math.sin(i*Math.PI/6),z+.279*Math.cos(angle)]);
    }
    s.add(tube(pts,.0065,12,5),m.icing);
    s.add(ball,m.icing,[pts[0][0],top-.048,pts[0][2]],[.012,.014,.012]);
  }
  for(const [x,zz,rot] of [[-.17,.03,-.6],[.16,.04,1.2],[.034,-.11,.35]])cherry(s,m,[x,top+.002,z+zz],rot,.74);
  for(const [x,zz,h] of [[-.105,-.043,.24],[.005,.044,.29],[.112,-.018,.245]]){
    s.add(cylinder,m.icing,[x,top+h/2,z+zz],[.013,h,.013]);
    const points:P[]=[];
    for(let n=0;n<=28;n++){const a=n*TAU*3/28;points.push([x+.013*Math.sin(a),top+h*n/28,z+zz+.013*Math.cos(a)]);}
    s.add(tube(points,.0023,30,4),m.berry);
    s.add(rod([x,top+h,z+zz],[x,top+h+.011,z+zz],.0027,.002,5),m.wick);
    flames.push(new T.Vector3(x,top+h+.012,z+zz));
  }
}
export function centerpiece(s:Studio,m:Finishes,flames:T.Vector3[]){
  const runner=new T.PlaneGeometry(.77,3.67,8,36).rotateX(-Math.PI/2),p=runner.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    p.setY(i,.004*Math.cos(x*34+.45*Math.sin(z*8))+.004*Math.sin(z*11+x*9)+.003*z*z);
  }
  runner.computeVertexNormals();s.add(runner,m.cloth,[0,TABLE_HEIGHT+.012,0],[1,1,1],[0,Math.PI/2,0]);
  cake(s,m,flames);
  flowers(s,m,-1.02,-.034,1);flowers(s,m,1.05,.04,-1);
  for(const [x,z,a] of [[-.57,.23,.1],[-.49,.26,-2.1],[1.48,-.17,.65],[1.58,-.23,-.65],[-1.54,.09,-1]]){
    cherry(s,m,[x,TABLE_HEIGHT+.028,z],a,.94);
  }
}
