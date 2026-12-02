import * as T from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Geometry and surface maps always render at display resolution. The effects
 * chain works on a smaller image with a resolved depth buffer for occlusion. */
export class StudioLayers extends Pass {
  readonly beauty:T.WebGLRenderTarget;
  readonly reference:T.WebGLRenderTarget;
  private copy:T.ShaderMaterial;
  private quad:FullScreenQuad;
  refresh=true;
  readonly imageShift=new T.Vector2();

  constructor(private scene:T.Scene,private camera:T.PerspectiveCamera,type:T.TextureDataType){
    super();this.needsSwap=false;
    this.beauty=new T.WebGLRenderTarget(1,1,{type,depthBuffer:true});
    this.beauty.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
    this.reference=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
    this.copy=new T.ShaderMaterial({toneMapped:false,depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
      uniforms:{offset:{value:this.imageShift},image:{value:this.beauty.texture},depthTex:{value:this.beauty.depthTexture}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform sampler2D image,depthTex;uniform vec2 offset;
      void main(){vec2 uv=vUv-offset;gl_FragDepth=texture2D(depthTex,uv).r;gl_FragColor=texture2D(image,uv);}`});
    this.quad=new FullScreenQuad(this.copy);
  }
  setNativeSize(width:number,height:number,samples:number){
    if(this.beauty.samples!==samples){this.beauty.dispose();this.beauty.samples=samples;}
    this.beauty.setSize(width,height);this.refresh=true;
  }
  setSize(width:number,height:number){this.reference.setSize(width,height);this.refresh=true;}
  render(renderer:T.WebGLRenderer,_write:T.WebGLRenderTarget,read:T.WebGLRenderTarget){
    const mask=this.camera.layers.mask;
    if(this.refresh){
      this.camera.layers.set(0);renderer.setRenderTarget(this.beauty);renderer.render(this.scene,this.camera);
      this.refresh=false;
    }
    renderer.setRenderTarget(this.reference);renderer.clear();this.quad.render(renderer);
    renderer.setRenderTarget(read);renderer.clear();this.quad.render(renderer);
    const background=this.scene.background;this.scene.background=null;this.camera.layers.set(1);
    const previous=renderer.autoClear;renderer.autoClear=false;renderer.render(this.scene,this.camera);renderer.autoClear=previous;
    this.camera.layers.mask=mask;this.scene.background=background;
  }
  dispose(){this.beauty.dispose();this.reference.dispose();this.copy.dispose();this.quad.dispose();}
}
