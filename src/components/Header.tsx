import { Button } from '@/components/ui/button';
import { Legend } from '@/components/Legend';
import { StatusSummary } from '@/components/Summary/StatusSummary';
import { BarChart3, Settings, Sparkles } from 'lucide-react';
import controlHorariLogo from '@/assets/control-horari-logo.svg';
import type { DayData, UserConfig } from '@/types';

interface HeaderProps {
  activeYear: number;
  years: number[];
  onYearChange: (year: number) => void;
  onPrepare?: () => void;
  onOpenDay: (date: Date) => void;
  onWrapped?: () => void;
  config: UserConfig;
  daysData: Record<string, DayData>;
  onConfigUpdate: (config: UserConfig) => void;
  onOpenCharts: () => void;
  onOpenSettings: () => void;
  displayedDate?: Date;
}

export function Header({ onWrapped, activeYear, years, onYearChange, onPrepare, onOpenDay, config, daysData, onConfigUpdate, onOpenCharts, onOpenSettings, displayedDate }: HeaderProps) {
  const userName = config.firstName 
    ? config.firstName
    : 'Usuari';

  return (
    <header className="bg-card border-b border-border lg:sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto] xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:gap-5">
          <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
            <img
              src={controlHorariLogo}
              alt="Control horari"
              className="h-12 w-auto shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground text-right leading-tight">
                <span className="block max-w-44 truncate" title={userName}>{userName}</span>
                <select aria-label="Any del calendari" value={config.calendarYear}
                  className="mt-1 max-w-full rounded-md border bg-background px-2 py-1 font-medium text-foreground"
                  onChange={event => event.target.value === 'create' ? onPrepare?.() : onYearChange(Number(event.target.value))}>
                  {years.map(year => <option key={year} value={year}>
                    {year}{year === activeYear ? ' · Actiu' : year > activeYear ? ' · Preparat' : ''}
                  </option>)}
                  {onPrepare && <option value="create">+ Crear {activeYear + 1}</option>}
                </select>
              </p>
            </div>
          </div>
          <div className="min-w-0 sm:col-span-2 xl:col-span-1">
            <StatusSummary
              config={config}
              daysData={daysData}
              variant="compact"
              onOpenDay={onOpenDay}
              onConfigUpdate={onConfigUpdate}
              displayedDate={displayedDate}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:col-start-2 sm:row-start-1 sm:justify-end xl:col-start-3 xl:flex-col">
            {onWrapped && <button className="wr-trigger" onClick={onWrapped}><Sparkles size={16}/>Wrapped {config.calendarYear}</button>}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={onOpenCharts}
                aria-label="Gràfics"
              >
                <BarChart3 className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={onOpenSettings}
                aria-label="Configuració"
              >
                <Settings className="w-4 h-4" />
              </Button>
              <Legend />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
