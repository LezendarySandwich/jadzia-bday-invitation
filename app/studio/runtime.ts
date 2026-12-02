import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { StudioProps } from './Studio';
import { extractLetter } from './envelope/extractLetter';
import { buildEnvelope } from './buildEnvelope';
import { openingDurationMs } from './envelope/timing';
import type { buildTable } from './buildTable';
import { lightStudio } from './effects/lighting';
import { makeEmbers } from './effects/embers';
import { makeLetterOverlay } from './effects/letterOverlay';
import { studioPost } from './effects/post';

export type StudioRuntime={update:(next:StudioProps)=>void;dispose:()=>void};
const clamp=T.MathUtils.clamp;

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
  renderer.transmissionResolutionScale=software?.52:.84;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const world=new T.Scene();world.background=new T.Color('#090305');world.fog=new T.FogExp2('#090305',.033);
  const camera=new T.PerspectiveCamera(40,1,.12,70),look=new T.Vector3(),targetEye=new T.Vector3(),targetLook=new T.Vector3();
  const environment=lightStudio(renderer,world,software),envelope=buildEnvelope(),embers=makeEmbers();
  const tableOrigin=new T.Vector3(0,-.24,-6.65);
  let table:ReturnType<typeof buildTable>|null=null,loadingTable=false;
  const candleLights:T.PointLight[]=[];
  world.add(envelope.group,embers.group);
  function requestTable(){
    if(table||loadingTable)return;
    loadingTable=true;
    // Parsing the tabletop and decoding materials belong to the seat chooser.
    // Let the browser paint the new controls before preparing the first view.
    void import('./buildTable').then(({buildTable})=>{
      if(dead)return;
      table=buildTable(()=>{if(!dead){staticDirty=true;needsDraw=true;}});
      table.group.position.copy(tableOrigin);world.add(table.group);
      table.group.traverse(o=>{
        if(o instanceof T.PointLight)candleLights.push(o);
        if(o instanceof T.Mesh&&o.material instanceof T.ShaderMaterial&&o.material.blending===T.AdditiveBlending)o.layers.set(1);
      });
      staticDirty=true;needsDraw=true;cameraPlan(true);
    }).catch(()=>{if(!dead){failed=true;canvas.style.visibility='hidden';label.hidden=true;onReady(false);}});
  }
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
  let fxScale=software?.38:.72,time=0,last=0,frameCount=0,lastStats=0,lastAdapt=0;
  let focusSeat=initial.stage==='table'&&!!initial.seat;
  let hovering:number|null=null,sealOver=false,fly=true,orbiting=false,fov=40,targetFov=40;
  let pendingResize=false,painted=0,staticDirty=true,lastGeometry=-100,shift=0,targetShift=0;
  let priorFov=0,priorShift=0;const priorEye=new T.Vector3(99,99,99),priorLook=new T.Vector3(),priorCursor=new T.Vector2(99,99);
  let chairMotionUntil=0;
  // A CPU renderer can take longer to draw a frame than the entire camera
  // move. Once measured, keep the same native surfaces and draw on input.
  let drawOnInput=false;
  const sealUv=new T.Vector2(),committedSeal=new T.Vector2(),imageShift=new T.Vector2();
  let extraction: Animation | null = null;
  let openingStart=0,pointerPresent=false,handAmount=0,lastTelemetry=-1,down:{id:number,x:number,y:number,moved:boolean}|null=null;

  function screenPoint(p:T.Vector3) {
    const v=tmp.copy(p).project(camera);
    return p2.set((v.x+1)*.5*screenW,(1-v.y)*.5*screenH);
  }
  function toWorld(id:number,out:T.Vector3,anchor=false) {
    if(!table)return out.copy(tableOrigin);
    out.copy(table.anchors[id-1]);
    if(!anchor)out.y=.24;
    return table.group.localToWorld(out);
  }
  function cameraPlan(snap=false,alignSeat=focusSeat) {
    if(props.stage==='opening'&&!snap){
      fly=false;controls.enabled=false;needsDraw=true;
      return;
    }
    focusSeat=props.stage==='table'&&!!props.seat&&alignSeat;
    const phone=screenW<730&&screenW/screenH<1,aspect=screenW/screenH,stage=props.stage;
    let span=0,dist=0;targetShift=0;
    if(stage==='table'||stage==='reply'){
      const seating=stage==='table';
      const seat=focusSeat&&props.seat?props.seat:0;
      const angle=(seat-1)*Math.PI/5;
      const yaw=seat?angle-.20:seating?.55:.72;
      const polar=seat?1.12:phone?.94:1.00;
      dist=seat?3.5:12.2;
      targetLook.copy(tableOrigin);
      if(seat){
        targetLook.x+=Math.sin(angle)*1.98;targetLook.z+=Math.cos(angle)*1.98;
        targetLook.y+=.25;
        const usable=clamp((screenH-(phone?270:250))/screenH,.47,.84);
        span=Math.max(1.36/usable,1.64/aspect,1.98);
        targetShift=phone?.016:-.025;
      }else{
        targetLook.y-=.04;
        const usable=clamp((screenH-(phone?255:205))/screenH,.47,.85);
        span=Math.max((phone?5.70:6.70)/usable,9.15/aspect);
        targetShift=phone?.061:.101;
      }
      controls.minDistance=seat?2.25:7.2;
      targetEye.set(Math.sin(yaw)*Math.sin(polar)*dist,Math.cos(polar)*dist,Math.cos(yaw)*Math.sin(polar)*dist).add(targetLook);
    } else {
      targetLook.set(0,stage==='opening'?.10:0,stage==='opening'?.48:0);
      dist=stage==='opening'?6.75:7.65;
      targetEye.set(.13,stage==='opening'?.22:.16,dist);
      targetShift=phone?0:.025;span=Math.max(phone?4.85:5.7,6.02/aspect)*(stage==='opening'?.93:1);
    }
    targetFov=T.MathUtils.radToDeg(2*Math.atan(span/(2*dist)));
    fly=true;orbiting=false;
    if(snap||motion.matches||drawOnInput){
      camera.position.copy(targetEye);look.copy(targetLook);fov=targetFov;shift=targetShift;camera.fov=fov;
      camera.lookAt(look);controls.target.copy(look);camera.updateProjectionMatrix();fly=false;
    }
    controls.enabled=stage==='table';controls.enableDamping=!motion.matches&&!drawOnInput;
    canvas.style.touchAction=controls.enabled?'none':'manipulation';needsDraw=true;
  }
  function resizeTargets() {
    const dpr=Math.max(1,window.devicePixelRatio||1),limit=renderer.capabilities.maxTextureSize;
    ratio=Math.min(2,dpr,Math.max(1,Math.sqrt(6500000/(screenW*screenH))),limit/screenW,limit/screenH);
    renderer.setPixelRatio(ratio);renderer.setSize(screenW,screenH,false);post.resize(screenW,screenH,ratio,fxScale);letter.resize(screenW,screenH,ratio);
    host.dataset.ratio=ratio.toFixed(2);host.dataset.outputSize=canvas.width+'x'+canvas.height;
    host.dataset.beautySize=post.sizes.width+'x'+post.sizes.height;host.dataset.msaaSamples=String(post.sizes.samples);
    host.dataset.effectsSize=post.sizes.fxWidth+'x'+post.sizes.fxHeight;staticDirty=true;
    needsDraw=true;
  }
  function resize() {
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    if(hasFrame&&screenW===w&&screenH===h)return;
    screenW=w;screenH=h;camera.aspect=w/h;camera.updateProjectionMatrix();
    resizeTargets();cameraPlan(!hasFrame);
  }
  function hot(next:number|null,seal=false) {
    if(hovering!==next){chairMotionUntil=performance.now()+720;staticDirty=true;}
    hovering=next;sealOver=seal;
    host.dataset.hoverSeat=next?String(next):'';
    const blocked=next!==null&&props.occupiedSeats.includes(next)&&next!==props.confirmedSeat;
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
      hot(table?.pickSeat(ray)??null);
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
    if(props.stage==='table'&&hovering!==null&&(!props.occupiedSeats.includes(hovering)||props.confirmedSeat===hovering)){
      if(hovering===props.seat)cameraPlan(false,true);
      props.onSeat(hovering);
    }
  }
  function exit(){pointerPresent=false;if(!down){cursor.set(0,0);hot(null);}needsDraw=true;}
  function orbitStart(){if(props.stage==='table')orbiting=true;}
  function orbitEnd(){orbiting=false;needsDraw=true;staticDirty=true;}
  function orbitChange(){needsDraw=true;}
  function setFrame(next:StudioProps) {
    const prev=props;props=next;
    if(prev.seat!==props.seat||prev.name!==props.name||prev.signature!==props.signature||
      prev.occupiedSeats!==props.occupiedSeats||prev.confirmedSeat!==props.confirmedSeat||prev.stage!==props.stage){
      staticDirty=true;chairMotionUntil=performance.now()+720;
    }
    if(props.stage==='table'||props.stage==='reply')requestTable();
    if(prev.stage!==props.stage){
      extraction?.cancel();
      extraction=null;
      if(props.stage==='opening'){
        openingStart=performance.now();
        const sheet=host.closest('.supper-app')?.querySelector<HTMLElement>('.letter-travel');
        if(sheet)extraction=extractLetter(sheet,envelope.pocket,camera,host.getBoundingClientRect());
        if(extraction)extraction.finished.then(()=>{if(!dead&&props.stage==='opening')props.onOpened();},()=>{});
        else props.onOpened();
      }
      hot(null);cameraPlan(false,props.stage==='table'&&!!props.seat);
    }
    if(props.stage==='table'&&props.seat&&props.seat!==prev.seat){
      hot(null);toWorld(props.seat,point,true);point.y-=.27;embers.ignite(point,time);cameraPlan(false,true);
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
    if(props.stage==='table'&&table){
      const samples=table.anchors.map((_,i)=>{
        screenPoint(toWorld(i+1,point));return [Math.round(p2.x),Math.round(p2.y)];
      });
      host.dataset.seatPoints=JSON.stringify(samples);
    }
    const id=hovering??props.seat;
    if(props.stage!=='table'||!table||!id||orbiting){label.hidden=true;return;}
    toWorld(id,point,true);
    if(focusSeat&&id===props.seat){
      const yaw=Math.atan2(table.anchors[id-1].x,table.anchors[id-1].z);
      point.x+=Math.cos(yaw)*.58;point.z-=Math.sin(yaw)*.58;point.y=table.group.position.y+.58;
    }
    const pos=screenPoint(point);
    const state=props.confirmedSeat===id?'Your seat':props.occupiedSeats.includes(id)?'Taken':props.seat===id?'Your selection':'Open';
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
    const htmlVisible=!!document.querySelector('details.invitation-entry[open] [data-letter-stock]');
    const stockMoved=letter.update({width:screenW,height:screenH,rect:host.getBoundingClientRect(),stage:props.stage,
      tiltX:cursor.x,tiltY:cursor.y,time,reduced:motion.matches});
    if(stockMoved)needsDraw=true;
    if((motion.matches||drawOnInput)&&hasFrame&&!needsDraw&&!fly&&props.stage!=='opening')return;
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
    const progress=props.stage==='opening'?motion.matches?1:clamp((now-openingStart)/openingDurationMs,0,1):0;
    // The moving pocket stays visible around the sheet as the HTML fades in.
    const hero=(props.stage==='sealed'&&!htmlVisible)||(props.stage==='opening'&&progress<1);
    const tabletop=props.stage==='table'||props.stage==='reply';
    envelope.group.visible=hero;if(table)table.group.visible=tabletop;
    if(hero)envelope.update({time,dt,open:progress,
      tiltX:cursor.x,tiltY:cursor.y,reduced:motion.matches});
    if(tabletop&&table)table.update({time,dt,seat:props.seat,confirmedSeat:props.confirmedSeat,occupiedSeats:props.occupiedSeats,name:props.name,signature:props.signature,
      hover:hovering,reduced:motion.matches||drawOnInput});
    handAmount=T.MathUtils.lerp(handAmount,pointerPresent?1:0,k);
    embers.update(time,ratio*fxScale,camera.position.distanceTo(look),hand,handAmount,screenW<730,motion.matches);
    try{
      canvas.style.visibility='visible';
      if(software)for(const light of candleLights)light.visible=light.intensity>.039;
      const changing=camera.position.distanceToSquared(priorEye)>.00016||look.distanceToSquared(priorLook)>.00012||
        Math.abs(fov-priorFov)>.009||Math.abs(shift-priorShift)>.0001;
      const heroMove=hero&&(cursor.distanceToSquared(priorCursor)>.0001||time-lastGeometry>(software?3:0));
      const redraw=!software||staticDirty||changing||fly||orbiting||heroMove||props.stage==='opening'||
        (tabletop&&now<chairMotionUntil);
      if(tabletop&&redraw&&(staticDirty||now<chairMotionUntil))renderer.shadowMap.needsUpdate=true;
      imageShift.set(0,0);
      if(software&&hero&&!motion.matches){
        // The idle rise is a few hundredths of a world unit. Reproject the
        // native surface between specular/parallax updates while dust stays live.
        envelope.sealTargets[0].getWorldPosition(point).project(camera);sealUv.set(point.x*.5,point.y*.5);
        if(redraw)committedSeal.copy(sealUv);else imageShift.copy(sealUv).sub(committedSeal);
      }
      renderer.info.reset();post.render(time,dt,redraw,imageShift);letter.draw();
      if(redraw){lastGeometry=time;priorEye.copy(camera.position);priorLook.copy(look);priorCursor.copy(cursor);priorFov=fov;priorShift=shift;staticDirty=false;}
      updateTelemetry(now);needsDraw=false;frameCount++;
      if(!hasFrame&&(!tabletop||table)&&++painted>=2){hasFrame=true;onReady(true);}
      if(now-lastStats>=1500){
        const fps=frameCount*1000/(now-lastStats);host.dataset.fps=fps.toFixed(1);
        host.dataset.draws=String(renderer.info.render.calls);host.dataset.ratio=ratio.toFixed(2);
        if(software&&!drawOnInput&&!motion.matches&&fps<15&&hasFrame){
          drawOnInput=true;controls.enableDamping=false;
          if(fly)cameraPlan(true);
        }
        if(!motion.matches&&now-lastAdapt>6000){
          const next=clamp(fxScale+(fps<26?-.08:fps>53?.04:0),software?.22:.42,software?.44:.78);
          if(Math.abs(next-fxScale)>.025){fxScale=next;pendingResize=true;}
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
  resize();cameraPlan(true);if(props.stage==='table'||props.stage==='reply')requestTable();if(props.stage==='opening')openingStart=performance.now();
  void document.fonts?.ready.then(()=>{if(!dead){needsDraw=true;staticDirty=true;}});
  frameId=requestAnimationFrame(frame);
  return {update:setFrame,dispose(){
    dead=true;extraction?.cancel();cancelAnimationFrame(frameId);observer.disconnect();motion.removeEventListener('change',reduced);document.removeEventListener('visibilitychange',visible);
    canvas.removeEventListener('pointermove',mouseMove);canvas.removeEventListener('pointerdown',begin,true);
    canvas.removeEventListener('pointerup',finish);canvas.removeEventListener('pointercancel',finish);canvas.removeEventListener('pointerleave',exit);
    canvas.removeEventListener('webglcontextlost',loss);canvas.removeEventListener('webglcontextrestored',restore);
    controls.removeEventListener('start',orbitStart);controls.removeEventListener('end',orbitEnd);controls.removeEventListener('change',orbitChange);controls.dispose();
    letter.dispose();envelope.dispose();table?.dispose();embers.dispose();environment();post.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}
