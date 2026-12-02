import * as T from 'three';

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const bloomShader = `
uniform sampler2D image;
uniform vec2 stepUv;
uniform float extractLight;
varying vec2 vUv;
vec3 light(vec2 uv) {
  vec3 color = texture2D(image, uv).rgb;
  float intensity = max(max(color.r, color.g), color.b);
  return color * mix(1.0, smoothstep(1.45, 3.4, intensity), extractLight);
}
void main() {
  vec3 color = light(vUv) * 0.227027;
  color += (light(vUv + stepUv * 1.384615) + light(vUv - stepUv * 1.384615)) * 0.316216;
  color += (light(vUv + stepUv * 3.230769) + light(vUv - stepUv * 3.230769)) * 0.070270;
  gl_FragColor = vec4(color, 1.0);
}`;

const focusShader = `
uniform sampler2D image, depthImage;
uniform vec2 pixel;
uniform float nearPlane, farPlane, focus, aperture;
varying vec2 vUv;
float distanceToCamera(float z) {
  return nearPlane * farPlane / (farPlane - z * (farPlane - nearPlane));
}
void main() {
  float depth = distanceToCamera(texture2D(depthImage, vUv).r);
  float radius = min(2.8, abs(depth-focus) / max(0.5, depth) * aperture);
  vec2 d = pixel * radius;
  vec3 c = texture2D(image, vUv).rgb * 0.40;
  c += texture2D(image, vUv + d * vec2(0.0, 1.0)).rgb * 0.12;
  c += texture2D(image, vUv + d * vec2(0.951, 0.309)).rgb * 0.12;
  c += texture2D(image, vUv + d * vec2(0.588,-0.809)).rgb * 0.12;
  c += texture2D(image, vUv + d * vec2(-0.588,-0.809)).rgb * 0.12;
  c += texture2D(image, vUv + d * vec2(-0.951,0.309)).rgb * 0.12;
  gl_FragColor = vec4(c, 1.0);
}`;

const compositeShader = `
uniform sampler2D still, moving, bloom;
uniform vec3 candlePools[4];
uniform vec2 poolAspect;
varying vec2 vUv;
void main() {
  vec4 overlay = texture2D(moving, vUv);
  float flicker=1.0;
  for(int i=0;i<4;i++){
    vec2 delta=(vUv-candlePools[i].xy)*poolAspect;
    float pool=max(0.0,1.0-dot(delta,delta)*26.0);
    flicker+=candlePools[i].z*pool*pool;
  }
  vec3 color = texture2D(still, vUv).rgb * flicker * (1.0-overlay.a) + overlay.rgb;
  color += texture2D(bloom, vUv).rgb * .17;
  gl_FragColor=vec4(color,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makePost(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const main = new T.WebGLRenderTarget(1,1,{ type, depthBuffer:true });
  main.depthTexture = new T.DepthTexture(1,1,T.UnsignedIntType);
  const graded=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
  const live = new T.WebGLRenderTarget(1,1,{ type, depthBuffer:true });
  const copy = new T.ShaderMaterial({
    vertexShader, depthTest:true, depthWrite:true, depthFunc:T.AlwaysDepth,
    uniforms:{ image:{value:main.texture}, depthImage:{value:main.depthTexture} },
    fragmentShader:`uniform sampler2D image,depthImage;varying vec2 vUv;
      void main(){gl_FragDepth=texture2D(depthImage,vUv).r;gl_FragColor=vec4(0.0);}`
  });
  const h = new T.WebGLRenderTarget(1,1,{ type, depthBuffer:false });
  const v = h.clone();
  const blur = new T.ShaderMaterial({
    vertexShader, fragmentShader:bloomShader, depthTest:false, depthWrite:false,
    uniforms:{ image:{value: main.texture}, stepUv:{value:new T.Vector2()}, extractLight:{value:1} }
  });
  const focus = new T.ShaderMaterial({
    vertexShader, fragmentShader:focusShader, depthTest:false, depthWrite:false,
    uniforms:{
      image:{value:main.texture}, depthImage:{value:main.depthTexture}, bloom:{value:v.texture},
      pixel:{value:new T.Vector2(1,1)}, nearPlane:{value:camera.near}, farPlane:{value:camera.far},
      focus:{value:6}, aperture:{value:3}
    }
  });
  const candlePools=Array.from({length:4},()=>new T.Vector3());
  const lightProjection=new T.Vector3();
  const finish = new T.ShaderMaterial({
    vertexShader,fragmentShader:compositeShader,depthTest:false,depthWrite:false,
    uniforms:{ still:{value:graded.texture}, moving:{value:live.texture}, bloom:{value:v.texture}, candlePools:{value:candlePools},poolAspect:{value:new T.Vector2(1,1)} }
  });
  let valid=false,fullWidth=1,fullHeight=1;
  const scene=new T.Scene(), screenCamera=new T.Camera(), plane=new T.PlaneGeometry(2,2);
  const quad=new T.Mesh(plane,blur); quad.frustumCulled=false;scene.add(quad);
  return {
    size(width:number,height:number,realtimeScale:number) {
      fullWidth=width;fullHeight=height;valid=false;finish.uniforms.poolAspect.value.set(width/height,1);
      graded.setSize(width,height);
      live.setSize(Math.max(1,Math.round(width*realtimeScale)),Math.max(1,Math.round(height*realtimeScale)));
      h.setSize(Math.max(1,Math.ceil(live.width/4)),Math.max(1,Math.ceil(live.height/4)));
      v.setSize(h.width,h.height);
    },
    draw(world:T.Scene, moving:T.Scene, distance:number, aperture:number, cache:boolean, redraw:boolean, inputScale:number, lights:T.PointLight[]) {
      const w=Math.max(1,Math.round(fullWidth*inputScale)),hgt=Math.max(1,Math.round(fullHeight*inputScale));
      if(main.width!==w||main.height!==hgt){main.setSize(w,hgt);valid=false;}
      if(!valid||redraw||!cache) {
        renderer.setRenderTarget(main);renderer.render(world,camera);
        focus.uniforms.pixel.value.set(1/w,1/hgt);focus.uniforms.focus.value=distance;focus.uniforms.aperture.value=aperture;
        quad.material=focus;renderer.setRenderTarget(graded);renderer.render(scene,screenCamera);valid=true;
      }
      // Copy geometry depth into the smaller transparent effects layer so flames,
      // petals, and dust pass behind the real chair, card and table as they move.
      quad.material=copy;renderer.setRenderTarget(live);renderer.render(scene,screenCamera);
      renderer.autoClear=false;renderer.render(moving,camera);renderer.autoClear=true;
      quad.material=blur;
      blur.uniforms.image.value=live.texture;blur.uniforms.extractLight.value=1;
      blur.uniforms.stepUv.value.set(1.4/h.width,0);
      renderer.setRenderTarget(h);renderer.render(scene,screenCamera);
      blur.uniforms.image.value=h.texture;blur.uniforms.extractLight.value=0;
      blur.uniforms.stepUv.value.set(0,1.4/v.height);
      renderer.setRenderTarget(v);renderer.render(scene,screenCamera);
      if(cache)lights.forEach((light,i)=>{
        lightProjection.copy(light.position);lightProjection.y-=.65;lightProjection.project(camera);
        candlePools[i].set(lightProjection.x*.5+.5,lightProjection.y*.5+.5,(light.intensity-1.75)*.18);
      });
      quad.material=finish;renderer.setRenderTarget(null);renderer.render(scene,screenCamera);
    },
    dispose() { main.dispose();graded.dispose();focus.dispose();live.dispose();h.dispose();v.dispose();copy.dispose();blur.dispose();finish.dispose();plane.dispose(); }
  };
}
