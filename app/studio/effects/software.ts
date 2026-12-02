import * as T from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// SwiftShader has no hardware transmission framebuffer. Sample the actual
// prefiltered studio along reflected and refracted directions on that tier;
// alpha composites the glass over the real objects behind it.
export function softwareGlass(groups:T.Group[],environment:T.Texture) {
  const movingGlass=new Set<T.Mesh>();
  const originals=new Map<T.Mesh,T.Material|T.Material[]>(), replacements=new Map<T.Material,T.Material>();
  for(const group of groups)group.traverse(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
    const source=o.material as T.MeshPhysicalMaterial;
    if(!source.isMeshPhysicalMaterial||!source.transmission) {
      if(group===groups[0]&&source.isMeshStandardMaterial&&source.roughness>.75&&source.metalness<.1){
        originals.set(o,source);
        let matte=replacements.get(source);
        if(!matte){
          matte=new T.MeshLambertMaterial({color:source.color,map:source.map,emissive:source.color.clone().multiplyScalar(.14),side:source.side});
          replacements.set(source,matte);
        }
        o.material=matte;
      }
      return;
    }
    originals.set(o,source);
    let shader=replacements.get(source);
    if(!shader){
      const img=environment.image as {width:number,height:number};
      shader=new T.ShaderMaterial({transparent:true,depthWrite:false,side:source.side,
        defines:{ENVMAP_TYPE_CUBE_UV:1,CUBEUV_TEXEL_WIDTH:1/img.width,CUBEUV_TEXEL_HEIGHT:1/img.height,
          CUBEUV_MAX_MIP:Math.log2(img.height/4).toFixed(1)},
        uniforms:{studio:{value:environment},tint:{value:source.color},thickness:{value:source.thickness}},
        vertexShader:`
          #include <common>
          #include <cube_uv_reflection_fragment>
          uniform sampler2D studio;uniform vec3 tint;uniform float thickness;varying vec4 crystal;
          void main(){
            vec4 w=modelMatrix*vec4(position,1.);vec3 eye=normalize(w.xyz-cameraPosition);
            vec3 viewN=normalize(normalMatrix*normal);
            vec3 n=normalize(vec3(dot(viewMatrix[0].xyz,viewN),dot(viewMatrix[1].xyz,viewN),dot(viewMatrix[2].xyz,viewN)));
            vec3 refl=textureCubeUV(studio,reflect(eye,n),.05).rgb;
            vec3 transmitted=textureCubeUV(studio,refract(eye,n,1./1.5),.09).rgb;
            float fres=.055+.88*pow(1.-abs(dot(-eye,n)),3.);
            vec3 c=refl*(.35+fres*1.35)+transmitted*tint*.32+vec3(.024,.013,.018)*thickness;
            crystal=vec4(c,clamp(.24+fres*.62+max(max(c.r,c.g),c.b)*.36,.20,.96));
            gl_Position=projectionMatrix*viewMatrix*w;
          }`,
        fragmentShader:`varying vec4 crystal;void main(){gl_FragColor=crystal;}`});
      replacements.set(source,shader);
    }
    o.material=shader;if(group===groups[0]){o.layers.set(1);movingGlass.add(o);}
  });
  return {
    accurate(on:boolean) {
      for(const [mesh,m] of originals) {
        const original=m as T.MeshPhysicalMaterial;
        if(original.isMeshPhysicalMaterial&&original.transmission){
          mesh.material=on?original:replacements.get(original)!;
          if(movingGlass.has(mesh))mesh.layers.set(on?0:1);
        }
      }
    },
    dispose() {for(const [mesh,m] of originals)mesh.material=m;for(const m of replacements.values())m.dispose();}
  };
}

// A settled camera reuses the last real color/depth render. Flames, pointer
// displacement and ignition sparks continue through the optical bloom chain.
export class CachedStudioPass extends Pass {
  private cache:T.WebGLRenderTarget;
  private copy:T.ShaderMaterial;
  private quad:FullScreenQuad;
  refresh=true;
  scale=1;
  readonly reproject=new T.Vector2();
  private width=1;
  private height=1;
  constructor(private scene:T.Scene,private camera:T.PerspectiveCamera,type:T.TextureDataType){
    super();this.needsSwap=false;
    this.cache=new T.WebGLRenderTarget(1,1,{type,depthBuffer:true});
    this.cache.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
    this.copy=new T.ShaderMaterial({depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
      uniforms:{reproject:{value:new T.Vector2()},image:{value:this.cache.texture},depthTex:{value:this.cache.depthTexture}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform vec2 reproject;uniform sampler2D image,depthTex;
      void main(){vec2 uv=vUv-reproject;gl_FragDepth=texture2D(depthTex,uv).r;gl_FragColor=texture2D(image,uv);}`});
    this.quad=new FullScreenQuad(this.copy);
  }
  setSize(width:number,height:number){this.width=width;this.height=height;this.refresh=true;}
  render(renderer:T.WebGLRenderer,_write:T.WebGLRenderTarget,read:T.WebGLRenderTarget){
    const w=Math.max(1,Math.round(this.width*this.scale)),h=Math.max(1,Math.round(this.height*this.scale));
    if(this.cache.width!==w||this.cache.height!==h){this.cache.setSize(w,h);this.refresh=true;}
    const mask=this.camera.layers.mask;
    if(this.refresh){
      this.camera.layers.set(0);
      renderer.setRenderTarget(this.cache);renderer.render(this.scene,this.camera);this.refresh=false;
    }
    this.copy.uniforms.reproject.value.copy(this.reproject);
    renderer.setRenderTarget(read);renderer.clear();this.quad.render(renderer);
    const background=this.scene.background;this.scene.background=null;this.camera.layers.set(1);
    const previous=renderer.autoClear;renderer.autoClear=false;renderer.render(this.scene,this.camera);renderer.autoClear=previous;
    this.camera.layers.mask=mask;this.scene.background=background;
  }
  dispose(){this.cache.dispose();this.copy.dispose();this.quad.dispose();}
}
