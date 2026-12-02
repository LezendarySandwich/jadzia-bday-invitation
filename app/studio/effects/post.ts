import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { StudioLayers } from './software';

export function studioPost(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,software:boolean) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float'),type=hdr?T.HalfFloatType:T.UnsignedByteType;
  const target=new T.WebGLRenderTarget(1,1,{type,depthBuffer:true});
  const composer=new EffectComposer(renderer,target);composer.renderToScreen=false;composer.setPixelRatio(1);
  const layers=new StudioLayers(scene,camera,type);
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.20,.54,hdr?1.58:.92);
  composer.addPass(layers);composer.addPass(bloom);
  const grade=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{offset:{value:layers.imageShift},beauty:{value:layers.beauty.texture},fx:{value:composer.readBuffer.texture},ref:{value:layers.reference.texture},clock:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D beauty,fx,ref;uniform float clock;uniform vec2 offset;varying vec2 vUv;
    void main(){
      vec3 c=texture2D(beauty,vUv-offset).rgb+texture2D(fx,vUv).rgb-texture2D(ref,vUv).rgb;
      vec2 p=vUv-.5;float vignette=smoothstep(.23,.74,length(p*vec2(1.,.91)));
      gl_FragColor=vec4(max(c,vec3(0.))*(1.-vignette*.14),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=vec3(.024,.008,.014)*(1.-smoothstep(.03,.23,max(gl_FragColor.r,gl_FragColor.b)));
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(clock*9.)*.47,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=grain*.0028;
    }`
  });
  const quad=new FullScreenQuad(grade);
  const gl=renderer.getContext() as WebGL2RenderingContext;
  const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES) as Int32Array;
  const maxSamples=Math.min(renderer.capabilities.maxSamples,Math.max(0,...supported));
  const sizes={width:1,height:1,fxWidth:1,fxHeight:1,samples:0};
  return {
    sizes,
    resize(width:number,height:number,ratio:number,fxScale:number) {
      sizes.width=Math.max(1,Math.floor(width*ratio));sizes.height=Math.max(1,Math.floor(height*ratio));
      sizes.samples=Math.min(maxSamples,sizes.width*sizes.height>2800000?2:4);
      sizes.fxWidth=Math.max(2,Math.round(sizes.width*fxScale));sizes.fxHeight=Math.max(2,Math.round(sizes.height*fxScale));
      composer.setSize(sizes.fxWidth,sizes.fxHeight);layers.setNativeSize(sizes.width,sizes.height,sizes.samples);
      bloom.setSize(Math.max(2,Math.round(sizes.fxWidth*(software?.44:.60))),Math.max(2,Math.round(sizes.fxHeight*(software?.44:.60))));
    },
    render(time:number,dt:number,refresh:boolean,offset:T.Vector2){
      layers.imageShift.copy(offset);layers.refresh ||= refresh;grade.uniforms.clock.value=time;composer.render(dt);
      grade.uniforms.fx.value=composer.readBuffer.texture;renderer.setRenderTarget(null);quad.render(renderer);
    },
    dispose(){layers.dispose();bloom.dispose();quad.dispose();grade.dispose();composer.dispose();}
  };
}
