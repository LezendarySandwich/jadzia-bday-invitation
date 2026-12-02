import * as T from 'three';

export function makeAtmosphere(positions:T.Vector3[]) {
  const group=new T.Group();group.name='Candle flames and air';
  const practicals=new T.Group();
  const bulb=new T.LatheGeometry([
    new T.Vector2(0,0),new T.Vector2(.031,.025),new T.Vector2(.039,.065),
    new T.Vector2(.028,.107),new T.Vector2(.012,.147),new T.Vector2(0,.184)
  ],10);
  const shell=new T.MeshBasicMaterial({color:new T.Color(5.2,1.25,.12),toneMapped:false});
  const core=new T.MeshBasicMaterial({color:new T.Color(6.6,3.9,1.05),toneMapped:false});
  const flames=new T.InstancedMesh(bulb,shell,positions.length);
  const cores=new T.InstancedMesh(bulb,core,positions.length);
  flames.frustumCulled=false; cores.frustumCulled=false;
  flames.instanceMatrix.setUsage(T.DynamicDrawUsage);cores.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(flames,cores);
  // Distribute four actual warm light sources among the candles. The other flames
  // share their local illumination while all of their emissive tips bloom.
  const seeds = [[-.8, .7],[.8,.7],[-.8,-.7],[.8,-.7]];
  const used=new Set<number>();
  const lights=seeds.flatMap(([x,z]) => {
    let index=-1, best=Infinity;
    positions.forEach((p,i) => {
      const score=(p.x-x)**2+(p.z-z)**2;
      if (!used.has(i) && score<best) {best=score;index=i;}
    });
    if (index<0) return [];
    used.add(index);
    const light=new T.PointLight(0xffab61,1.75,4.1,2);
    light.position.copy(positions[index]); light.position.y+=.1;practicals.add(light);return [light];
  });
  const stamp=new T.Object3D();
  function flameTick(t:number) {
    positions.forEach((p,i)=>{
      const wobble=Math.sin(t*7.7+i*3.17)*.07+Math.sin(t*12.4+i*1.7)*.045;
      stamp.position.copy(p);
      stamp.rotation.set(0,0,wobble);
      const size=i<3?.51:.83;
      stamp.scale.set(.96-wobble*.8,1+wobble,.93).multiplyScalar(size);
      stamp.updateMatrix();flames.setMatrixAt(i,stamp.matrix);
      stamp.position.y+=.008;stamp.scale.set(.60,.63+wobble,.6).multiplyScalar(size);stamp.updateMatrix();cores.setMatrixAt(i,stamp.matrix);
    });
    flames.instanceMatrix.needsUpdate=true;cores.instanceMatrix.needsUpdate=true;
    lights.forEach((light,i)=>{light.intensity=1.75+Math.sin(t*7.2+i)*.13+Math.sin(t*11.85+i*2)*.08;});
  }
  const count=54, dustPositions=new Float32Array(count*3), seedsDust=new Float32Array(count*3);
  function noise(i:number) {const n=Math.sin(i*78.231+2.19)*4187.234;return n-Math.floor(n);}
  for(let i=0;i<count;i++) {
    seedsDust[i*3]=(noise(i*3)-.5)*11;
    seedsDust[i*3+1]=noise(i*3+1)*4.4;
    seedsDust[i*3+2]=(noise(i*3+2)-.5)*8;
  }
  const dustGeometry=new T.BufferGeometry();
  dustGeometry.setAttribute('position',new T.BufferAttribute(dustPositions,3).setUsage(T.DynamicDrawUsage));
  const dustMat=new T.ShaderMaterial({
    uniforms:{pixelRatio:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float pixelRatio; varying float alpha; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(27./max(2.,-p.z),.9,2.8)*pixelRatio;alpha=.15+.21*fract(position.x*15.19);}`,
    fragmentShader:`varying float alpha; void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.74,.44,alpha*(1.-smoothstep(.04,1.,d)));}`
  });
  const dust=new T.Points(dustGeometry,dustMat);dust.frustumCulled=false;group.add(dust);
  const petalShape=new T.Shape();petalShape.moveTo(0,-.08);
  petalShape.bezierCurveTo(-.14,.02,-.12,.17,-.02,.12);
  petalShape.bezierCurveTo(.05,.19,.13,.06,0,-.08);
  const petalGeo=new T.ShapeGeometry(petalShape,3), foilGeo=new T.PlaneGeometry(.05,.13);
  const petalMat=new T.MeshStandardMaterial({roughness:.68,side:T.DoubleSide});
  const foilMat=new T.MeshStandardMaterial({color:0xf7cc79,metalness:.62,roughness:.31,side:T.DoubleSide});
  const petals=new T.InstancedMesh(petalGeo,petalMat,45), foil=new T.InstancedMesh(foilGeo,foilMat,23);
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage);foil.instanceMatrix.setUsage(T.DynamicDrawUsage);
  petals.visible=foil.visible=false;petals.frustumCulled=foil.frustumCulled=false;group.add(petals,foil);
  [0xb74660,0xd97d83,0xe8abb0,0x8b314c,0xf2cfbb].forEach((c,j)=>{for(let i=j;i<45;i+=5) petals.setColorAt(i,new T.Color(c));});
  let burstAge=9; const origin=new T.Vector3();
  function tick(t:number,dt:number,reduce:boolean,ratio:number) {
    flameTick(reduce ? 0 : t);dust.visible=!reduce;
    if (!reduce) {
      for(let i=0;i<count;i++) {
        dustPositions[i*3]=seedsDust[i*3]+Math.sin(t*.14+i)*.31;
        dustPositions[i*3+1]=(seedsDust[i*3+1]+t*.072)%4.4+.2;
        dustPositions[i*3+2]=seedsDust[i*3+2]+Math.cos(t*.133+i)*.24;
      }
      dustGeometry.attributes.position.needsUpdate=true;dustMat.uniforms.pixelRatio.value=ratio;
    }
    burstAge+=dt;petals.visible=foil.visible=burstAge<3.5&&!reduce;
    if(!petals.visible)return;
    [petals,foil].forEach((mesh,j)=>{
      for(let i=0;i<mesh.count;i++) {
        const id=i+j*47, a=noise(id*8)*Math.PI*2, speed=.42+noise(id*8+1)*1.75;
        const age=burstAge, lift=1.4+noise(id*8+2)*2.8;
        stamp.position.set(origin.x+Math.cos(a)*speed*age, origin.y+lift*age-1.48*age*age, origin.z+Math.sin(a)*speed*age);
        stamp.rotation.set(age*(1.7+noise(id*8+3)*3.3)+a,age*2.4+a,age*2.1);
        stamp.scale.setScalar(Math.max(0,Math.min(1,(3.5-age)*1.6))*(.55+noise(id*8+5)*.58));
        stamp.updateMatrix();mesh.setMatrixAt(i,stamp.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    });
  }
  return {group,practicals,lights,tick,burst(position:T.Vector3) {origin.copy(position);burstAge=0;}};
}
