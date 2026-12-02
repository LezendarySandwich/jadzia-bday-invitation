import * as T from "three";

type Frame = {
  width: number;
  height: number;
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">;
  stage: string;
  tiltX?: number;
  tiltY?: number;
  time?: number;
  reduced?: boolean;
};
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
const shellQuads = [
  [0, 3, 2, 1],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];

function quadMesh(quads: number) {
  const geometry = new T.BufferGeometry();
  const position = new T.Float32BufferAttribute(
    new Float32Array(quads * 12),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const uv: number[] = [],
    index: number[] = [];
  for (let q = 0; q < quads; q++) {
    const i = q * 4;
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    uv.push(0, 1, 0, 0, 1, 0, 1, 1);
  }
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return { geometry, position };
}

function cottonFiber() {
  const size = 160,
    data = new Uint8Array(size * size * 4);
  let seed = 48191;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < size * size; i++) {
    const n = Math.round(248 + 7 * (random() + random() - 1));
    data[i * 4] = n;
    data[i * 4 + 1] = n;
    data[i * 4 + 2] = n;
    data[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(data, size, size, T.RGBAFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(3.2, 3.8);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function paper(color: number, fiber: T.Texture) {
  const mat = new T.MeshStandardMaterial({
    color,
    map: fiber,
    bumpMap: fiber,
    bumpScale: 0.15,
    roughness: 0.94,
    metalness: 0,
    envMapIntensity: 0.26,
    toneMapped: false,
  });
  // Ink and foil on the HTML face need consistent paper reflectance across studio exposures.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight = mix(diffuseColor.rgb, outgoingLight, 0.22);\n#include <opaque_fragment>",
    );
  };
  return mat;
}

/** Thin double-sided stock for the post-compositor, camera-facing overlay. Units are CSS pixels. */
export function buildLetterStock() {
  const group = new T.Group();
  group.name = "Cotton invitation stock and hot-stamped foil";
  group.visible = false;
  const fiber = cottonFiber(),
    ivory = paper(0xf7eddb, fiber),
    wine = paper(0x401c29, fiber);
  const edge = new T.MeshStandardMaterial({
    color: 0xb19575,
    roughness: 0.64,
    metalness: 0.16,
    envMapIntensity: 0.58,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xd0ac70,
    metalness: 0.76,
    roughness: 0.31,
    envMapIntensity: 1.05,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const shell = quadMesh(6),
    rings = quadMesh(16);
  shell.geometry.addGroup(0, 6, 0);
  shell.geometry.addGroup(6, 6, 1);
  shell.geometry.addGroup(12, 24, 2);
  const stock = new T.Mesh(shell.geometry, [ivory, wine, edge]),
    foil = new T.Mesh(rings.geometry, gold);
  stock.name = "Cotton front, wine reverse and cut edge";
  foil.name = "Double foil rule on each face";
  stock.frustumCulled = foil.frustumCulled = false;
  stock.renderOrder = 1;
  foil.renderOrder = 2;
  group.add(stock, foil);
  const points = Array.from({ length: 8 }, () => new T.Vector3());
  const depth = new Float64Array(8),
    old = new Float64Array(24).fill(Infinity);
  let book: HTMLElement | null = null,
    rotor: HTMLElement | null = null,
    tilt: HTMLElement | null = null,
    guides: HTMLElement[] = [];
  let calibrated = false,
    lastWidth = 0,
    lastHeight = 0;

  function deactivate() {
    book?.removeAttribute("data-stock-active");
    group.visible = false;
    calibrated = false;
  }
  function register() {
    if (book?.isConnected && guides.length === 8) return true;
    deactivate();
    book = document.querySelector<HTMLElement>("[data-letter-stock]");
    rotor = book?.querySelector<HTMLElement>("[data-stock-rotor]") ?? null;
    tilt = book?.querySelector<HTMLElement>("[data-stock-tilt]") ?? null;
    guides = book
      ? Array.from(book.querySelectorAll<HTMLElement>("[data-stock-corner]"))
      : [];
    old.fill(Infinity);
    return !!rotor && !!tilt && guides.length === 8;
  }
  function writeRingVertex(index: number, face: number, u: number, v: number) {
    let x = 0,
      y = 0,
      z = 0,
      sum = 0;
    for (let i = 0; i < 4; i++) {
      const j = face * 4 + i;
      const w = (corners[i][0] ? u : 1 - u) * (corners[i][1] ? v : 1 - v);
      // Weight the interpolation in homogeneous space so the inlay follows CSS perspective.
      const projected = w * (1 - depth[j] / 1400);
      sum += projected;
      x += projected * points[j].x;
      y += projected * points[j].y;
      z += w * depth[j];
    }
    rings.position.setXYZ(index, x / sum, y / sum, z);
  }
  function update({ width, height, rect, stage }: Frame) {
    const wasVisible = group.visible;
    if (stage !== "opening" && stage !== "letter" && stage !== "sign") {
      if (wasVisible) deactivate();
      return wasVisible;
    }
    if (
      !register() ||
      !book ||
      !rotor ||
      !tilt ||
      !width ||
      !height ||
      !rect.width ||
      !rect.height
    )
      return false;
    if (rotor.hasAttribute("data-turning"))
      book.dispatchEvent(new Event("stock-sample"));
    const w = rotor.offsetWidth,
      h = rotor.offsetHeight;
    if (w < 10 || h < 10) {
      deactivate();
      return wasVisible;
    }
    const tiltTransform = getComputedStyle(tilt).transform;
    const matrix = new DOMMatrixReadOnly(
      tiltTransform === "none" ? undefined : tiltTransform,
    ).multiply(new DOMMatrixReadOnly(getComputedStyle(rotor).transform));
    let changed = !calibrated || w !== lastWidth || h !== lastHeight;
    for (let i = 0; i < 8; i++) {
      const r = guides[i].getBoundingClientRect(),
        uv = corners[i % 4];
      const x = ((r.left - rect.left) * width) / rect.width - width / 2;
      const y = height / 2 - ((r.top - rect.top) * height) / rect.height;
      const z =
        (uv[0] - 0.5) * w * matrix.m13 +
        (uv[1] - 0.5) * h * matrix.m23 +
        (i < 4 ? 1.35 : -1.35) * matrix.m33;
      if (!Number.isFinite(x + y + z)) {
        deactivate();
        return wasVisible;
      }
      if (
        Math.abs(old[i * 3] - x) > 0.008 ||
        Math.abs(old[i * 3 + 1] - y) > 0.008 ||
        Math.abs(old[i * 3 + 2] - z) > 0.008
      )
        changed = true;
      old[i * 3] = x;
      old[i * 3 + 1] = y;
      old[i * 3 + 2] = z;
      points[i].set(x, y, z);
      depth[i] = z;
    }
    if (!changed) return false;
    lastWidth = w;
    lastHeight = h;
    for (let q = 0; q < shellQuads.length; q++)
      shellQuads[q].forEach((corner, j) => {
        const p = points[corner];
        shell.position.setXYZ(q * 4 + j, p.x, p.y, p.z);
      });
    const mainInset = window.matchMedia("(max-width:450px)").matches ? 5 : 8;
    for (let face = 0; face < 2; face++)
      for (let line = 0; line < 2; line++) {
        const outer = mainInset - (line ? 0 : 2.7);
        const inner = outer + (line ? 1.05 : 0.66);
        for (let side = 0; side < 4; side++) {
          const a = corners[side],
            b = corners[(side + 1) % 4];
          const quad = [
            [a, outer],
            [b, outer],
            [b, inner],
            [a, inner],
          ] as const;
          const index = (face * 8 + line * 4 + side) * 4;
          for (let j = 0; j < 4; j++) {
            const [at, inset] = quad[face === 0 ? 3 - j : j];
            writeRingVertex(
              index + j,
              face,
              at[0] ? 1 - inset / w : inset / w,
              at[1] ? 1 - inset / h : inset / h,
            );
          }
        }
      }
    for (const mesh of [shell, rings]) {
      mesh.position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    }
    group.visible = true;
    calibrated = true;
    return true;
  }
  function didRender() {
    if (
      calibrated &&
      book &&
      group.visible &&
      !book.hasAttribute("data-stock-active")
    )
      book.setAttribute("data-stock-active", "true");
  }
  return {
    group,
    update,
    didRender,
    deactivate,
    dispose() {
      deactivate();
      shell.geometry.dispose();
      rings.geometry.dispose();
      [ivory, wine, edge, gold].forEach((m) => m.dispose());
      fiber.dispose();
      group.clear();
    },
  };
}
