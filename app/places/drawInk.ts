export type Ink = number[][][];

// Points are normalized within this fixed writing area on paper and in the editor.
export const writingAspect = 50 / 11;

export function drawInk(context: CanvasRenderingContext2D, paths: Ink, width: number, height: number) {
  context.strokeStyle = context.fillStyle = "#572237";
  context.lineCap = "round";
  context.lineJoin = "round";
  const nib = width / 145;
  for (const stroke of paths) {
    if (!stroke.length) continue;
    let [x, y, pressure = .5] = stroke[0];
    context.beginPath();
    context.ellipse(x * width, y * height, nib * (.25 + pressure * .52), nib * (.16 + pressure * .45), -.65, 0, 2 * Math.PI);
    context.fill();
    for (let i = 1; i < stroke.length; i++) {
      const [nextX, nextY, nextPressure = .5] = stroke[i];
      const dx = (nextX - x) * width;
      const dy = (nextY - y) * height;
      const angle = Math.atan2(dy, dx);
      context.lineWidth = nib * (.38 + .95 * (pressure + nextPressure) / 2) * (.6 + .65 * Math.abs(Math.sin(angle + .45)));
      context.beginPath();
      context.moveTo(x * width, y * height);
      context.lineTo(nextX * width, nextY * height);
      context.stroke();
      [x, y, pressure] = [nextX, nextY, nextPressure];
    }
  }
}
