import * as THREE from "three";

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvas(width: number, height: number) {
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  return image;
}

function texture(image: HTMLCanvasElement, color = true) {
  const map = new THREE.CanvasTexture(image);
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Each leaf of veneer runs with its own grain across the bookmatched walnut.
export function walnut() {
  const source = canvas(512, 512);
  const brush = source.getContext("2d")!;
  brush.fillStyle = "#47312c";
  brush.fillRect(0, 0, 512, 512);
  const random = seeded(264);
  for (let y = -10; y < 520; y += .5) {
    const amp = 3.1 + 3.7 * Math.sin(y * .034) + .7 * Math.cos(y * .39);
    const phase = y * .006 + Math.sin(y * .028) * .9;
    brush.beginPath();
    for (let x = -8; x <= 520; x += 12) {
      const grainY = y + amp * Math.sin(x * .008 + phase) + 1.9 * Math.sin(x * .018 + phase);
      if (x === -8) brush.moveTo(x, grainY); else brush.lineTo(x, grainY);
    }
    const glint = random() > .54;
    brush.strokeStyle = glint ? "#986c5a" : "#251a1b";
    brush.globalAlpha = random() * .14 + .025 + .025 * Math.sin(y * .11);
    brush.lineWidth = .35 + random() * 1.4;
    brush.stroke();
  }
  brush.globalAlpha = 1;
  const top = canvas(1024, 1024), c = top.getContext("2d")!;
  c.fillStyle = "#513027";c.fillRect(0, 0, 1024, 1024);
  const tau = Math.PI * 2;
  for (let leaf = 0; leaf < 10; leaf++) {
    c.save();
    c.translate(512, 512);c.rotate(leaf * tau / 10 - Math.PI / 2);
    c.beginPath();c.moveTo(-1, 0);c.arc(0, 0, 730, -Math.PI / 10 - .001, Math.PI / 10 + .001);c.closePath();c.clip();
    if (leaf % 2) c.scale(1, -1);
    c.drawImage(source, 0, (leaf % 3) * 24, 510, 400, -7, -222, 750, 444);
    c.restore();
  }
  for (let seat = 0; seat < 10; seat++) {
    c.save();
    c.translate(512, 512);c.rotate(-seat * tau / 10);
    c.translate(0, 512 * 2.82 / 3.084);
    c.fillStyle = "#d3b784";c.textAlign = "center";c.textBaseline = "middle";
    c.font = '28px Georgia, serif';
    c.fillText(String(seat + 1).padStart(2, "0"), 0, 0);
    c.restore();
  }
  return { top: texture(top), side: texture(source) };
}

export function brushedMetal() {
  const image = canvas(128, 256), c = image.getContext("2d")!, rng = seeded(9274);
  c.fillStyle = "#c2c2c2";c.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y++) {
    const tone = Math.round(160 + rng() * 72);
    c.fillStyle = `rgb(${tone},${tone},${tone})`;c.fillRect(0, y, 128, 1);
  }
  const t = texture(image, false);t.wrapS = t.wrapT = THREE.RepeatWrapping;t.repeat.set(1, 3);
  return t;
}

export function turned(profile: number[][], segments = 48) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

function planoUV(geometry: THREE.BufferGeometry, radius: number) {
  const uv = geometry.getAttribute("uv"), p = geometry.getAttribute("position");
  for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (2 * radius), .5 - p.getZ(i) / (2 * radius));
  return geometry;
}

export function buildSurface() {
  const group = new THREE.Group();
  const maps = walnut();
  const top = new THREE.MeshStandardMaterial({ map: maps.top, color: "#99867c", roughness: .43, metalness: .05 });
  const edge = new THREE.MeshStandardMaterial({ map: maps.side, color: "#968277", roughness: .37, metalness: .06 });
  const gold = new THREE.MeshStandardMaterial({ color: "#ba9154", roughness: .31, metalness: .87 });
  const darkGold = new THREE.MeshStandardMaterial({ color: "#896641", roughness: .39, metalness: .83 });
  const topMesh = new THREE.Mesh(planoUV(turned([[3.084, -.017],[3.083, -.007],[3.068, 0],[.001, 0]], 112), 3.084), top);
  group.add(topMesh);
  const lip = new THREE.Mesh(turned([[.001,-.265],[2.85,-.265],[2.90,-.249],[3.024,-.151],[3.064,-.124],[3.083,-.088],[3.095,-.044],[3.084,-.017]],112), edge);
  group.add(lip);
  const reveal = new THREE.Mesh(turned([[3.065,-.126],[3.079,-.117],[3.08,-.108],[3.077,-.102]],112), darkGold);
  group.add(reveal);
  const ringGeometry = (radius: number, tube: number) => new THREE.TorusGeometry(radius,tube,5,128).rotateX(Math.PI / 2);
  const edgeRing = new THREE.Mesh(ringGeometry(3.088,.007), gold);edgeRing.position.y=-.034;group.add(edgeRing);
  const outerInlay = new THREE.Mesh(ringGeometry(2.980,.0045), darkGold);outerInlay.position.y=.001;group.add(outerInlay);

  // Polished smoky glass set flush into the centre leaves the radial walnut visible.
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#9e8990", roughness: .09, metalness: 0, transmission: .85, ior: 1.5,
    thickness: .19, attenuationColor: "#594453", attenuationDistance: .65,
    clearcoat: .68, clearcoatRoughness: .07, envMapIntensity: .98,
  });
  // A smoky mirror's silvered backing remains visible to the crystal's
  // transmission prepass even when the upper glass is also refractive.
  const backing = new THREE.Mesh(
    new THREE.CircleGeometry(1.57, 96).rotateX(-Math.PI/2),
    new THREE.MeshStandardMaterial({color:"#82747a",metalness:.42,roughness:.32}),
  );
  backing.position.y=.004;group.add(backing);
  const inset = new THREE.Mesh(turned([[1.57,.002],[1.574,.012],[1.565,.016],[.001,.016]],100),glass);
  group.add(inset);
  const bead = new THREE.Mesh(ringGeometry(1.576,.006),darkGold);bead.position.y=.009;group.add(bead);
  group.name="Circular bookmatched walnut with a smoked-glass inlay";
  return group;
}
