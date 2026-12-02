import * as THREE from "three";

// A closed tube with a changing, twisted elliptical section. Its broad polished
// shoulders catch the studio panels; the thin edges carry the transmitted light.
class GlassLoop extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2;
    return target.set(
      .92 * Math.sin(a) + .105 * Math.sin(2*a+.37),
      .78 + .53*Math.sin(2*a-.29) - .125*Math.cos(a),
      .64 * Math.cos(a) + .14*Math.cos(2*a+.3),
    );
  }
}
export function buildCrystal() {
  const path = new GlassLoop(), steps = 136, sides = 22;
  const frames = path.computeFrenetFrames(steps, true), p = [], indices = [], uv = [];
  const center = new THREE.Vector3(), vertex = new THREE.Vector3();
  for (let i=0;i<=steps;i++) {
    const t=i/steps, a=t*Math.PI*2;
    path.getPointAt(t,center);
    const twist = a + .86*Math.sin(a+.3);
    const width = .172 + .038*Math.sin(2*a+.85);
    const depth = .112 + .019*Math.cos(3*a+.25);
    for (let j=0;j<=sides;j++) {
      const b=j/sides*Math.PI*2;
      const ripple=1+.023*Math.sin(5*b+5*a)+.006*Math.sin(9*b-7*a);
      const x=width*Math.cos(b)*ripple, y=depth*Math.sin(b)*ripple;
      vertex.copy(center)
        .addScaledVector(frames.normals[i],x*Math.cos(twist)-y*Math.sin(twist))
        .addScaledVector(frames.binormals[i],x*Math.sin(twist)+y*Math.cos(twist));
      p.push(vertex.x,vertex.y,vertex.z);uv.push(t,j/sides);
      if(i<steps&&j<sides){
        const here=i*(sides+1)+j,next=here+sides+1;
        indices.push(here,here+1,next,here+1,next+1,next);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();
  geometry.translate(0,.017-geometry.boundingBox!.min.y,0);
  const glass=new THREE.MeshPhysicalMaterial({
    color:"#fffaf3",transmission:1,thickness:.24,ior:1.5,roughness:.05,metalness:0,
    attenuationColor:"#edd1bb",attenuationDistance:6,dispersion:.03,clearcoat:.2,clearcoatRoughness:.045,
    specularIntensity:1,envMapIntensity:1.35,
  });
  const crystal=new THREE.Mesh(geometry,glass);
  crystal.rotation.y=-.22;
  crystal.name="Continuous handblown crystal centerpiece";
  return crystal;
}
