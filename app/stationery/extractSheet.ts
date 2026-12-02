import { openingDurationMs } from "../studio/envelope/timing";

type Point = {x: number; y: number};
type Mouth = {left: Point; middle: Point; right: Point};
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
function smooth(t: number, from: number, to: number) {
  const x = Math.min(1, Math.max(0,(t-from)/(to-from)));
  return x*x*(3-2*x);
}

// Project the lip of the pocket onto the moving sheet. Everything below that
// V is still inside the envelope. Native text and the paper move together.
export function extractSheet(sheet: HTMLElement, top: number, mouth: (t: number) => Mouth) {
  const rest = sheet.getBoundingClientRect();
  if (!rest.width || !rest.height) return null;
  const {left, middle, right} = mouth(0);
  const width = Math.hypot(right.x-left.x,right.y-left.y);
  const scale = width / rest.width;
  const angle = Math.atan2(right.y-left.y,right.x-left.x);
  const endX = rest.left + rest.width/2;
  const peak = Math.max(top + 10, Math.min(rest.top-14,middle.y-rest.height*scale*.61));
  const frames: Keyframe[] = [];
  for (let i=0; i<=48; i++) {
    const t=i/48, rise=smooth(t,.36,.76), settle=smooth(t,.70,1);
    const x=lerp(middle.x,endX,rise);
    const y=lerp(lerp(middle.y+3,peak,rise),rest.top,settle);
    const zoom=lerp(scale,1,smooth(t,.52,.96));
    const tilt=angle*(1-rise)-.026*Math.sin(rise*Math.PI);
    const seam=mouth(t);
    const exposed=(edge:Point)=>{
      const localY=((edge.y-y)*Math.cos(tilt)-(edge.x-x)*Math.sin(tilt))/zoom;
      const percentage=Math.min(100,Math.max(0,100*localY/rest.height));
      return lerp(percentage,100,smooth(t,.78,.95)).toFixed(2)+"%";
    };
    frames.push({
      offset:t,
      transform:`translate(${x-endX}px,${y-rest.top}px) rotate(${tilt}rad) scale(${zoom})`,
      clipPath:`polygon(0 0,100% 0,100% ${exposed(seam.right)},50% ${exposed(seam.middle)},0 ${exposed(seam.left)})`
    });
  }
  const animation=sheet.animate(frames,{duration:openingDurationMs,fill:"both"});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const finish=()=>{if(motion.matches)animation.finish();};
  motion.addEventListener("change",finish);
  const clean=()=>motion.removeEventListener("change",finish);
  animation.finished.then(clean,clean);
  finish();
  return animation;
}

// The first-paint cover is a render of the sealed mesh. Its known composition
// supplies the mouth position before a live camera is available.
export function extractFromCover(sheet: HTMLElement, cover: HTMLImageElement) {
  const bounds=cover.getBoundingClientRect();
  const phone=matchMedia("(max-width:700px)").matches;
  const aspect=phone?780/1688:2560/1600;
  const artWidth=Math.min(bounds.width,bounds.height*aspect);
  const artHeight=artWidth/aspect;
  const centreX=bounds.left+bounds.width/2;
  const centreY=bounds.top+bounds.height/2-(phone?0:.025*artHeight);
  const halfWidth=artWidth*(phone?.345:.222);
  return extractSheet(sheet,bounds.top,t=>{
    const drop=smooth(t,.38,.94)*bounds.height*.46;
    return {
      left:{x:centreX-halfWidth,y:centreY-halfWidth*.68+drop},
      middle:{x:centreX,y:centreY+drop},
      right:{x:centreX+halfWidth,y:centreY-halfWidth*.50+drop}
    };
  });
}
