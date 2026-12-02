import * as THREE from "three";
import type { CandlePosition } from "./candles";

export function buildCandlelight(seats:CandlePosition[]) {
  const group=new THREE.Group();
  const flamesGeometry=new THREE.InstancedBufferGeometry();
  const quad=new THREE.PlaneGeometry(1,1);
  flamesGeometry.index=quad.index;flamesGeometry.attributes.position=quad.attributes.position;
  flamesGeometry.attributes.uv=quad.attributes.uv;
  const origins=new Float32Array(seats.length*3);
  const phase=new Float32Array(seats.length);
  const strengths=new THREE.InstancedBufferAttribute(new Float32Array(seats.length),1).setUsage(THREE.DynamicDrawUsage);
  seats.forEach((s,i)=>{s.wick.toArray(origins,3*i);phase[i]=(i*3.7125+.83)*2.1;});
  flamesGeometry.setAttribute("aOrigin",new THREE.InstancedBufferAttribute(origins,3));
  flamesGeometry.setAttribute("aSeed",new THREE.InstancedBufferAttribute(phase,1));
  flamesGeometry.setAttribute("aBurn",strengths);
  flamesGeometry.instanceCount=seats.length;
  const flames=new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 aOrigin;
      attribute float aSeed, aBurn;
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed, vBurn;
      void main(){
        vUv=uv; vSeed=aSeed; vBurn=aBurn;
        float t=uTime;
        float sway=(sin(t*3.7+aSeed)*.65+sin(t*6.9+aSeed*2.4)*.35);
        float breath=1.+.04*sin(t*7.8+aSeed)+.025*sin(t*12.1+aSeed*.7);
        vec4 origin=modelViewMatrix*vec4(aOrigin,1.);
        vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);
        vec3 right=vec3(1.,0.,0.);
        origin.xyz+=up*(((uv.y-.14)*.254)*breath*mix(.62,1.,aBurn));
        origin.xyz+=right*((uv.x-.5)*.181 + sway*.015*pow(uv.y,2.));
        gl_Position=projectionMatrix*origin;
      }`,
    fragmentShader:`
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed, vBurn;
      void main(){
        vec2 p=vec2((vUv.x-.5)*2.,(vUv.y-.14)/.78);
        float y=clamp(p.y,0.,1.);
        float bend=.16*y*y*(sin(uTime*3.7+vSeed)+.33*sin(uTime*7.2+.8*vSeed));
        float x=p.x-bend;
        float h=smoothstep(-.055,.05,p.y)*(1.-smoothstep(.91,1.,p.y));
        float width=.35*pow(max(0.,sin(3.14159*pow(y,.56))),.78)+.018;
        float shell=(1.-smoothstep(width*.61,width+.037,abs(x)))*h;
        float heart=(1.-smoothstep(.015,.12*(1.-y)+.018,abs(x+.018)))*
          smoothstep(-.005,.07,p.y)*(1.-smoothstep(.46,.83,p.y));
        float blue=exp(-32.*x*x-85.*(p.y-.12)*(p.y-.12))*h;
        float aura=exp(-6.8*x*x-7.1*(p.y-.31)*(p.y-.31))*h;
        float ember=exp(-880.*p.x*p.x-1460.*p.y*p.y);
        vec3 color=vec3(3.65,1.12,.10)*shell+vec3(2.5,2.75,2.05)*heart+
          vec3(.42,.86,2.50)*blue+.17*vec3(1.65,.55,.10)*aura;
        color*=vBurn;
        color+=vec3(1.27,.34,.085)*ember*mix(.64,1.,vBurn);
        if(max(max(color.r,color.g),color.b)<.002)discard;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const fire=new THREE.Mesh(flamesGeometry,flames);
  fire.name="Ten shader flames and resting wick embers";fire.frustumCulled=false;fire.renderOrder=4;group.add(fire);
  const lights=seats.map(s=>{
    const light=new THREE.PointLight(0xffbc78,0,4.25,2);
    light.position.copy(s.wick);light.position.y+=.085;group.add(light);return light;
  });

  const hoverGeo=new THREE.InstancedBufferGeometry();
  hoverGeo.index=quad.index;hoverGeo.attributes.position=quad.attributes.position;hoverGeo.attributes.uv=quad.attributes.uv;
  const feet=new Float32Array(seats.length*3);
  seats.forEach((s,i)=>s.foot.toArray(feet,i*3));
  const hoverStrength=new THREE.InstancedBufferAttribute(new Float32Array(seats.length),1).setUsage(THREE.DynamicDrawUsage);
  hoverGeo.setAttribute("aFoot",new THREE.InstancedBufferAttribute(feet,3));hoverGeo.setAttribute("aHover",hoverStrength);
  hoverGeo.instanceCount=seats.length;
  const haloMaterial=new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec3 aFoot;
      attribute float aHover;
      varying vec2 vUv;
      varying float vHover;
      void main(){
        vUv=uv;vHover=aHover;
        vec3 p=aFoot+vec3(position.x*.89,.006,position.y*.89);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float uTime;
      varying vec2 vUv;
      varying float vHover;
      void main(){
        vec2 p=vUv-.5;float d=length(p);float ring=abs(d-.39);
        float line=exp(-16500.*ring*ring);
        float aura=exp(-740.*ring*ring)*.17 + exp(-d*d*20.)*.14;
        float glow=.86+.14*cos(atan(p.y,p.x)-uTime*.65);
        float energy=(line+aura)*glow*vHover;
        if(energy<.002)discard;
        gl_FragColor=vec4(vec3(1.72,.85,.32)*energy,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,side:THREE.DoubleSide,
  });
  const halos=new THREE.Mesh(hoverGeo,haloMaterial);
  halos.name="Warm rings at hovered candlesticks";halos.frustumCulled=false;halos.renderOrder=2;group.add(halos);
  let first=true;
  function update(time:number,dt:number,lit:readonly boolean[],hover:number|null,own:number|null,reduced:boolean) {
    const clock=reduced?0:time;
    flames.uniforms.uTime.value=clock;haloMaterial.uniforms.uTime.value=clock;
    const step=first||reduced?1:1-Math.exp(-Math.min(.18,Math.max(0,dt))*8);
    for(let i=0;i<seats.length;i++){
      const burning=lit[i]?1:0;
      const b=THREE.MathUtils.lerp(strengths.getX(i),burning,step);
      strengths.setX(i,b);
      const h=hover===i+1?1:own===i+1?.32:0;
      hoverStrength.setX(i,THREE.MathUtils.lerp(hoverStrength.getX(i),h,step));
      const flicker=1+.075*Math.sin(clock*7.9+phase[i])+.025*Math.sin(clock*12.1+phase[i]*2.4);
      lights[i].intensity=.008+2.95*b*flicker+.12*hoverStrength.getX(i);
    }
    strengths.needsUpdate=true;hoverStrength.needsUpdate=true;first=false;
  }
  return {group,update};
}
