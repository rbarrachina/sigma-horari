import { useState } from 'react';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { holidayComparison } from '@/lib/holidays2027';

interface Props {
  previous?: string[];
  current: string[];
  valid: boolean;
  onApply: (holidays: string[]) => boolean;
}

const shortDate = (date: string) => {
  if (!date) return '—';
  const day = ['dg.', 'dl.', 'dt.', 'dc.', 'dj.', 'dv.', 'ds.'][parseISO(date).getDay()];
  return day + ' ' + date.slice(8) + '/' + date.slice(5,7);
};

export function HolidayComparison({ previous, current, valid, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const configured = (date: string) => previous?.includes('2026-' + date) || current.includes('2027-' + date);
  const [barcelona, setBarcelona] = useState(configured('05-25') && configured('09-24'));
  const [special, setSpecial] = useState(configured('12-24') && configured('12-31'));
  const [january, setJanuary] = useState(true);
  const { rows, holidays, added } = holidayComparison(previous ?? [], current, { barcelona, special, january });
  const count = holidays.filter(date => date.startsWith('2027-')).length;
  const tooMany = holidays.length > 100;
  const table = (next: boolean) => {
    const items = rows.filter(row => row.january === next);
    if (!items.length) return null;
    return <table className="w-full text-left text-xs sm:text-sm tabular-nums">
      <caption className="text-left font-semibold pb-1">{next ? 'Gener següent · previsió' : 'Festius de l’any'}</caption>
      <thead className="text-muted-foreground"><tr>
        <th className="py-2">Festivitat</th>
        {previous && <th className="text-right">{next ? 2027 : 2026}</th>}
        <th className="text-right">{next ? 2028 : 2027}</th>
      </tr></thead>
      <tbody>{items.map(row => {
        const addedDate = row.date && !row.saved;
        return <tr key={row.before || row.date} className="border-t">
          <td className="py-1.5 pr-1">{row.name}</td>
          {previous && <td className="text-right whitespace-nowrap text-muted-foreground">{shortDate(row.before)}</td>}
          <td className={'text-right whitespace-nowrap pl-2 ' + (addedDate ? 'text-primary font-bold' : '')}>
            {addedDate && '+ '}{shortDate(row.date)}
          </td>
        </tr>;
      })}</tbody>
    </table>;
  };

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <button type="button" className="flex items-center gap-3 w-full rounded-lg border border-primary/30 bg-primary/5 p-3 text-left hover:bg-primary/10">
        <CalendarDays className="shrink-0 text-primary" />
        <span className="flex-1 text-sm">
          <strong className="block">{previous ? 'Comparar festius del 2026 i el 2027' : 'Revisar els festius del 2027'}</strong>
          Calendari de Catalunya i previsió del gener del 2028
        </span>
        <ChevronRight className="shrink-0" />
      </button>
    </DialogTrigger>
    <DialogContent className="sm:max-w-xl max-h-[92dvh] flex flex-col gap-3 p-4 sm:p-6">
      <DialogHeader className="pr-5 text-left">
        <DialogTitle>Festius del 2027</DialogTitle>
        <DialogDescription>
          {previous ? 'Compara el teu 2026 amb la proposta. ' : 'No hi ha cap calendari del 2026 per comparar. '}
          El signe + indica les dates que s’afegiran. Es conserven totes les dates que ja tens.
        </DialogDescription>
      </DialogHeader>
      <div className="overflow-y-auto min-h-0 space-y-4 pr-2">
        <fieldset className="rounded-lg bg-muted/60 p-3 text-sm space-y-2">
          <legend className="sr-only">Opcions de la proposta</legend>
          <p className="font-semibold">12 festius generals de Catalunya</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={barcelona} onChange={e => setBarcelona(e.target.checked)}/>Barcelona · 17 de maig i 24 de setembre</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={special} onChange={e => setSpecial(e.target.checked)}/>24 i 31 de desembre, si et corresponen</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={january} onChange={e => setJanuary(e.target.checked)}/>1 i 6 de gener del 2028 · provisionals</label>
        </fieldset>
        {table(false)}
        {table(true)}
        <p className="text-xs text-muted-foreground">A l’Aran, substitueix el 29 de març pel 17 de juny. Si treballes fora de Barcelona, revisa els festius locals del teu municipi.</p>
      </div>
      <div className="border-t pt-3 space-y-2 text-sm">
        <p aria-live="polite">{count} festius el 2027 · {holidays.length-count} el gener del 2028 · <b>{added ? '+' + added : 'Tot inclòs'}</b></p>
        {!valid || tooMany ? <p role="alert">{tooMany ? 'Se supera el límit de 100 festius.' : 'Completa els períodes horaris abans de desar.'}</p> :
          added > 0 && <p className="text-xs text-muted-foreground">També es desaran els altres canvis pendents de Configuració.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Tornar</Button>
          <Button disabled={!valid || tooMany || !added} onClick={() => {
            if (onApply(holidays)) setOpen(false);
          }}>Aplicar i desar</Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
