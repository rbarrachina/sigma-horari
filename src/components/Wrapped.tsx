import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Download, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cardRows, duration, weekdays, wrappedStats, type WrappedStats } from '@/lib/wrapped';
import { MONTH_NAMES_CA } from '@/lib/constants';
import type { DayData, UserConfig } from '@/types';
import './wrapped.css';

const themes = [
  ['#201245','#dbff56','#9278ff'], ['#dfff59','#211341','#ff765c'],
  ['#241248','#74f5d1','#b193ff'], ['#ff875a','#251333','#ffe970'],
  ['#172f35','#f8ec74','#74f5d1'], ['#c5adff','#241144','#faff86'],
];
const legend = {
  presencial: ['Presencial', '#93afff'], teletreball: ['Teletreball', '#69f5cb'],
  vacances: ['Vacances', '#ffed68'], assumpte_propi: ['AP', '#d2a0ff'],
  flexibilitat: ['FX', '#ff825c'], altres: ['Altres', '#ff93c4'],
  off: ['Festius i caps de setmana', '#61567e'], empty: ['Sense detall', '#38285a'],
};
const style = (vars: Record<string, string | number>) => vars as CSSProperties;

function TimeCounter({ total }: { total: number }) {
  const [value, setValue] = useState(total);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = Math.min(1, Math.max(0, now - start) / 1100);
      setValue(Math.round(total * (1 - (1 - elapsed) ** 3)));
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [total]);
  return <><span aria-hidden="true">{duration(value)}</span><span className="sr-only">{duration(total)}</span></>;
}

function Dial({ time, petals = 24 }: { time?: string; petals?: number }) {
  const [h,m] = (time || '00:00').split(':').map(Number);
  return <svg className="wr-dial" viewBox="-200 -200 400 400" aria-hidden="true">
    <g className="wr-spin">
      {Array.from({ length: petals }, (_,i) => <ellipse key={i} cx="0" cy="-95" rx={petals > 16 ? 25 : 45} ry="98"
        transform={'rotate(' + i * 360 / petals + ') skewX(13)'} fill={i % 3 ? 'var(--pop)' : 'var(--ink)'} />)}
    </g>
    {time && <>
      <circle r="137" fill="var(--base)" stroke="var(--ink)" strokeWidth="6"/>
      {Array.from({ length: 60 }, (_,i) => <path key={i} d={i % 5 ? 'M0 -124v6' : 'M0 -124v16'}
        transform={'rotate(' + i * 6 + ')'} stroke="var(--ink)" strokeWidth={i % 5 ? 2 : 5}/>)}
      <g stroke="var(--ink)" strokeWidth="10" strokeLinecap="round">
        <path d="M0 0v-69" transform={'rotate(' + (h * 30 + m / 2) + ')'}/>
        <path d="M0 0v-100" transform={'rotate(' + m * 6 + ')'}/>
      </g>
      <circle r="10" fill="var(--pop)"/>
    </>}
  </svg>;
}

function Bars({ values, labels }: { values: number[]; labels: string[] }) {
  const high = Math.max(1, ...values);
  return <div className="wr-bars">{values.map((v,i) =>
    <div key={i} title={labels[i] + ' · ' + (values.length === 12 ? duration(v) : v)}>
      {values.length === 5 && <b>{v}</b>}
      <i style={{ height: Math.max(1, 76 * v / high) + '%', background: v === high ? 'var(--ink)' : 'var(--pop)', animationDelay: i * 55 + 'ms' }}/>
      {labels[i].slice(0, values.length === 12 ? 1 : 2)}
    </div>)}</div>;
}

function Mosaic({ stats }: { stats: WrappedStats }) {
  return <div className="wr-map">
    <div className="wr-months">{MONTH_NAMES_CA.map((name,i) => {
      const month = stats.cells.filter(cell => Number(cell.date.slice(5,7)) === i+1);
      return <div key={name}><b>{name.slice(0,3)}</b><div className="wr-cells">
        {month.map((cell,j) => {
          const [label,color] = legend[cell.kind as keyof typeof legend];
          return <i key={cell.date} title={cell.date + ' · ' + label}
            style={{ background: color, gridColumnStart: j === 0 ? cell.offset + 1 : undefined, animationDelay: (i * 31 + j) * 4 + 'ms' }}/>;
        })}
      </div></div>;
    })}</div>
    <div className="wr-key">{Object.values(legend).map(([label,color]) =>
      <span key={label}><i style={{ background: color }}/>{label}</span>)}</div>
  </div>;
}

function download(stats: WrappedStats, name: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const [base,ink,pop] = themes[0];
  ctx.fillStyle = base;
  ctx.fillRect(0,0,1080,1920);
  ctx.save();
  ctx.translate(902,205);
  for (let i=0; i<24; i++) {
    ctx.rotate(Math.PI / 12);
    ctx.beginPath();
    ctx.ellipse(0,185,48,184,0.28,0,2*Math.PI);
    ctx.fillStyle = i % 3 ? pop : ink;
    ctx.fill();
  }
  ctx.restore();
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
  const ratio = s.count ? Math.round(100*s.office/s.count) : 0;
  const noTimes = 'No hi ha jornades amb fitxatges complets.';
  const digits = (value: string) => <div className="wr-emblem"><Dial/><strong>{value}</strong></div>;
  return [
    ['El teu any en hores', String(s.year), name ? name + ', així ha anat el teu any.' : 'Un any de feina, explicat en dotze pantalles.', <Dial petals={14}/>],
    ['Temps registrat', <TimeCounter total={s.total}/>, s.count + ' jornades amb horari. ' + (s.manual
      ? 'El total inclou ' + s.manual + ' resums setmanals en lloc dels fitxatges d’aquelles setmanes.'
      : 'Hem sumat els torns registrats sense afegir-hi permisos.'), digits((s.total/1440).toLocaleString('ca-ES',{maximumFractionDigits:1}) + ' dies')],
    ['Casa o oficina?', s.count ? ratio + ' % presencial' : 'Sense horaris', s.count ?
      s.office + ' dies presencials i ' + s.remote + ' de teletreball segons l’horari configurat.' : noTimes,
      <div className="wr-ring" style={style({'--share':ratio+'%'})}><strong>{s.count}<small>jornades</small></strong></div>],
    ['La primera entrada', s.earliest || '—', s.count ? 'Has començat abans de les vuit en ' + s.earlyCount + ' ocasions.' : noTimes, <Dial time={s.earliest}/>],
    ['Abans de les vuit', s.earlyCount ? weekdays[s.earlyDay] : 'Cap matinada', s.earlyCount ?
      'És quan més has matinat, amb ' + s.early[s.earlyDay] + ' entrades abans de les 8. Quants cafès hi deu haver al darrere?' :
      s.count ? 'Totes les entrades registrades són a partir de les vuit.' : noTimes, <Bars values={s.early} labels={weekdays}/>],
    ['El teu rellotge intern', s.usual || '—', s.count ? 'Has entrat a aquesta hora ' + s.repetitions + (s.repetitions === 1 ? ' vegada.' : ' vegades.') : noTimes,
      <Dial time={s.usual} petals={12}/>],
    ['El mes amb més hores', s.total ? MONTH_NAMES_CA[s.busiest] : 'Sense hores', s.total ?
      duration(s.months[s.busiest]) + ' en un mes. La setmana amb més hores suma ' + duration(s.bestWeek) + '.' +
      (s.count ? ' Jornada més llarga, ' + duration(s.longest) + ' el ' + s.longestDate + '. Última sortida, ' + s.latest + '. Mitjana diària dels fitxatges, ' + duration(s.average) + '.' : '') : noTimes,
      <Bars values={s.months} labels={MONTH_NAMES_CA}/>],
    ['Vacances aprovades', s.vacation + (s.vacation === 1 ? ' dia' : ' dies'), s.vacation ?
      'El tram més llarg va del ' + s.breakDates.replace(' – ',' al ') + ', incloent-hi els festius i caps de setmana entremig.'
      : 'No hi ha vacances aprovades en aquest període.', digits(s.streak + (s.streak === 1 ? ' dia' : ' dies'))],
    ['Flexibilitat acumulada', duration(s.flex), 'Has demanat ' + duration(s.requested) + ' amb càrrec al ' + s.year + ', incloses les peticions pendents i les reserves de gener.',
      <div className="wr-battery"><div style={{height: Math.min(100,s.flex/15)+'%'}}/><b>{Math.round(s.flex/15)} %</b><small>del límit de 25 h</small></div>],
    ['El teu perfil', s.profile[0], s.profile[1], <Dial petals={9}/>],
    ['El calendari', s.cells.length + ' dies', 'Cada punt és un dia. Els permisos tenen prioritat sobre la modalitat prevista. Els dies amb només resum setmanal queden sense detall.', <Mosaic stats={s}/>],
    ['El teu resum', duration(s.total), 'La targeta inclou el nom i els totals. Només es desa al teu dispositiu.',
      <div className="wr-card">{cardRows(s).map(([label,value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}</div>],
  ] as const;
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
  const [label, title, copy, art] = slides[index];
  const last = index === slides.length - 1;
  const [base,ink,pop] = themes[index >= 10 ? 0 : index % themes.length];
  const next = () => setIndex(i => Math.min(i+1, slides.length-1));
  const previous = () => setIndex(i => Math.max(i-1,0));
  useEffect(() => {
    const changed = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange',changed);
    return () => document.removeEventListener('visibilitychange',changed);
  }, []);
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="wr" aria-describedby={undefined}
      style={style({'--base':base,'--ink':ink,'--pop':pop})}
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
          <div className="wr-label"><Sparkles size={18}/>{label}</div>
          <h2 className={index === 0 ? 'wr-year' : ''}>{title}</h2>
          <p>{copy}</p>
          {last && <button className="wr-download" onClick={() => download(stats,config.firstName)}><Download size={19}/>Descarregar PNG</button>}
        </section>
        <figure>{art}</figure>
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
