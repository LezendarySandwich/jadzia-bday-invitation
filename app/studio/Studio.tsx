"use client";

import { useEffect, useRef, useState } from 'react';
import type { StudioRuntime } from './runtime';

export type StudioStage='sealed'|'opening'|'letter'|'sign'|'table'|'reply';
export interface StudioProps {
  stage:StudioStage;
  seat:number|null;
  occupiedSeats:number[];
  confirmedSeat?:number|null;
  wideView?:number;
  name:string;
  signature:number[][][];
  busy:boolean;
  onSeal:()=>void;
  onOpened:()=>void;
  onSeat:(n:number)=>void;
  onReady:(ready:boolean)=>void;
}

export default function Studio(props:StudioProps) {
  const host=useRef<HTMLDivElement>(null), label=useRef<HTMLDivElement>(null);
  const latest=useRef(props), runtime=useRef<StudioRuntime|null>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading');
  const [generation,setGeneration]=useState(0);
  useEffect(()=>{latest.current=props;runtime.current?.update(props);},[props]);
  useEffect(()=>{
    const node=host.current,tag=label.current;
    if(!node||!tag)return;
    let alive=true;
    setStatus('loading');
    const state=(ready:boolean)=>{
      if(!alive)return;
      setStatus(ready?'ready':'fallback');latest.current.onReady(ready);
    };
    void import('./runtime').then(({startStudio})=>{
      if(!alive)return;
      runtime.current=startStudio(node,tag,latest.current,state,()=>alive&&setGeneration(n=>n+1));
    }).catch(()=>state(false));
    return ()=>{
      alive=false;runtime.current?.dispose();runtime.current=null;
    };
  },[generation]);
  return <div ref={host} data-studio={status} data-stage={props.stage} aria-hidden="true"
    style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:props.stage==='sealed'||props.stage==='table'?'auto':'none'}}>
    <div ref={label} hidden data-studio-label="" style={{
      position:'absolute',left:0,top:0,pointerEvents:'none',zIndex:1,whiteSpace:'nowrap',
      font:'500 0.8rem/1.1 "DM Sans",sans-serif',letterSpacing:'.035em',color:'#fff0d5',
      border:'1px solid #b18c5b88',borderRadius:'999px',background:'#230f17ed',padding:'.48rem .72rem',
      boxShadow:'0 .2rem .9rem #10050d66'
    }}/>
  </div>;
}
