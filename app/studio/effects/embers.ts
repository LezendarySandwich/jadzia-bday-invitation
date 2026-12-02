import * as T from 'three';

const vertex = `
uniform float clock,pixel,focus,range,awake,mobile;
uniform vec3 hand;
attribute float seed,weight;
varying float alpha,blur,tint;
void main(){
 vec3 p=position;
 p.y=mod(p.y+clock*(.023+.039*seed)+6.5,13.)-6.5;
 p.x+=.22*sin(clock*.14+seed*71.)+.084*cos(clock*.31+seed*33.);
 p.z+=.18*cos(clock*.094+seed*28.);
 vec3 d=p-hand;
 float local=(1.-smoothstep(.06,1.55,length(d)))*awake;
 vec3 away=normalize(d+vec3(.0001));
 p+=local*(.51*away+vec3(-away.y,away.x,away.z*.18)*.42);
 vec4 v=modelViewMatrix*vec4(p,1.);
 float dep=max(.4,-v.z);
 blur=clamp(abs(dep-focus)/max(1.,dep)*1.28,0.,1.);
 float bokeh=step(.94,seed);
 gl_PointSize=clamp((.72+weight*.82+bokeh*blur*6.5)*pixel*clamp(8./dep,.57,2.1),.82*pixel,14.*pixel);
 gl_Position=projectionMatrix*v;
 float wave=.78+.22*sin(clock*.55+seed*60.);
 alpha=range*wave*(.12+weight*.50)*(1.-.62*blur)*(1.-.37*mobile)*smoothstep(.17,1.8,dep);
 alpha*=1.-smoothstep(16.,27.,dep);
 tint=seed;
}`;
const fragment=`
varying float alpha,blur,tint;
void main(){
 vec2 p=(gl_PointCoord-.5)*2.;
 float d=length(p);
 if(d>=1.) discard;
 float rim=1.-smoothstep(.72,1.,d);
 float center=exp(-d*d*(2.7+blur*1.8));
 vec3 c=mix(vec3(1.6,.35,.13),vec3(2.2,1.25,.40),tint);
 gl_FragColor=vec4(c,alpha*(.27*rim+.73*center));
}`;

export function makeEmbers() {
  const n=900,positions=new Float32Array(n*3),seeds=new Float32Array(n),weights=new Float32Array(n);
  let state=11987;
  const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<n;i++){
    positions.set([(rand()-.5)*17,(rand()-.5)*13,-12+rand()*20],i*3);
    seeds[i]=rand();weights[i]=Math.pow(rand(),2.3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));geometry.setAttribute('weight',new T.BufferAttribute(weights,1));
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,uniforms:{clock:{value:0},pixel:{value:1},focus:{value:7},range:{value:1},awake:{value:0},mobile:{value:0},hand:{value:new T.Vector3()}}});
  const dust=new T.Points(geometry,material);dust.frustumCulled=false;dust.name='Nine hundred drifting foil embers';
  const burstGeometry=new T.BufferGeometry(),directions=new Float32Array(64*3),ages=new Float32Array(64);
  for(let i=0;i<64;i++){
    const a=rand()*Math.PI*2, speed=.25+rand()*.91;
    directions.set([Math.cos(a)*speed,.45+rand()*1.15,Math.sin(a)*speed],i*3);ages[i]=rand();
  }
  burstGeometry.setAttribute('position',new T.BufferAttribute(directions,3));burstGeometry.setAttribute('seed',new T.BufferAttribute(ages,1));
  const burstMaterial=new T.ShaderMaterial({depthWrite:false,blending:T.AdditiveBlending,transparent:true,
    uniforms:{age:{value:4},pixel:{value:1}},
    vertexShader:`uniform float age,pixel;attribute float seed;varying float fade;
    void main(){float t=age; vec3 p=position*(1.-exp(-2.1*t));p.y-=.65*t*t;vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;gl_PointSize=clamp((1.7+seed*2.3)*pixel*6./max(2.,-v.z),1.,7.);
    fade=(1.-smoothstep(.19+seed*.4,1.15+seed*.22,t))*smoothstep(0.,.035,t);}`,
    fragmentShader:`varying float fade;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(3.1,1.15,.23,fade*(1.-d*d));}`});
  const burst=new T.Points(burstGeometry,burstMaterial);burst.visible=false;burst.frustumCulled=false;
  const group=new T.Group();group.add(dust,burst);
  let launched=-10;
  return {group,
    ignite(at:T.Vector3,time:number) {burst.position.copy(at);launched=time;},
    update(time:number,ratio:number,focus:number,pointer:T.Vector3,influence:number,mobile:boolean,reduced:boolean){
      const u=material.uniforms;u.clock.value=reduced?0:time;u.pixel.value=ratio;u.focus.value=focus;
      u.hand.value.copy(pointer);u.awake.value=reduced?0:influence;u.mobile.value=Number(mobile);
      burst.visible=!reduced&&time-launched<1.4;
      burstMaterial.uniforms.age.value=time-launched;burstMaterial.uniforms.pixel.value=ratio;
    },
    dispose(){geometry.dispose();material.dispose();burstGeometry.dispose();burstMaterial.dispose();}
  };
}
