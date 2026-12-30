import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Pause, Play, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cardRows, duration, weekdays, wrappedStats, type WrappedStats } from '@/lib/wrapped';
import { MONTH_NAMES_CA } from '@/lib/constants';
import type { DayData, UserConfig } from '@/types';
import './wrapped.css';

import { drawPixel, word } from '@/lib/wrappedPixel';

function download(stats: WrappedStats, name: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ink='#ffdd83', pop='#76efd2';
  ctx.fillStyle='#15112f';
  ctx.fillRect(0,0,1080,1920);
  const scene=document.createElement('canvas');
  scene.width=320;
  scene.height=180;
  const art=scene.getContext('2d');
  if (art) {
    drawPixel(art,stats,11,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(scene,148,40,172,140,600,0,480,390);
  }
  function write(text: string, y: number, size: number, color: string, right = false, width = 900) {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px Arial, sans-serif';
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(text, right ? 990 : 90, y, width);
  }
  write('Σ   WRAPPED',135,52,ink);
  write(String(stats.year),342,174,'white',false,480);
  write(name || 'El meu any',555,70,'white',false,750);
  write(duration(stats.total),742,126,ink);
  write(stats.manual ? 'Hores registrades amb resums setmanals' : 'Hores registrades',813,39,'white');
  cardRows(stats).forEach(([label,value],i) => {
    const y = 970 + i * 124;
    ctx.fillStyle = '#58497c';
    ctx.fillRect(90,y-76,900,2);
    write(label,y,39,'white',false,570);
    write(value,y,46,ink,true,310);
  });
  write(stats.provisional ? 'Provisional · fins al ' + stats.until : 'El meu any en hores',1720,38,pop);
  write('Σ Horari',1840,53,ink);
  const a = document.createElement('a');
  a.download = 'Sigma-Wrapped-' + stats.year + '.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
}

function scenes(s: WrappedStats, name: string) {
  const percent = (n:number) => s.count ? Math.round(100*n/s.count)+' %' : '';
  const hours = (n:number) => Math.floor(n/60).toLocaleString('ca-ES')+' H';
  const noTimes = 'Sense jornades amb fitxatges complets.';
  const days = s.count + (s.count===1 ? ' jornada amb horari' : ' jornades amb horari');
  return [
    ['El teu any en hores',String(s.year),(name ? name+', ' : '')+'aquest any has registrat '+days+'.',''],
    ['Temps registrat',hours(s.total),duration(s.total)+' en total.',s.manual ?
      'Inclou '+s.manual+(s.manual===1?' resum setmanal.':' resums setmanals.') : 'El gràfic acumula les hores de cada mes, sense permisos.'],
    ['Casa o oficina?',percent(s.office),s.count ? s.office+(s.office===1?' dia presencial i ':' dies presencials i ')+s.remote+' de teletreball.' : noTimes,
      s.count ? 'Verd · presencial / Groc · teletreball segons l’horari previst.' : ''],
    ['La primera entrada',s.earliest,s.count ? 'Aquesta ha estat la teva entrada més matinera.' : noTimes,
      s.count ? s.earlyCount+(s.earlyCount===1?' entrada':' entrades')+' abans de les vuit.' : ''],
    ['Abans de les vuit',String(s.early[s.earlyDay]),s.earlyCount ? weekdays[s.earlyDay]+', el dia que més has matinat.' :
      s.count ? 'Cap entrada abans de les vuit.' : noTimes,
      s.count ? weekdays.map((d,i)=>d.slice(0,2)+' '+s.early[i]).join(' · ') : ''],
    ['El teu rellotge intern',s.usual,s.count ? 'Has començat a aquesta hora '+s.repetitions+(s.repetitions===1?' vegada.':' vegades.') : noTimes,''],
    ['El mes més intens',hours(s.months[s.busiest]),s.total ? MONTH_NAMES_CA[s.busiest]+' · '+duration(s.months[s.busiest]) : 'Sense hores registrades.',
      s.total ? 'Setmana rècord · '+duration(s.bestWeek)+(s.count ? '. Jornada més llarga · '+duration(s.longest)+' el '+s.longestDate+'. Mitjana · '+duration(s.average)+'. Última sortida · '+s.latest+'.' : '') : ''],
    ['Vacances aprovades',s.vacation+(s.vacation===1?' DIA':' DIES'),s.vacation ? 'Descans més llarg · '+s.streak+(s.streak===1?' dia':' dies seguits') : 'Sense vacances aprovades.',
      s.vacation ? s.breakDates+' · Inclou els festius i caps de setmana entremig.' : ''],
    ['Flexibilitat acumulada',Math.floor(s.flex/60)+':'+String(s.flex%60).padStart(2,'0'),duration(s.flex)+' acumulades de les 25 h.',
      duration(s.requested)+' demanades amb càrrec al '+s.year+', incloses les pendents i les reserves de gener.'],
    ['El teu perfil',percent(s.repetitions),s.profile[0]+'. '+s.profile[1],s.count ? s.repetitions+' de '+s.count+(s.count===1?' entrada':' entrades')+' a les '+s.usual+'.' : ''],
    ['El teu calendari',String(s.cells.length),'Cada fila és un mes, de gener a desembre.',days+' en verd. Els resums setmanals no tenen detall diari.'],
    ['Partida completada',String(s.year),duration(s.total)+' registrades.',s.vacation+(s.vacation===1?' dia':' dies')+' de vacances · '+duration(s.flex)+' de FX'],
  ] as const;
}

function PixelScene({stats,index,paused}:{stats:WrappedStats;index:number;paused:boolean}) {
  const sky = useRef<HTMLCanvasElement>(null);

  useEffect(() => {

    const ctx = sky.current?.getContext('2d');
    if (!ctx) return;
    let frame = 0;
    const paint = () => drawPixel(ctx, stats, index, frame++);
    paint();
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(paint,125);
    return () => window.clearInterval(timer);
  },[stats,index,paused]);
  return <canvas className="wr-sky" width="320" height="180" ref={sky} aria-hidden="true"/>;
}

interface Props {
  config: UserConfig;
  daysData: Record<string, DayData>;
  today: Date;
  onClose: () => void;
}

export function Wrapped({config, daysData, today, onClose}: Props) {
  const stats = useMemo(() => wrappedStats(config, daysData, today), [config, daysData, today]);
  const slides = useMemo(() => scenes(stats, config.firstName), [stats, config.firstName]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hidden, setHidden] = useState(document.hidden);
  const touch = useRef<number | null>(null);
  const [label, title, copy, detail] = slides[index];
  const last = index === slides.length - 1;
  const next = () => setIndex(i => Math.min(i+1, slides.length-1));
  const previous = () => setIndex(i => Math.max(i-1,0));
  useEffect(() => {
    const changed = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange',changed);
    return () => document.removeEventListener('visibilitychange',changed);
  }, []);
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="wr" aria-describedby={undefined}

      data-paused={paused || hidden}
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (touch.current === null) return;
        const delta = e.changedTouches[0].clientX - touch.current;
        if (delta < -60) next();
        if (delta > 60) previous();
        touch.current = null;
      }}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') next();
        if (e.key === 'ArrowLeft') previous();
        if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          setPaused(p => !p);
        }
      }}>
      <PixelScene stats={stats} index={index} paused={paused || hidden}/>
      <header>
        <DialogTitle>Σ Wrapped {stats.year}</DialogTitle>
        {stats.provisional && <span>Provisional · {stats.until}</span>}
      </header>
      <div className="wr-track" key={'track'+index} aria-hidden="true">
        {slides.map((_,i) => <div key={i}>{i <= index && <i className={index === i && !last ? 'wr-progress' : ''}
          onAnimationEnd={event => { if (event.animationName === 'wr-time' && !last) next(); }}/>}</div>)}
      </div>
      <main key={index} aria-live="polite">
        <section>
          <div className="wr-label">{label}</div>
          {title && <h2><canvas ref={canvas => { if (canvas) word(canvas,title); }} role="img" aria-label={title}/></h2>}
          <p>{copy}</p>
          {detail && <p className="wr-detail">{detail}</p>}
          {last && <button className="wr-download" onClick={() => download(stats,config.firstName)}><Download size={19}/>Descarregar PNG</button>}
        </section>

      </main>
      <footer>
        <span>{String(index+1).padStart(2,'0')} / {slides.length}</span>
        <button aria-label="Anterior" disabled={!index} onClick={previous}><ArrowLeft/></button>
        {last ? <button onClick={() => setIndex(0)}><RotateCcw size={19}/>Tornar a veure</button> :
          <><button aria-label={paused ? 'Reprendre' : 'Pausar'} onClick={() => setPaused(p => !p)}>{paused ? <Play/> : <Pause/>}</button>
          <button aria-label="Següent" onClick={next}><ArrowRight/></button></>}
      </footer>
    </DialogContent>
  </Dialog>;
}
