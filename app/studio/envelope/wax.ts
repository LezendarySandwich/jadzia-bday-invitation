import { waxRelease } from "./timing";
import * as T from "three";

const radius = .445, sectors = 11;
const tau = Math.PI * 2;
const gauss = (x: number, at: number, spread: number) => Math.exp(-Math.pow((x - at) / spread, 2));

function surface(r: number, angle: number, underside = false) {
  const a = angle + .048 * Math.sin(3 * angle + .7) + .055 * Math.sin(4 * angle + r * 4);
  const edge = 1 + .035 * Math.cos(3 * a + .2) + .033 * Math.cos(5 * a - .8) + .014 * Math.sin(8 * a) + .007 * Math.cos(13 * a + .4);
  const rr = r * radius * edge;
  const z = .080 + .010 * (1-r*r) + .011 * gauss(r,.635,.024) - .019 * gauss(r,.738,.056)
    + (.070 + .015*Math.sin(3*a-.7) + .007*Math.cos(5*a)) * gauss(r,.858+.024*Math.cos(2*a),.091)
    - .054*Math.pow(r,12) + .0038*r*Math.sin(3*a+r);
  return new T.Vector3(rr * Math.cos(a), rr * Math.sin(a) * .96, underside ? .002 : z);
}

function sealGeometry(sector: number, band: number) {
  const broken = sector >= 0;
  const nr = broken ? 10 : 32, na = broken ? 8 : 110;
  const points: number[] = [], indices: number[] = [], colors: number[] = [];
  for (let face = 0; face < 2; face++) {
    for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) {
      const a = broken ? tau * (sector + i / na) / sectors : tau * i / na;
      const split = .48 + .055 * Math.sin(4 * a + .4) + .035 * Math.sin(7 * a);
      const r = broken ? (band === 0 ? split * j / nr : split + (1 - split) * j / nr) : j / nr;
      const v = surface(r, a, face === 1);
      points.push(v.x, v.y, v.z);
      const dye=.88 + .11*gauss(r,.84,.19) + .04*Math.cos(3*a+.5)*r - .17*gauss(r,.725,.043);
      colors.push(dye, dye*.97, dye*.97);
      if (i === na || j === nr) continue;
      const p = face * (nr + 1) * (na + 1) + j * (na + 1) + i;
      if (face === 0) indices.push(p, p + na + 1, p + 1, p + 1, p + na + 1, p + na + 2);
      else indices.push(p, p + 1, p + na + 1, p + 1, p + na + 2, p + na + 1);
    }
  }
  const layer = (nr + 1) * (na + 1);
  function edge(a: number, b: number) {indices.push(a, a + layer, b, b, a + layer, b + layer);}
  for (let i = 0; i < na; i++) {edge(nr * (na + 1) + i, nr * (na + 1) + i + 1);if (broken && band === 1) edge(i + 1, i);}
  if (broken) for (let j = 0; j < nr; j++) {
    edge(j * (na + 1), (j + 1) * (na + 1));
    edge((j + 1) * (na + 1) + na, j * (na + 1) + na);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3)); g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.setIndex(indices); g.computeVertexNormals();
  return g;
}

// A broad-nib J cut into the brass die, with a crescent terminal and swash.
function impressedJ() {
  const shape = new T.Shape();
  const x = (n: number) => (n - 55) * .00855, y = (n: number) => (53 - n) * .00855;
  let px = 37, py = 39;
  shape.moveTo(x(px),y(py));
  function curve(cx: number, cy: number, dx: number, dy: number, ex: number, ey: number) {
    shape.bezierCurveTo(x(px+cx),y(py+cy),x(px+dx),y(py+dy),x(px+ex),y(py+ey));
    px+=ex;py+=ey;
  }
  curve(4,-9,15,-12,29,-11);curve(6,.5,10,-.1,13,-3);curve(-1,5,-8,8,-16,8);
  curve(1,10,0,26,-3,35);curve(-3.3,10.3,-15,16,-23,10);curve(-5,-4,-4,-11,1,-14);
  curve(3,-2,7,-.6,7,2.7);curve(0,2.5,-2.7,4,-5.2,2.8);curve(-3.7,3.1,-1.6,7.7,3.4,8.1);
  curve(7.5,.7,11,-8.3,12.3,-18.2);curve(1.2,-9.6,1.6,-19.2,.8,-26.4);curve(-7.5,-.7,-15,.9,-19.3,6);
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:.028,curveSegments:9,bevelEnabled:true,bevelSize:.0064,bevelThickness:.008,bevelSegments:4});
}

export function waxSeal() {
  const group = new T.Group(), intact = new T.Group(), shards = new T.Group();
  group.name = "Oxblood J seal";shards.name = "Twenty-two solid cut wax fragments";
  group.add(intact, shards);
  shards.visible = false;
  const wax = new T.MeshPhysicalMaterial({
    color: 0x822936, vertexColors:true, metalness: .03, roughness: .30, clearcoat: .76, clearcoatRoughness: .155,
    sheen: .16, sheenColor: new T.Color(0xbc6965), sheenRoughness: .55,
  });
  const ink = new T.MeshPhysicalMaterial({color: 0x9b525b, roughness: .25, metalness: .11, clearcoat: .76, clearcoatRoughness: .16});
  const full = new T.Mesh(sealGeometry(-1, -1), wax);full.name = "Thumb-poured lacquer rim";
  intact.add(full);
  const initial = new T.Mesh(impressedJ(), ink);
  initial.position.set(0, .006, .092);
  const dieShadow = new T.Mesh(initial.geometry,new T.MeshStandardMaterial({color:0x501728,roughness:.53}));
  dieShadow.position.set(.008,-.004,.088);
  dieShadow.scale.set(1.014,1.014,1);
  intact.add(dieShadow);
  initial.name = "Raised calligraphic J impression";intact.add(initial);
  const parts: { mesh: T.Mesh; center: T.Vector3; velocity: T.Vector3; spin: T.Vector3 }[] = [];
  const letteringByShard: number[][] = [];
  for (let band = 0; band < 2; band++) for (let s = 0; s < sectors; s++) {
    const index = band * sectors + s;
    const a = tau * (s + .5) / sectors;
    const center = surface(band === 0 ? .31 : .77, a);center.z = .053;
    const geometry = sealGeometry(s, band); geometry.translate(-center.x, -center.y, -center.z);
    const mesh = new T.Mesh(geometry, wax);mesh.position.copy(center);mesh.name = "Wax shard " + (index + 1);
    const speed = 1.34 + .61 * (1 + Math.sin(index * 7.1)) + .28 * band;
    const velocity = new T.Vector3(Math.cos(a) * speed, .61 + Math.sin(a) * speed, .72 + .80 * (.5 + .5 * Math.sin(index * 4.7)));
    const spin = new T.Vector3(3.1 * Math.sin(a + index), 4.4 * Math.cos(2 * a + .4), 2.8 * Math.sin(3 * a));
    parts.push({mesh,center,velocity,spin});shards.add(mesh);letteringByShard.push([]);
  }

  // Assign the actual raised monogram triangles to the fragments underneath them.
  const pos = initial.geometry.getAttribute("position");
  for (let i = 0; i < pos.count; i += 3) {
    const mx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const my = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3 + initial.position.y;
    let nearest = 0, distance = Infinity;
    parts.forEach(({ center }, index) => {
      const d = (mx - center.x) ** 2 + (my - center.y) ** 2;
      if (d < distance) {nearest = index;distance = d;}
    });
    const out = letteringByShard[nearest], c = parts[nearest].center;
    for (let j = i; j < i + 3; j++) out.push(pos.getX(j) - c.x, pos.getY(j) + initial.position.y - c.y, pos.getZ(j) + initial.position.z - c.z);
  }
  letteringByShard.forEach((values, i) => {
    if (!values.length) return;
    const g = new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(values,3));g.computeVertexNormals();
    parts[i].mesh.add(new T.Mesh(g,ink));
  });
  function update(progress: number) {
    // Compress the intact stamp slightly before the lacquer gives way.
    const press = T.MathUtils.smoothstep(progress, 0, waxRelease);
    intact.scale.set(1 + .035 * press, 1 + .035 * press, 1 - .15 * press);
    const broken = progress >= waxRelease;intact.visible = !broken;shards.visible = broken;
    if (!broken) return;
    const t = (progress - waxRelease) / (1 - waxRelease) * 1.28;
    for (const {mesh,center,velocity,spin} of parts) {
      mesh.position.copy(center).addScaledVector(velocity, t);
      mesh.position.y -= 4.8 * t * t;
      mesh.rotation.set(spin.x * t, spin.y * t, spin.z * t);
    }
  }
  return {group,targets:[full,initial],update};
}
