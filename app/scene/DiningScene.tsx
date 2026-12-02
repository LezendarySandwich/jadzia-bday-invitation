'use client';

import { useEffect, useRef, useState } from 'react';
import type { SceneController } from './render/createScene';
import styles from './render/scene.module.css';

export type Ink = number[][][];
export type DiningSceneProps = {
  stage: 'sealed' | 'invite' | 'seating' | 'preview' | 'seated';
  seat: number | null;
  name: string;
  signature: Ink;
  celebration: number;
  onSeatPick?: (seat: number) => void;
  occupiedSeats?: number[];
};

export default function DiningScene(props: DiningSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<SceneController | null>(null);
  const latest = useRef(props);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    latest.current = props;
    controller.current?.update(props);
  }, [props]);

  useEffect(() => {
    let active = true;
    const element = host.current;
    if (!element) return;
    setStatus('loading');
    void import('./render/createScene').then(({ createScene }) => {
      if (!active) return;
      controller.current = createScene(element, latest.current, () => active && setStatus('ready'),
        () => active && setStatus('fallback'), () => active && setGeneration(n => n + 1));
    }).catch(() => active && setStatus('fallback'));
    return () => {
      active = false;
      controller.current?.dispose();
      controller.current = null;
    };
  }, [generation]);

  return <div ref={host} className={styles.host} data-dining-scene={status} aria-hidden="true">
    <div className={styles.wash} />
    {status === 'fallback' && <div className={styles.fallback}>
      <div className={styles.linen}>
        {[0,1,2,3,4,5,6,7,8,9].map(i => {
          const a = i * Math.PI / 5;
          return <i key={i} className={styles.plate} style={{
            left: (50 + 37 * Math.sin(a)) + '%', top: (50 + 38 * Math.cos(a)) + '%'
          }} />;
        })}
        {props.stage==='preview' && <div className={styles.fallbackCard}>
          {props.signature.some(stroke=>stroke.length>0) ? <svg viewBox="0 0 500 110" aria-hidden="true">
            {props.signature.map((stroke,i)=>stroke.length===1
              ? <circle key={i} cx={stroke[0][0]*500} cy={stroke[0][1]*110} r="2" fill="currentColor"/>
              : <polyline key={i} points={stroke.map(p=>p[0]*500+','+p[1]*110).join(' ')} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>)}
          </svg> : props.name.trim()||'Your place'}
        </div>}
        <span className={styles.candles}>✦ &nbsp; ✦ &nbsp; ✦</span>
      </div>
    </div>}
  </div>;
}
