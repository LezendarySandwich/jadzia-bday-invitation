import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { StudioProps } from './Studio';
import { buildEnvelope } from './buildEnvelope';
import { buildTable } from './buildTable';
import { lightStudio } from './effects/lighting';
import { makeEmbers } from './effects/embers';
import { makeLetterOverlay } from './effects/letterOverlay';
import { softwareGlass } from './effects/software';
import { studioPost } from './effects/post';

export type StudioRuntime={update:(next:StudioProps)=>void;dispose:()=>void};
const clamp=T.MathUtils.clamp;
const DOLLY_SECONDS=1.14;

export function startStudio(host:HTMLDivElement,label:HTMLDivElement,initial:StudioProps,
  onReady:(ready:boolean)=>void,onRestored:()=>void):StudioRuntime {
  const renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance',stencil:false});
  const canvas=renderer.domElement;
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',display:'block',visibility:'hidden'});
  canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  renderer.info.autoReset=false;
  const gl=renderer.getContext(),extension=gl.getExtension('WEBGL_debug_renderer_info');
  const software=!!extension&&/swiftshader|llvmpipe|software/i.test(String(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)));
  host.dataset.gpu=software?'software':'webgl2';
  renderer.transmissionResolutionScale=software?.28:.78;
  const world=new T.Scene();world.background=new T.Color('#090305');world.fog=new T.FogExp2('#090305',.033);
  const camera=new T.PerspectiveCamera(40,1,.12,70),look=new T.Vector3(),targetEye=new T.Vector3(),targetLook=new T.Vector3();
  const environment=lightStudio(renderer,world),envelope=buildEnvelope(),table=buildTable(),embers=makeEmbers();
  table.group.position.set(0,-.24,-6.65);
  world.add(envelope.group,table.group,embers.group);
  const restoreGlass=software?softwareGlass([envelope.group,table.group],world.environment!):null;
  const candleLights:T.PointLight[]=[];
  table.group.traverse(o=>{
    if(o instanceof T.PointLight)candleLights.push(o);
    if(o instanceof T.Mesh && o.material instanceof T.ShaderMaterial && o.material.blending===T.AdditiveBlending)o.layers.set(1);
  });
  embers.group.traverse(o=>{if(o instanceof T.Points)o.layers.set(1);});
  camera.layers.enable(1);
  const post=studioPost(renderer,world,camera,software),letter=makeLetterOverlay(renderer,world);
  const controls=new OrbitControls(camera,canvas);
  controls.enabled=false;controls.enableDamping=true;controls.dampingFactor=.10;controls.enablePan=false;
  controls.rotateSpeed=.67;controls.zoomSpeed=.63;controls.minPolarAngle=.22*Math.PI;controls.maxPolarAngle=.388*Math.PI;
  controls.minDistance=5.4;controls.maxDistance=13.2;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const ray=new T.Raycaster(),ndc=new T.Vector2(99,99),cursor=new T.Vector2(),hand=new T.Vector3(99,99,99);
  const plane=new T.Plane(),forward=new T.Vector3(),point=new T.Vector3(),tmp=new T.Vector3();
  const p2=new T.Vector2(),sealOrigin=new T.Vector3();
  let props=initial,frameId=0,dead=false,failed=false,hasFrame=false,needsDraw=true,screenW=1,screenH=1,ratio=1;
  let quality=software?.92:Math.min(2,window.devicePixelRatio||1),time=0,last=0,frameCount=0,lastStats=0,lastAdapt=0;
  let focusSeat=initial.stage==='table'&&!!initial.seat;
  let hovering:number|null=null,sealOver=false,fly=true,orbiting=false,fov=40,targetFov=40;
  let pendingResize=false,painted=0,staticDirty=true,lastGeometry=-100,shift=0,targetShift=0;
  let priorFov=0,priorShift=0;const priorEye=new T.Vector3(99,99,99),priorLook=new T.Vector3(),priorCursor=new T.Vector2(99,99);
  const priorSeal=new T.Vector2(),currentSeal=new T.Vector2(),reproject=new T.Vector2();let fullRefraction=false;
  let openingStart=0,pointerPresent=false,handAmount=0,lastTelemetry=-1,down:{id:number,x:number,y:number,moved:boolean}|null=null;

  function screenPoint(p:T.Vector3) {
    const v=tmp.copy(p).project(camera);
    return p2.set((v.x+1)*.5*screenW,(1-v.y)*.5*screenH);
  }
  function toWorld(id:number,out:T.Vector3,anchor=false) {
    out.copy(table.anchors[id-1]);
    if(!anchor)out.y=.85;
    return table.group.localToWorld(out);
  }
  function cameraPlan(snap=false,alignSeat=focusSeat) {
    focusSeat=props.stage==='table'&&!!props.seat&&alignSeat;
    const phone=screenW<730&&screenW/screenH<1,aspect=screenW/screenH,stage=props.stage;
    let span=0,dist=0;targetShift=0;
    if(stage==='table'||stage==='reply'){
      const seating=stage==='table';
      const seat=focusSeat&&props.seat?props.seat:0;
      const yaw=seat?Math.atan2(table.anchors[seat-1].x,table.anchors[seat-1].z)+.16:seating?.08:.55;
      const polar=seat?1.055:.80;
      dist=seat?3.85:seating?8.75:10.5;
      targetLook.copy(table.group.position);
      if(seat){
        // The tent stands just outside the candlestick on the same radius.
        // Aim between its fold and the wick so both stay in the portrait.
        const candle=table.anchors[seat-1];
        targetLook.x+=candle.x*1.085;
        targetLook.z+=candle.z*1.085;
        targetLook.y+=.76;
        const usable=clamp((screenH-(phone?275:265))/screenH,.47,.85);
        span=Math.max(1.77/usable,1.63/aspect,2.54);
        targetShift=phone?.012:0;
      }else{
        targetLook.y+=seating?.48:.24;
        const usable=clamp((screenH-(phone?205:200))/screenH,.55,.83);
        span=Math.max(4.85*(phone?1:1.28)/usable,(seating?7.2:8.8)/aspect);
        targetShift=phone?0:.048;
      }
      controls.minDistance=seat?2.65:5.4;
      targetEye.set(Math.sin(yaw)*Math.sin(polar)*dist,Math.cos(polar)*dist,Math.cos(yaw)*Math.sin(polar)*dist).add(targetLook);
    } else {
      targetLook.set(0,stage==='opening'?.10:0,stage==='opening'?.48:0);
      dist=stage==='opening'?6.75:7.65;
      targetEye.set(.13,stage==='opening'?.22:.16,dist);
      targetShift=phone?0:.025;span=Math.max(phone?4.85:5.7,6.02/aspect)*(stage==='opening'?.93:1);
    }
    targetFov=T.MathUtils.radToDeg(2*Math.atan(span/(2*dist)));
    fly=true;orbiting=false;
    if(snap||motion.matches){
      camera.position.copy(targetEye);look.copy(targetLook);fov=targetFov;shift=targetShift;camera.fov=fov;
      camera.lookAt(look);controls.target.copy(look);camera.updateProjectionMatrix();fly=false;
    }
    controls.enabled=stage==='table';controls.enableDamping=!motion.matches;
    canvas.style.touchAction=controls.enabled?'none':'manipulation';needsDraw=true;
  }
  function resizeTargets() {
    ratio=Math.min(2,window.devicePixelRatio||1,quality,Math.sqrt((software?850000:2400000)/(screenW*screenH)));
    ratio=Math.max(.44,ratio);
    renderer.setPixelRatio(ratio);renderer.setSize(screenW,screenH,false);post.resize(screenW,screenH,ratio);letter.resize(screenW,screenH,ratio);
    needsDraw=true;
  }
  function resize() {
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    if(hasFrame&&screenW===w&&screenH===h)return;
    screenW=w;screenH=h;camera.aspect=w/h;camera.updateProjectionMatrix();
    resizeTargets();cameraPlan(!hasFrame);
  }
  function hot(next:number|null,seal=false) {
    hovering=next;sealOver=seal;
    host.dataset.hoverSeat=next?String(next):'';
    const blocked=next!==null&&props.occupiedSeats.includes(next)&&next!==props.seat;
    canvas.style.cursor=props.stage==='table'?(blocked?'not-allowed':next?'pointer':down?'grabbing':'grab'):sealOver?'pointer':'default';
  }
  function screenRay(clientX:number,clientY:number) {
    const r=canvas.getBoundingClientRect();
    ndc.set((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2);
    ray.setFromCamera(ndc,camera);cursor.copy(ndc);
    camera.getWorldDirection(forward);plane.setFromNormalAndCoplanarPoint(forward,look);
    ray.ray.intersectPlane(plane,hand);pointerPresent=true;
  }
  function pick(e:PointerEvent) {
    screenRay(e.clientX,e.clientY);
    if(props.stage==='sealed'){
      hot(null,ray.intersectObjects(envelope.sealTargets,true).length>0);
    }else if(props.stage==='table'){
      hot(table.pickSeat(ray));
    }else hot(null);
  }
  function mouseMove(e:PointerEvent) {
    if(down&&e.pointerId===down.id&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.moved=true;
    if(down?.moved){hot(null);screenRay(e.clientX,e.clientY);}
    else pick(e);
    needsDraw=true;
  }
  function begin(e:PointerEvent) {
    if(!e.isPrimary||e.button!==0)return;
    if(props.stage==='table'&&fly){fly=false;controls.target.copy(look);controls.update(0);}
    down={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};pick(e);needsDraw=true;
  }
  function finish(e:PointerEvent) {
    if(!down||e.pointerId!==down.id)return;
    const tap=!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<=6;down=null;
    if(!tap||props.busy||e.type==='pointercancel'){hot(null);return;}
    pick(e);
    if(props.stage==='sealed'&&sealOver){props.onSeal();return;}
    if(props.stage==='table'&&hovering!==null&&(!props.occupiedSeats.includes(hovering)||props.seat===hovering)){
      if(hovering===props.seat)cameraPlan(false,true);
      props.onSeat(hovering);
    }
  }
  function exit(){pointerPresent=false;if(!down){cursor.set(0,0);hot(null);}needsDraw=true;}
  function orbitStart(){if(props.stage==='table')orbiting=true;}
  function orbitEnd(){orbiting=false;needsDraw=true;}
  function orbitChange(){needsDraw=true;}
  function setFrame(next:StudioProps) {
    const prev=props;props=next;
    if(prev.seat!==props.seat||prev.name!==props.name||prev.signature!==props.signature||
      prev.occupiedSeats!==props.occupiedSeats||prev.stage!==props.stage)staticDirty=true;
    if(prev.stage!==props.stage){
      if(props.stage==='opening')openingStart=performance.now();
      hot(null);cameraPlan(false,props.stage==='table'&&!!props.seat);
    }
    if(props.stage==='table'&&props.seat&&props.seat!==prev.seat){
      toWorld(props.seat,point,true);point.y-=.27;embers.ignite(point,time);cameraPlan(false,true);
    }
    if(props.stage==='table'&&(next.wideView!==prev.wideView||(!props.seat&&prev.seat)))cameraPlan(false,false);
    needsDraw=true;
  }
  function updateTelemetry(now:number) {
    if(now-lastTelemetry<100&&!needsDraw)return;
    lastTelemetry=now;
    host.dataset.camera=camera.position.toArray().map(x=>x.toFixed(3)).join(',');
    if(props.stage==='sealed'){
      const target=envelope.sealTargets[0];
      target.getWorldPosition(sealOrigin);screenPoint(sealOrigin);
      host.dataset.sealPoint=Math.round(p2.x)+','+Math.round(p2.y);
    }
    if(props.stage==='table'){
      const samples=table.anchors.map((_,i)=>{
        screenPoint(toWorld(i+1,point));return [Math.round(p2.x),Math.round(p2.y)];
      });
      host.dataset.seatPoints=JSON.stringify(samples);
    }
    const id=hovering??props.seat;
    if(props.stage!=='table'||!id||orbiting){label.hidden=true;return;}
    toWorld(id,point,true);
    if(focusSeat&&id===props.seat){
      const yaw=Math.atan2(table.anchors[id-1].x,table.anchors[id-1].z);
      point.x+=Math.cos(yaw)*.45;point.z-=Math.sin(yaw)*.45;point.y=table.group.position.y+.78;
    }
    const pos=screenPoint(point);
    const state=props.seat===id?'Yours':props.occupiedSeats.includes(id)?'Taken':'Open';
    const copy='Seat '+id+' · '+state;
    if(label.textContent!==copy)label.textContent=copy;
    label.hidden=false;
    const x=clamp(pos.x,55,screenW-55),y=clamp(pos.y-7,36,screenH-42);
    label.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';
  }
  function frame(now:number) {
    if(dead||failed)return;
    frameId=requestAnimationFrame(frame);
    if(document.hidden){last=0;lastStats=now;frameCount=0;return;}
    if(pendingResize){pendingResize=false;resizeTargets();}
    const stockMoved=letter.update({width:screenW,height:screenH,rect:host.getBoundingClientRect(),stage:props.stage,
      tiltX:cursor.x,tiltY:cursor.y,time,reduced:motion.matches});
    if(stockMoved)needsDraw=true;
    if(motion.matches&&hasFrame&&!needsDraw&&!fly)return;
    const dt=last?clamp((now-last)/1000,.001,.25):1/60;last=now;
    if(!motion.matches)time+=dt;
    if(!lastStats){lastStats=now;lastAdapt=now;}
    const k=motion.matches?1:1-Math.exp(-dt*4.15);
    if(fly){
      camera.position.lerp(targetEye,k);look.lerp(targetLook,k);fov=T.MathUtils.lerp(fov,targetFov,k);shift=T.MathUtils.lerp(shift,targetShift,k);
      if(camera.position.distanceToSquared(targetEye)<.00013&&look.distanceToSquared(targetLook)<.0001&&Math.abs(fov-targetFov)<.025){
        camera.position.copy(targetEye);look.copy(targetLook);fov=targetFov;shift=targetShift;fly=false;
      }
      controls.target.copy(look);camera.lookAt(look);
    }else if(props.stage==='table'){controls.update(dt);look.copy(controls.target);}
    camera.fov=fov;camera.setViewOffset(screenW,screenH,0,shift*screenH,screenW,screenH);camera.updateMatrixWorld();
    const hero=props.stage==='sealed'||props.stage==='opening';
    const tabletop=props.stage==='table'||props.stage==='reply';
    envelope.group.visible=hero;table.group.visible=tabletop;
    if(hero)envelope.update({time,dt,open:props.stage==='opening'?motion.matches?1:clamp((now-openingStart)/(DOLLY_SECONDS*1000),0,1):0,
      tiltX:cursor.x,tiltY:cursor.y,reduced:motion.matches});
    if(tabletop)table.update({time,dt,seat:props.seat,occupiedSeats:props.occupiedSeats,name:props.name,signature:props.signature,
      hover:hovering,reduced:motion.matches});
    handAmount=T.MathUtils.lerp(handAmount,pointerPresent?1:0,k);
    embers.update(time,ratio,camera.position.distanceTo(look),hand,handAmount,screenW<730,motion.matches);
    try{
      canvas.style.visibility='visible';
      if(software)for(const light of candleLights)light.visible=light.intensity>.039;
      const changing=camera.position.distanceToSquared(priorEye)>.00016||look.distanceToSquared(priorLook)>.00012||
        Math.abs(fov-priorFov)>.009||Math.abs(shift-priorShift)>.0001;
      const heroMove=hero&&(cursor.distanceToSquared(priorCursor)>.004||time-lastGeometry>1.65);
      const accurate=software&&(motion.matches||tabletop&&!changing&&!fly&&!orbiting&&(fullRefraction||time-lastGeometry>.26));
      const glassChanged=accurate!==fullRefraction;
      if(glassChanged){fullRefraction=accurate;restoreGlass?.accurate(accurate);}
      const redraw=staticDirty||glassChanged||changing||heroMove||props.stage==='opening'||(tabletop&&time-lastGeometry>1.8);
      const scale=software&&(fly||orbiting||props.stage==='opening')?.58:1;
      reproject.set(0,0);
      if(software&&props.stage==='sealed'){
        envelope.sealTargets[0].getWorldPosition(point);point.project(camera);
        currentSeal.set(point.x*.5,point.y*.5);
        if(redraw)priorSeal.copy(currentSeal);
        else reproject.copy(currentSeal).sub(priorSeal);
      }
      renderer.info.reset();post.render(time,dt,redraw,scale,reproject);letter.draw();
      if(redraw){lastGeometry=time;priorEye.copy(camera.position);priorLook.copy(look);priorCursor.copy(cursor);priorFov=fov;priorShift=shift;staticDirty=false;}
      updateTelemetry(now);needsDraw=false;frameCount++;
      if(!hasFrame&&++painted>=2){hasFrame=true;onReady(true);}
      if(now-lastStats>=1500){
        const fps=frameCount*1000/(now-lastStats);host.dataset.fps=fps.toFixed(1);
        host.dataset.draws=String(renderer.info.render.calls);host.dataset.ratio=ratio.toFixed(2);
        if(!motion.matches&&now-lastAdapt>6000){
          const max=Math.min(software?1:2,window.devicePixelRatio||1);
          const adjustment=fps<25?-.11:fps>52?.08:0;
          const q=clamp(quality+adjustment,software?.53:.68,max);
          if(Math.abs(q-quality)>.025){quality=q;pendingResize=true;}
          lastAdapt=now;
        }
        lastStats=now;frameCount=0;
      }
    }catch{letter.deactivate();failed=true;canvas.style.visibility='hidden';label.hidden=true;onReady(false);}
  }
  function loss(e:Event){e.preventDefault();letter.deactivate();failed=true;cancelAnimationFrame(frameId);canvas.style.visibility='hidden';label.hidden=true;onReady(false);}
  function restore(){if(!dead)onRestored();}
  function reduced(){cameraPlan(motion.matches);needsDraw=true;}
  function visible(){last=0;needsDraw=true;}
  const observer=new ResizeObserver(resize);observer.observe(host);
  canvas.addEventListener('pointermove',mouseMove);canvas.addEventListener('pointerdown',begin,true);
  canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);canvas.addEventListener('pointerleave',exit);
  canvas.addEventListener('webglcontextlost',loss);canvas.addEventListener('webglcontextrestored',restore);
  controls.addEventListener('start',orbitStart);controls.addEventListener('end',orbitEnd);controls.addEventListener('change',orbitChange);
  motion.addEventListener('change',reduced);document.addEventListener('visibilitychange',visible);
  resize();cameraPlan(true);if(props.stage==='opening')openingStart=performance.now();
  void document.fonts?.ready.then(()=>{if(!dead)needsDraw=true;});
  frameId=requestAnimationFrame(frame);
  return {update:setFrame,dispose(){
    dead=true;cancelAnimationFrame(frameId);observer.disconnect();motion.removeEventListener('change',reduced);document.removeEventListener('visibilitychange',visible);
    canvas.removeEventListener('pointermove',mouseMove);canvas.removeEventListener('pointerdown',begin,true);
    canvas.removeEventListener('pointerup',finish);canvas.removeEventListener('pointercancel',finish);canvas.removeEventListener('pointerleave',exit);
    canvas.removeEventListener('webglcontextlost',loss);canvas.removeEventListener('webglcontextrestored',restore);
    controls.removeEventListener('start',orbitStart);controls.removeEventListener('end',orbitEnd);controls.removeEventListener('change',orbitChange);controls.dispose();
    letter.dispose();restoreGlass?.dispose();envelope.dispose();table.dispose();embers.dispose();environment();post.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}
