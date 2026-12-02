import * as T from "three";

const tau = Math.PI * 2;
const signedPower = (v: number, power: number) => Math.sign(v) * Math.pow(Math.abs(v), power);

/** Slumped crystal with rolled lips, a shallow channel and polished cut ends. */
export function glassRibbon() {
  const around = 152, section = 34;
  const vertices: number[] = [], indices: number[] = [];
  const center = new T.Vector3(), radial = new T.Vector3(), depth = new T.Vector3(0, 0, 1);
  const across = new T.Vector3(), thickness = new T.Vector3(), point = new T.Vector3();
  for (let i = 0; i <= around; i++) {
    const t = i / around;
    // Leave a break at the lower right; the two ends have different lengths and profiles.
    const a = -.32 + t * tau * .863;
    const radius = 1.025 + .106 * Math.sin(2 * a - .42) + .075 * Math.cos(3 * a - .91);
    center.set(radius * Math.cos(a) + .048 * Math.sin(2 * a - .7),
      radius * Math.sin(a) + .062 * Math.sin(2 * a), .26 * Math.sin(a - .50) + .14 * Math.sin(2 * a));
    radial.set(Math.cos(a), Math.sin(a), 0);
    const twist = -.43 + 1.06 * Math.sin(a - .7) + .35 * Math.sin(2 * a + .65);
    across.copy(radial).multiplyScalar(Math.cos(twist)).addScaledVector(depth, Math.sin(twist));
    thickness.copy(radial).multiplyScalar(-Math.sin(twist)).addScaledVector(depth, Math.cos(twist));
    const narrowNeck = .78 + .22 * Math.sin(a + 1.25) ** 2;
    const flaredShoulder = .19 + .078 * (.5 + .5 * Math.cos(2 * a - .7)) + .046 * Math.sin(a + .14);
    const breadth = narrowNeck * flaredShoulder;
    const gauge = .070 + .026 * Math.pow(Math.cos(a + .31), 2);
    for (let j = 0; j < section; j++) {
      const b = tau * j / section;
      const u = signedPower(Math.cos(b), .73), v = signedPower(Math.sin(b), .65);
      const lip = Math.exp(-Math.pow((Math.abs(u) - .79) / .18, 2));
      // Raised glass along both polished edges reflects the studio panels as two distinct strokes.
      const z = gauge * v * (.77 + .82 * lip) + .034 * (u * u - .32);
      point.copy(center).addScaledVector(across, breadth * u).addScaledVector(thickness, z);
      vertices.push(point.x, point.y, point.z);
      if (i === around) continue;
      const right = (j + 1) % section;
      indices.push(i * section + j, (i + 1) * section + j, i * section + right,
        i * section + right, (i + 1) * section + j, (i + 1) * section + right);
    }
  }
  // Reversing the winding at the far end closes both ends of the optical solid.
  for (const end of [0, around]) {
    const base = end * section;
    for (let j = 1; j < section - 1; j++) {
      if (end === 0) indices.push(base, base+j, base+j+1);
      else indices.push(base, base+j+1, base+j);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  geometry.translate(0,0,-.24);
  const material = new T.MeshPhysicalMaterial({
    color: 0xfff5ee, metalness: 0, roughness: .05, transmission: .975, thickness: .63,
    ior: 1.5, clearcoat: .95, clearcoatRoughness: .022, dispersion: .12,
    attenuationColor: new T.Color(0xe9d1c8), attenuationDistance: 2.22,
    specularIntensity: 1.55, envMapIntensity: 2.0,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "Thick slumped crystal cuff with rolled lips";
  const group = new T.Group();
  group.name = "Refractive glass orbit";
  group.scale.set(2.48, 1.65, 1.53);group.position.set(.03,.025,-.73);
  group.rotation.z = .16;group.add(mesh);
  return { group, mesh };
}
