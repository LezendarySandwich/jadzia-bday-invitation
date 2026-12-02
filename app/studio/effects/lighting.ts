import * as T from 'three';

// Softboxes belong to the reflected studio, never to the guest-facing world.
export function lightStudio(renderer: T.WebGLRenderer, world: T.Scene) {
  const reflection = new T.Scene();
  reflection.background = new T.Color().setRGB(.040, .016, .024);
  const panel = new T.PlaneGeometry(1, 1);
  const emitters: T.Material[] = [];
  function softbox(x:number,y:number,z:number,w:number,h:number,r:number,g:number,b:number,roll=0) {
    const material = new T.MeshBasicMaterial({ color:new T.Color(r,g,b), side:T.DoubleSide, toneMapped:false });
    const plane = new T.Mesh(panel,material);
    plane.position.set(x,y,z); plane.scale.set(w,h,1);plane.lookAt(0,0,0);plane.rotateZ(roll);
    reflection.add(plane);emitters.push(material);
  }
  softbox(-4,3,2,2.7,6,4.2,2.55,1.48,-.52);
  softbox(4,1.3,-1,.92,7,6.3,3.25,1.75,.34);
  softbox(1,4,-4,5,.52,3.9,1.25,1.02,-.28);
  softbox(-4,.1,-3,.46,6,2.8,1.16,.97,.32);
  softbox(1.5,1.6,5,1.4,3,.84,.75,.81,-.8);
  softbox(-1,5,-1,4,2,1.46,1.18,.95);
  const generator=new T.PMREMGenerator(renderer), environment=generator.fromScene(reflection,.033,.1,32);
  generator.dispose();panel.dispose();emitters.forEach(m=>m.dispose());
  world.environment=environment.texture;world.environmentIntensity=.76;
  const hemi=new T.HemisphereLight(0xffdfc2,0x512c3e,.42);
  const key=new T.DirectionalLight(0xffe8cf,1.55);key.position.set(-3.2,5.6,5.2);
  const rim=new T.DirectionalLight(0xffa37a,1.12);rim.position.set(4.8,2,-4.5);
  const fill=new T.DirectionalLight(0xeac5db,.34);fill.position.set(4,2,4);
  world.add(hemi,key,rim,fill);
  return ()=>environment.dispose();
}
