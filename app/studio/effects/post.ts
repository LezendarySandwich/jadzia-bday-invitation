import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CachedStudioPass } from './software';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function studioPost(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,software:boolean) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true});
  const composer=new EffectComposer(renderer,target);
  const cache=software?new CachedStudioPass(scene,camera,hdr?T.HalfFloatType:T.UnsignedByteType):null;
  const worldPass=cache??new RenderPass(scene,camera);
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.25,.47,hdr?1.42:.91);
  const grade=new ShaderPass({
    uniforms:{tDiffuse:{value:null},clock:{value:0},aspect:{value:1}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float clock,aspect;varying vec2 vUv;
    void main(){
      vec3 c=texture2D(tDiffuse,vUv).rgb;
      vec2 p=vUv-.5;float vignette=smoothstep(.19,.76,length(p*vec2(1.,.91)));
      gl_FragColor=vec4(c*(1.-vignette*.18),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // Preserve a burgundy optical black, with barely visible halation in the void.
      vec3 black=vec3(.032,.010,.016);
      float field=exp(-dot((p-vec2(.05,-.09))*vec2(1.3,.95),(p-vec2(.05,-.09))*vec2(1.3,.95))*6.);
      gl_FragColor.rgb+=black*(1.-smoothstep(.02,.25,max(gl_FragColor.r,gl_FragColor.g)))*(.75+.25*field);
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(clock*9.)*.47,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=grain*.006;
    }`
  });
  composer.addPass(worldPass);composer.addPass(bloom);composer.addPass(grade);
  return {
    resize(width:number,height:number,ratio:number) {
      composer.setPixelRatio(ratio);composer.setSize(width,height);
      // Intense highlights alone enter the bloom chain. A small buffer gives
      // broad optical diffusion without sharpening the glow into individual pixels.
      const scale=software?.39:.57;bloom.setSize(Math.max(2,width*ratio*scale),Math.max(2,height*ratio*scale));
      grade.uniforms.aspect.value=width/height;
    },
    render(time:number,dt:number,refresh=true,scale=1,offset?:T.Vector2){
      if(cache){cache.refresh ||= refresh;cache.scale=scale;if(offset)cache.reproject.copy(offset);}
      grade.uniforms.clock.value=time;composer.render(dt);
    },
    dispose(){worldPass.dispose();bloom.dispose();grade.dispose();composer.dispose();}
  };
}
