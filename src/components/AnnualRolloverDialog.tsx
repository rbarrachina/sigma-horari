import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { DayData, UserConfig } from '@/types';
import { createAnnualArchive, createNextYearConfig } from '@/lib/annualRollover';
import { exportAllData } from '@/lib/storage';

interface Props {
  open: boolean;
  config: UserConfig;
  daysData: Record<string, DayData>;
  today: Date;
  targetYear: number;
  prepared?: UserConfig;
  preparing: boolean;
  onCancel: () => void;
  onComplete: (config: UserConfig) => void;
}

const duration = (hours: number) => `${Math.floor(hours)} h${Math.round((hours % 1) * 60) ? ` ${Math.round((hours % 1) * 60)} min` : ''}`;

export function AnnualRolloverDialog({ open, config, daysData, today, preparing, prepared, targetYear, onCancel, onComplete }: Props) {
  const [backupDone, setBackupDone] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [vacationDays, setVacationDays] = useState(config.totalVacationDays);
  const initialAPMinutes = Math.round(config.totalAPHours * 60);
  const [apHours, setApHours] = useState(Math.floor(initialAPMinutes / 60));
  const [apMinutes, setApMinutes] = useState(initialAPMinutes % 60);
  const archive = createAnnualArchive(config, today, daysData);
  const defaults = prepared ?? config;
  const pending = Object.values(daysData).flatMap(day => (day.absences || []).filter(item =>
    (item.sourceYear ?? Number(day.date.slice(0, 4))) === config.calendarYear && item.requestStatus === 'pendent'));

  useEffect(() => {
    if (!open) return;
    setBackupDone(false);
    setStep(preparing ? 2 : 1);
    setVacationDays(defaults.totalVacationDays);
    const totalMinutes = Math.round(defaults.totalAPHours * 60);
    setApHours(Math.floor(totalMinutes / 60));
    setApMinutes(totalMinutes % 60);
  }, [open, defaults, preparing]);

  const downloadBackup = () => {
    try {
      startDownload();
    } catch (error) {
      window.alert("No s’ha pogut generar la còpia. " + String(error));
    }
  };

  const startDownload = () => {
    const blob = new Blob([JSON.stringify(exportAllData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `control-horari-${format(today, 'yyyy-MM-dd')}-abans-canvi-any.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setBackupDone(true);
  };

  const complete = () => {
    if (!preparing && !backupDone) return;
    const nextConfig = createNextYearConfig(config, targetYear, {
      totalVacationDays: vacationDays,
      totalAPHours: Math.min(500, apHours + apMinutes / 60),
    }, today, daysData);
    onComplete(nextConfig);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onCancel(); }}>
      <DialogContent aria-describedby={undefined} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{step === 1 ? `Tancar l’any ${config.calendarYear}` : `Preparar l’any ${targetYear}`}</DialogTitle>
        </DialogHeader>
        {step === 1 ? (
          <div className="space-y-5">
            <p className="text-sm text-muted-foreground">Abans de continuar, descarrega obligatòriament una còpia de les dades actuals.</p>
            {pending.length > 0 && <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-950">
              Tens {pending.length} sol·licituds pendents. Podràs gestionar-les després del canvi. Les hores d’AP i FX pendents ja estan descomptades.
            </p>}
            <Button className="w-full" variant={backupDone ? 'outline' : 'default'} onClick={downloadBackup}>
              <Download className="mr-2 h-4 w-4" />
              {backupDone ? 'Tornar a descarregar la còpia' : 'Descarregar còpia de seguretat'}
            </Button>
            <div className="space-y-3 rounded-lg border p-4 text-sm">
              <p><strong>Vacances:</strong> {archive.usedVacationDays} dies utilitzats de {archive.totalVacationDays} dies. No es traspassen.</p>
              <p><strong>AP:</strong> {duration(archive.usedAPHours)} demanades de {duration(archive.totalAPHours)}. Queden disponibles {duration(archive.transferredAPHours)}.</p>
              <p><strong>FX:</strong> {duration(archive.usedFlexHours)} demanades de {duration(archive.totalFlexHours)}. Queden disponibles {duration(archive.transferredFlexHours)}.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {preparing ? 'El ' + config.calendarYear + ' continuarà actiu. Al gener hauràs de descarregar la còpia abans d’activar el nou any.'
                : prepared ? 'Es conservaran les dades i la configuració que ja has preparat.' : 'Confirma els totals del nou any.'}
              {!prepared && ' Després revisa els períodes horaris i els festius locals i variables.'}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Nom</Label><Input value={config.firstName} disabled /></div>
              <div><Label>Any</Label><Input value={targetYear} disabled /></div>
              <div className="space-y-2">
                <Label>Dies de vacances totals</Label>
                <div className="flex items-center gap-2">
                  <Input aria-label="Dies de vacances" className="w-16 px-2 text-center" type="number" min={0} max={365} value={vacationDays} onChange={e => setVacationDays(Math.min(365, Math.max(0, Math.floor(Number(e.target.value) || 0))))} />
                  <span className="text-sm text-muted-foreground">dies</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Hores d’AP totals</Label>
                <div className="flex items-center gap-2">
                  <Input aria-label="Hores d’AP" className="w-16 px-2 text-center" type="number" min={0} max={500} step={1} value={apHours} onChange={e => setApHours(Math.min(500, Math.max(0, Math.floor(Number(e.target.value) || 0))))} />
                  <span className="text-sm text-muted-foreground">hores</span>
                  <Input aria-label="Minuts d’AP" className="w-16 px-2 text-center" type="number" min={0} max={59} step={1} disabled={apHours >= 500} value={apHours >= 500 ? 0 : apMinutes} onChange={e => setApMinutes(Math.min(59, Math.max(0, Math.floor(Number(e.target.value) || 0))))} />
                  <span className="text-sm text-muted-foreground">min</span>
                </div>
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          {step === 1 ? (
            <>
              <Button variant="outline" onClick={onCancel}>Ara no</Button>
              <Button onClick={() => setStep(2)} disabled={!backupDone}>Continuar</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={preparing ? onCancel : () => setStep(1)}>{preparing ? 'Cancel·lar' : 'Enrere'}</Button>
              <Button onClick={complete}>{preparing ? 'Crear ' + targetYear : 'Confirmar el canvi d’any'}</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
