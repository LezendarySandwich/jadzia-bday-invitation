import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { buildLetterStock } from '../letterStock';

export function makeLetterOverlay(renderer:T.WebGLRenderer,world:T.Scene) {
  const stock=buildLetterStock(),scene=new T.Scene();
  scene.environment=world.environment;scene.environmentIntensity=.66;
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1800);camera.position.z=800;
  for(const item of world.children)if(item instanceof T.DirectionalLight||item instanceof T.HemisphereLight){const light=item.clone();light.castShadow=false;scene.add(light);}
  scene.add(stock.group);
  const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,samples:Math.min(4,renderer.capabilities.maxSamples)});
  const over=new T.ShaderMaterial({toneMapped:false,depthWrite:false,depthTest:false,transparent:true,
    uniforms:{paper:{value:target.texture}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform sampler2D paper;void main(){gl_FragColor=texture2D(paper,vUv);if(gl_FragColor.a<.003)discard;gl_FragColor.rgb/=gl_FragColor.a;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const quad=new FullScreenQuad(over),clear=new T.Color();let dirty=true;
  return {
    update(frame:Parameters<typeof stock.update>[0]){const changed=stock.update(frame);dirty ||= changed;return changed;},
    resize(width:number,height:number,ratio:number){
      camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
      target.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)));dirty=true;
    },
    draw(){
      if(!stock.group.visible)return;
      if(dirty){
        const alpha=renderer.getClearAlpha();renderer.getClearColor(clear);
        renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
        renderer.setClearColor(clear,alpha);renderer.setRenderTarget(null);dirty=false;
      }
      renderer.autoClear=false;quad.render(renderer);renderer.autoClear=true;stock.didRender();
    },
    deactivate(){stock.deactivate();dirty=true;},
    dispose(){stock.dispose();target.dispose();quad.dispose();over.dispose();}
  };
}
