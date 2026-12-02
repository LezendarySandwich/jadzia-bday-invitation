import * as T from 'three';
import { drawInk, writingAspect, type Ink } from '../../places/drawInk';

function writeCard(name: string, signature: Ink) {
  const canvas = document.createElement('canvas');
  const width = canvas.width = 1024;
  const height = canvas.height = 452;
  const context = canvas.getContext('2d')!;
  const paper = context.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#fff9eb');
  paper.addColorStop(.75, '#f5e8ce');
  paper.addColorStop(1, '#ebdabd');
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = '#af895d';
  context.lineWidth = 3;
  context.strokeRect(17, 17, width - 34, height - 34);
  context.lineWidth = 1.2;
  context.strokeRect(25, 25, width - 50, height - 50);

  // The ribbon and diamond sit outside the normalized writing area, as on the editor's card.
  context.save();
  context.translate(width / 2 - 48, 57);
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.stroke(new Path2D('M-54 23h37 M112 23h37 M44 22C31 12 20 3 12 8 3 16 9 27 19 27c8 0 17-2 25-3 M51 22C65 9 77 4 84 10c7 6 1 18-8 18-8 0-16-1-25-4 M44 25C38 38 30 42 17 43l6-6-8-2c12 2 22-2 29-10Z M51 25c2 11 11 20 25 23l-4-7 8-1c-13-2-23-7-29-15Z M45 21c5-5 9 2 5 6-5 3-9-3-5-6Z'));
  context.restore();
  context.save();
  context.translate(width / 2, height - 63);
  context.lineWidth = 2;
  context.stroke(new Path2D('M-54 0h35 M19 0h35 M0-8Q2-2 7 0 2 2 0 8-2 2-7 0-2-2 0-8Z'));
  context.restore();

  const writingWidth = width * .89;
  const writingHeight = writingWidth / writingAspect;
  if (signature.some(stroke => stroke.length > 0)) {
    context.save();
    context.translate((width - writingWidth) / 2, (height - writingHeight) / 2);
    context.beginPath();
    context.rect(0, 0, writingWidth, writingHeight);
    context.clip();
    drawInk(context, signature, writingWidth, writingHeight);
    context.restore();
  } else {
    const title = name.trim() || 'Your place';
    const face = '"Pinyon Script", "Cormorant Garamond", Georgia, serif';
    const size = writingWidth * Math.min(.15, 1.7 / Math.max(11, title.length));
    context.font = `400 ${size}px ${face}`;
    const fit = Math.min(1, writingWidth / Math.max(1, context.measureText(title).width));
    context.font = `400 ${size * fit}px ${face}`;
    context.fillStyle = context.strokeStyle = '#501d31';
    context.textAlign = 'center';
    const metrics = context.measureText(title);
    const baseline = height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    // Hold the script's hairlines at the renderer's reduced mobile resolution.
    context.lineWidth = size * fit * .011;
    context.lineJoin = 'round';
    context.strokeText(title, width / 2, baseline);
    context.fillText(title, width / 2, baseline);
  }

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeCard() {
  const group = new T.Group();
  group.name = 'Personalized folded place card';
  const face = new T.PlaneGeometry(.86, .38);
  const frontMat = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false, toneMapped: false });
  const backMat = new T.MeshStandardMaterial({ color: 0xf2d6ae, roughness: .88, side: T.DoubleSide });
  const front = new T.Mesh(face, frontMat);
  const back = new T.Mesh(face, backMat);
  front.position.set(0, .16, .096);
  front.rotation.x = -.52;
  back.position.set(0, .16, -.096);
  back.rotation.x = .52;
  front.castShadow = back.castShadow = true;
  front.receiveShadow = false;
  group.add(front, back);
  group.visible = false;
  let last = '';
  return {
    group,
    write(name: string, signature: Ink, force = false) {
      const key = JSON.stringify([name, signature]);
      if (key === last && !force) return;
      last = key;
      frontMat.map?.dispose();
      frontMat.map = writeCard(name, signature);
      frontMat.needsUpdate = true;
    }
  };
}
