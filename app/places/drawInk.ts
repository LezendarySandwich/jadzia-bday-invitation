export type Ink = number[][][];

// The editor and the folded 3D tent use the same normalized writing coordinates.
export const writingAspect = 50 / 11;

export function writingFrame(width: number, height: number) {
  const w = Math.min(width * 0.91, height * 0.68 * writingAspect);
  const h = w / writingAspect;
  return { left: (width - w) / 2, top: (height - h) / 2, width: w, height: h };
}

function gold(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  shine: number,
) {
  const focus = 0.32 + 0.36 * Math.min(1, Math.max(0, shine));
  const gradient = context.createLinearGradient(0, height, width, 0);
  gradient.addColorStop(0, "#ba8954");
  gradient.addColorStop(focus - 0.21, "#d8ae72");
  gradient.addColorStop(focus - 0.065, "#e8c792");
  gradient.addColorStop(focus, "#fff0c6");
  gradient.addColorStop(focus + 0.075, "#e9ca92");
  gradient.addColorStop(focus + 0.24, "#ca9b62");
  gradient.addColorStop(1, "#efcf95");
  return gradient;
}

export function drawInk(
  context: CanvasRenderingContext2D,
  paths: Ink,
  width: number,
  height: number,
  shine = 0.5,
) {
  context.strokeStyle = context.fillStyle = gold(context, width, height, shine);
  context.lineCap = "round";
  context.lineJoin = "round";
  const nib = width / 137;
  for (const stroke of paths) {
    if (!stroke.length) continue;
    let [x, y, pressure = 0.5] = stroke[0];
    context.beginPath();
    context.ellipse(
      x * width,
      y * height,
      nib * (0.25 + pressure * 0.52),
      nib * (0.16 + pressure * 0.45),
      -0.65,
      0,
      2 * Math.PI,
    );
    context.fill();
    for (let i = 1; i < stroke.length; i++) {
      const [nx, ny, np = 0.5] = stroke[i];
      const angle = Math.atan2((ny - y) * height, (nx - x) * width);
      context.lineWidth =
        nib *
        (0.38 + (0.95 * (pressure + np)) / 2) *
        (0.6 + 0.65 * Math.abs(Math.sin(angle + 0.45)));
      context.beginPath();
      context.moveTo(x * width, y * height);
      context.lineTo(nx * width, ny * height);
      context.stroke();
      x = nx;
      y = ny;
      pressure = np;
    }
  }
}

let fiber: HTMLCanvasElement | undefined;
function cotton() {
  if (fiber) return fiber;
  fiber = document.createElement("canvas");
  fiber.width = fiber.height = 96;
  const ctx = fiber.getContext("2d")!;
  let seed = 81731;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle =
      random() < 0.5 ? "rgba(239,213,171,.035)" : "rgba(0,0,0,.065)";
    ctx.fillRect(
      random() * 96,
      random() * 96,
      0.5 + random() * 2,
      0.4 + random() * 0.8,
    );
  }
  return fiber;
}

/** Paint a complete wine-and-gold card face. Set the canvas dimensions first (1024 × 430 for the mesh). */
export function paintPlaceCard(
  canvas: HTMLCanvasElement,
  name: string,
  signature: Ink,
  foilPosition = 0.5,
) {
  const c = canvas.getContext("2d");
  const { width, height } = canvas;
  if (!c || !width || !height) return;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const paper = c.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, "#421924");
  paper.addColorStop(0.52, "#31121c");
  paper.addColorStop(1, "#210e16");
  c.fillStyle = paper;
  c.fillRect(0, 0, width, height);
  const fleck = c.createPattern(cotton(), "repeat");
  if (fleck) {
    c.fillStyle = fleck;
    c.fillRect(0, 0, width, height);
  }
  c.strokeStyle = gold(c, width, height, foilPosition);
  const inset = width * 0.021;
  c.globalAlpha = 0.77;
  c.lineWidth = Math.max(0.65, width * 0.00135);
  c.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  const cx = width / 2;
  const r = width * 0.008;
  const flourish = (y: number) => {
    c.beginPath();
    c.moveTo(cx - r * 4.9, y);
    c.lineTo(cx - r * 1.6, y);
    c.moveTo(cx + r * 1.6, y);
    c.lineTo(cx + r * 4.9, y);
    c.moveTo(cx, y - r * 0.8);
    c.quadraticCurveTo(cx + r * 0.2, y - r * 0.15, cx + r, y);
    c.quadraticCurveTo(cx + r * 0.2, y + r * 0.15, cx, y + r * 0.8);
    c.quadraticCurveTo(cx - r * 0.2, y + r * 0.15, cx - r, y);
    c.quadraticCurveTo(cx - r * 0.2, y - r * 0.15, cx, y - r * 0.8);
    c.stroke();
  };
  flourish(height * 0.14);
  flourish(height * 0.86);
  c.globalAlpha = 1;
  const frame = writingFrame(width, height);
  c.translate(frame.left, frame.top);
  c.beginPath();
  c.rect(0, 0, frame.width, frame.height);
  c.clip();
  if (signature.some((stroke) => stroke.length))
    drawInk(c, signature, frame.width, frame.height, foilPosition);
  else if (name.trim()) {
    const title = name.trim();
    const face = '"Pinyon Script", "Cormorant Garamond", Georgia, serif';
    const initial = Math.min(frame.height * 0.86, frame.width * 0.2);
    c.font = `400 ${initial}px ${face}`;
    const size =
      initial *
      Math.min(
        1,
        (frame.width * 0.96) / Math.max(c.measureText(title).width, 1),
      );
    c.font = `400 ${size}px ${face}`;
    c.fillStyle = c.strokeStyle = gold(
      c,
      frame.width,
      frame.height,
      foilPosition,
    );
    c.lineWidth = Math.max(0.35, size * 0.008);
    c.lineJoin = "round";
    c.textAlign = "center";
    const metrics = c.measureText(title);
    const y =
      (frame.height +
        metrics.actualBoundingBoxAscent -
        metrics.actualBoundingBoxDescent) /
      2;
    c.strokeText(title, frame.width / 2, y);
    c.fillText(title, frame.width / 2, y);
  }
  c.restore();
}
