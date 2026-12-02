import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { DiningSceneProps } from '../DiningScene';
import { buildDiningRoom } from '../buildDiningRoom';
import { makeAtmosphere } from './atmosphere';
import { makeCard } from './placecard';
import { makePost } from './post';

export type SceneController = { update: (next: DiningSceneProps) => void; dispose: () => void };
const clamp=T.MathUtils.clamp;

export function createScene(host:HTMLDivElement, initial:DiningSceneProps, onReady:()=>void, onLost:()=>void, onRestored:()=>void):SceneController {
  const renderer=new T.WebGLRenderer({ antialias:false, alpha:false, stencil:false, powerPreference:'high-performance' });
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);
  renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.80;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.info.autoReset=false;
  const world=new T.Scene();world.background=new T.Color(0x271a23);world.fog=new T.FogExp2(0x251824,.023);
  const camera=new T.PerspectiveCamera(43,1,.12,65);
  const pmrem=new T.PMREMGenerator(renderer), softbox=new RoomEnvironment(), environment=pmrem.fromScene(softbox,.045);
  softbox.dispose();pmrem.dispose();world.environment=environment.texture;world.environmentIntensity=.25;
  const room=buildDiningRoom();world.add(room.root);
  const hemi=new T.HemisphereLight(0xffe3d1,0x794451,.29);world.add(hemi);
  const key=new T.DirectionalLight(0xffdbb3,.91);key.position.set(-3.5,7.2,4.6);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.018;key.shadow.bias=-.00019;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.2,far:20});
  key.shadow.camera.updateProjectionMatrix();key.target.position.set(0,.55,0);world.add(key,key.target);
  const rim=new T.DirectionalLight(0xffa18f,.48);rim.position.set(2.4,4.2,-5);world.add(rim);
  const cool=new T.DirectionalLight(0xbac9f2,.20);cool.position.set(-5,3,-2);world.add(cool);
  const atmosphere=makeAtmosphere(room.candlePositions);world.add(atmosphere.practicals);
  const moving=new T.Scene();moving.add(atmosphere.group,new T.HemisphereLight(0xffe0ba,0x902f42,1.5));
  const card=makeCard();room.root.add(card.group);
  const post=makePost(renderer,camera);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debug ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))) : false;
  let props=initial, width=1, height=1, ratio=1, budget=software?1:1.4;
  let time=0,frames=0,lastFrame=0,lastReport=0,lastQuality=0,lastShadow=-1,raf=0,dead=false,lost=false,ready=false,dirty=true;
  const priorCamera=new T.Vector3(Infinity,0,0),priorFocus=new T.Vector3();
  let priorWidth=0,priorX=0,priorY=0;
  const raycaster=new T.Raycaster(), hitNdc=new T.Vector2();
  let pressed:{id:number,x:number,y:number}|null=null;
  const offsets=room.seats.map(()=>0);
  const chairBatches=room.root.children.filter(child=>child.userData.diningChairs===true);
  const pickTargets=chairBatches.length?chairBatches:room.seats.map(seat=>seat.group);
  let cameraYaw=.3,cameraRise=.4,cameraDistance=7, frameWidth=10, horizontalOffset=.18, verticalOffset=0;
  let desiredYaw=.3,desiredRise=.4,desiredDistance=7,desiredWidth=10,desiredHorizontal=.18,desiredVertical=0, aperture=3,desiredAperture=3;
  const look=new T.Vector3(), desiredLook=new T.Vector3(), orbitTarget=new T.Vector3();
  const pointer=new T.Vector2(), drift=new T.Vector2(), pointerDown=new T.Vector2();
  let touchId:number|null=null, lastTouch=0, selected=-1, cardExtent=0, lastCelebration=initial.celebration;
  function index(next:DiningSceneProps) {return next.seat && next.seat>=1 && next.seat<=10 ? Math.trunc(next.seat)-1 : -1;}
  function cameraPlan(snap=false) {
    const mobile=width<760, aspect=width/height;
    const wideScreen=clamp((aspect-1.05)/.65,0,1);
    const stage=props.stage;
    const above=stage==='seating'||stage==='seated';
    const seat=selected>=0?room.seats[selected]:undefined;
    const facing=seat?Math.atan2(seat.outward.x,seat.outward.z):.26;
    desiredYaw=stage==='sealed'?.37:stage==='invite'?.25:stage==='seated'&&seat?facing:.19;
    desiredRise=stage==='sealed'?.33:stage==='invite'?.51:stage==='seated'?.91:1.035;
    desiredDistance=stage==='sealed'?6.55:stage==='invite'?8.65:stage==='seated'?8.85:9.75;
    const worldWidth=stage==='sealed'?7.1:stage==='invite'?9.5:10.2;
    desiredWidth=mobile?(stage==='sealed'?5.15:stage==='invite'?8.1:8.85):worldWidth*(1.08+.24*wideScreen);
    // Leave space on the left for the letter and shift the stage into the top
    // of a portrait screen without moving objects out of their common scene.
    desiredHorizontal=mobile?0:.16+.04*wideScreen;
    desiredVertical=mobile?clamp(.29+.05*(1-aspect),.285,.335):-.015;
    if (!mobile && aspect<1.3) {desiredWidth*=.94;desiredHorizontal=.13;}
    desiredAperture=stage==='sealed'?5.3:above?1.2:3;
    desiredLook.set(0,stage==='sealed'?1.52:stage==='invite'?1.15:.84,stage==='sealed'?.12:0);
    if(stage==='seated'&&seat) {
      desiredLook.x=seat.cardPosition.x*.16;desiredLook.z=seat.cardPosition.z*.16;
    }
    if(stage==='preview'&&seat) {
      desiredYaw=facing;desiredRise=.36;desiredDistance=2.05;
      desiredLook.copy(seat.cardPosition);desiredLook.y+=.18;
      desiredWidth=mobile?1.58:2.85;
      desiredAperture=5.4;desiredHorizontal=mobile?0:.19;
      desiredVertical=mobile?.27:0;
    }
    if(snap || reduced.matches) {
      cameraYaw=desiredYaw;cameraRise=desiredRise;cameraDistance=desiredDistance;frameWidth=desiredWidth;
      horizontalOffset=desiredHorizontal;verticalOffset=desiredVertical;aperture=desiredAperture;look.copy(desiredLook);
    }
    dirty=true;
  }
  function adjustTargets() {
    ratio=Math.min(window.devicePixelRatio||1,budget,Math.sqrt((software?1250000:1880000)/(width*height)));
    ratio=Math.max(.43,ratio); renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
    post.size(Math.max(1,Math.floor(width*ratio)),Math.max(1,Math.floor(height*ratio)),software?.54:.85);
    renderer.shadowMap.needsUpdate=true;dirty=true;
  }
  function resize() {
    width=Math.max(1,Math.round(host.clientWidth));height=Math.max(1,Math.round(host.clientHeight));
    adjustTargets();cameraPlan(!ready);
  }
  function update(next:DiningSceneProps,force=false) {
    const old=props;props=next;const nextSeat=index(next);
    if(force||selected!==nextSeat||old.stage!==next.stage) {
      selected=nextSeat; cameraPlan(!ready);
      const seat=room.seats[selected];
      if(seat) {
        card.group.position.copy(seat.cardPosition).addScaledVector(seat.outward,-.07);
        card.group.position.x-=seat.outward.z*.11;card.group.position.z+=seat.outward.x*.11;
        card.group.rotation.y=seat.cardRotation;
      }
      renderer.shadowMap.needsUpdate=true;
    }
    if(force||old.name!==props.name||old.signature!==props.signature) card.write(props.name,props.signature);
    if(next.celebration!==lastCelebration) {
      lastCelebration=next.celebration;
      if(next.celebration>0&&next.stage==='seated') {
        const at=room.seats[selected]?.cardPosition.clone()??new T.Vector3(0,room.tableHeight,0);
        at.lerp(new T.Vector3(0,room.tableHeight+.65,0),.45);atmosphere.burst(at);
      }
    }
    dirty=true;
  }
  function pointerMove(e:PointerEvent) {
    if(reduced.matches) return;
    if(e.pointerType==='mouse') {
      pointer.set(clamp(e.clientX/width*2-1,-1,1),clamp(e.clientY/height*2-1,-1,1));
    } else if(e.pointerId===touchId) {
      pointer.set(clamp((e.clientX-pointerDown.x)/Math.max(100,width*.30),-1,1),
        clamp((e.clientY-pointerDown.y)/Math.max(100,height*.18),-1,1)); lastTouch=performance.now();
    }
  }
  function canPick(e:PointerEvent) {
    return Boolean(props.onSeatPick && (props.stage==='seating'||props.stage==='preview') &&
      !(e.target instanceof Element && e.target.closest('button,input,textarea,select,a,dialog,[role="dialog"],[role="button"],.workbench,.receipt,.letter,.preview-controls,.table-caption,.mast,footer')));
  }
  function down(e:PointerEvent) {
    pressed=canPick(e)?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
    if(e.pointerType==='mouse'||e.clientY>height*.42||
      (e.target instanceof Element && e.target.closest('button,input,textarea,select,a,[role="button"]')))return;
    touchId=e.pointerId;pointerDown.set(e.clientX,e.clientY);lastTouch=performance.now();
  }
  function up(e:PointerEvent) {
    if(e.pointerId===touchId){touchId=null;lastTouch=performance.now();}
    if(e.type==='pointerup'&&pressed?.id===e.pointerId&&canPick(e)&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)<=6) {
      const rect=host.getBoundingClientRect();
      hitNdc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
      raycaster.setFromCamera(hitNdc,camera);
      const hits=raycaster.intersectObjects(pickTargets,!chairBatches.length);
      const nearest=hits[0];if(nearest){
        let chair:T.Object3D|null=nearest.object;
        while(chair&&chair.parent!==room.root)chair=chair.parent;
        const index=nearest.instanceId??room.seats.findIndex(s=>s.group===chair);
        if(index>=0&&!props.occupiedSeats?.includes(index+1))props.onSeatPick?.(index+1);
      }
    }
    pressed=null;
  }
  function leave() {pointer.set(0,0);}
  function publishStats(now:number) {
    if(now-lastReport<1250) return;
    const fps=frames*1000/Math.max(1,now-lastReport);
    host.dataset.sceneFps=fps.toFixed(1);host.dataset.sceneDraws=String(renderer.info.render.calls);
    host.dataset.sceneTriangles=String(renderer.info.render.triangles);host.dataset.sceneRatio=ratio.toFixed(2);
    if(!reduced.matches&&now-lastQuality>5000&&ready) {
      const max=software?1.05:1.5;
      const change=fps<20&&budget>(software?.78:.62)?-.10:fps>48&&budget<max?.07:0;
      if(change) { budget=clamp(budget+change,software?.78:.62,max);adjustTargets(); }
      lastQuality=now;
    }
    frames=0;lastReport=now;
  }
  function frame(now:number) {
    if(dead||lost)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden) {lastFrame=0;lastReport=now;frames=0;return;}
    if(reduced.matches&&ready&&!dirty)return;
    const dt=lastFrame?Math.min(.38,(now-lastFrame)/1000):1/60;lastFrame=now;time+=dt;
    if(!lastReport){lastReport=lastQuality=now;}
    if(lastTouch&&touchId===null&&now-lastTouch>1300){pointer.set(0,0);lastTouch=0;}
    const ease=reduced.matches?1:1-Math.exp(-dt*2.35);
    const nearEase=reduced.matches?1:1-Math.exp(-dt*3.3);
    cameraYaw+=Math.atan2(Math.sin(desiredYaw-cameraYaw),Math.cos(desiredYaw-cameraYaw))*ease;
    cameraRise=T.MathUtils.lerp(cameraRise,desiredRise,ease); cameraDistance=T.MathUtils.lerp(cameraDistance,desiredDistance,ease);
    frameWidth=T.MathUtils.lerp(frameWidth,desiredWidth,ease);aperture=T.MathUtils.lerp(aperture,desiredAperture,ease);
    horizontalOffset=T.MathUtils.lerp(horizontalOffset,desiredHorizontal,ease);
    verticalOffset=T.MathUtils.lerp(verticalOffset,desiredVertical,ease);
    look.lerp(desiredLook,ease);drift.lerp(reduced.matches?pointer.set(0,0):pointer,nearEase);
    const yaw=cameraYaw+drift.x*(width<760?.11:.065), rise=cameraRise-drift.y*.028;
    camera.position.set(look.x+Math.sin(yaw)*Math.cos(rise)*cameraDistance,
      look.y+Math.sin(rise)*cameraDistance,look.z+Math.cos(yaw)*Math.cos(rise)*cameraDistance);
    orbitTarget.copy(look);camera.lookAt(orbitTarget);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(frameWidth*height/(2*cameraDistance*width)));
    camera.setViewOffset(width,height,-horizontalOffset*width,verticalOffset*height,width,height);
    let movingChair=false;
    room.seats.forEach((seat,i)=>{
      const isChosen=i===selected&&(props.stage==='seating'||props.stage==='preview'||props.stage==='seated');
      const to=isChosen?(props.stage==='seating'?.68:.41):0;
      const current=offsets[i];
      const offset=offsets[i]=T.MathUtils.lerp(current,to,nearEase);
      if(Math.abs(offset-current)>.0008){movingChair=true;}
      seat.group.position.copy(seat.home).addScaledVector(seat.outward,offset);
    });
    const showCard=selected>=0&&(props.stage==='seated'||props.stage==='seating'||props.stage==='preview');
    cardExtent=T.MathUtils.lerp(cardExtent,showCard?1:0,nearEase);
    card.group.visible=showCard&&cardExtent>.01;card.group.scale.setScalar(Math.max(.01,cardExtent));
    if(movingChair&&time-lastShadow>.16){renderer.shadowMap.needsUpdate=true;lastShadow=time;}
    atmosphere.tick(time,dt,reduced.matches,ratio);
    try {
      renderer.info.reset();
      const redraw=dirty||movingChair||camera.position.distanceToSquared(priorCamera)>.000035||
        look.distanceToSquared(priorFocus)>.000025||Math.abs(frameWidth-priorWidth)>.003||
        Math.abs(horizontalOffset-priorX)+Math.abs(verticalOffset-priorY)>.0003;
      const inMotion=Math.abs(frameWidth-desiredWidth)>.016||look.distanceToSquared(desiredLook)>.0006||
        Math.abs(Math.sin(cameraYaw-desiredYaw))>.006||Math.abs(cameraRise-desiredRise)>.008;
      post.draw(world,moving,cameraDistance,aperture,software,redraw,software&&inMotion?.54:1,atmosphere.lights);
      if(redraw){priorCamera.copy(camera.position);priorFocus.copy(look);priorWidth=frameWidth;priorX=horizontalOffset;priorY=verticalOffset;}
      frames++;dirty=false;publishStats(now);
      if(!ready) {ready=true;canvas.style.visibility='visible';onReady();}
    } catch {
      lost=true;canvas.style.visibility='hidden';onLost();
    }
  }
  function loss(event:Event){event.preventDefault();lost=true;cancelAnimationFrame(raf);canvas.style.visibility='hidden';onLost();}
  function restore(){if(!dead)onRestored();}
  function reducedChanged(){cameraPlan(reduced.matches);dirty=true;}
  const observer=new ResizeObserver(resize);observer.observe(host);
  window.addEventListener('pointermove',pointerMove,{passive:true});window.addEventListener('pointerdown',down,{passive:true});
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);window.addEventListener('blur',leave);
  reduced.addEventListener('change',reducedChanged);
  canvas.addEventListener('webglcontextlost',loss);canvas.addEventListener('webglcontextrestored',restore);
  canvas.style.visibility='hidden';resize();update(initial,true);cameraPlan(true);
  void document.fonts?.load('48px "Pinyon Script"').then(()=>{if(!dead){card.write(props.name,props.signature,true);dirty=true;}}).catch(()=>{});
  raf=requestAnimationFrame(frame);
  return {update,dispose(){
    dead=true;cancelAnimationFrame(raf);observer.disconnect();
    window.removeEventListener('pointermove',pointerMove);window.removeEventListener('pointerdown',down);
    window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);window.removeEventListener('blur',leave);
    reduced.removeEventListener('change',reducedChanged);
    canvas.removeEventListener('webglcontextlost',loss);canvas.removeEventListener('webglcontextrestored',restore);
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
    const release=(obj:T.Object3D)=>{
      if(obj instanceof T.InstancedMesh)obj.dispose();
      const mesh=obj as T.Mesh;
      if(mesh.geometry)geometries.add(mesh.geometry);
      if(mesh.material)(Array.isArray(mesh.material)?mesh.material:[mesh.material]).forEach(m=>materials.add(m));
    };world.traverse(release);moving.traverse(release);
    for(const material of materials){for(const value of Object.values(material)){if(value instanceof T.Texture)textures.add(value);}material.dispose();}
    for(const geometry of geometries)geometry.dispose();for(const texture of textures)texture.dispose();
    key.shadow.dispose();environment.dispose();post.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}
