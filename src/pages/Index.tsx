import { useEffect, useState } from 'react';
import { Wrapped } from '@/components/Wrapped';
import { canWrap } from '@/lib/wrapped';
import { Header } from '@/components/Header';
import { CalendarGrid } from '@/components/Calendar/CalendarGrid';
import { SettingsDialog, type SettingsTab } from '@/components/Settings/SettingsDialog';
import { ChartsDialog } from '@/components/ChartsDialog';
import { useTimeTracking } from '@/hooks/useTimeTracking';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { APP_INFO, RELEASE_NOTES } from '@/lib/constants';
import {
  getLastBackupReminderYear,
  getLastSeenVersion,
  getOnboardingStep,
  hasStoredUserConfig,
  saveBackupReminderShown,
  saveLastSeenVersion,
  saveOnboardingStep,
} from '@/lib/storage';
import { isAnnualBackupReminderDue } from '@/lib/backupReminder';
import { Download } from 'lucide-react';
import { AnnualRolloverDialog } from '@/components/AnnualRolloverDialog';
import { getAppDate, getSimulatedDate } from '@/lib/appDate';
import { isAnnualRolloverDue } from '@/lib/annualRollover';
import { shouldShowReleaseNotes } from '@/lib/releaseNotes';

const Index = () => {
  const { config, daysData, book, selectYear, updateConfig, updateDayData, applyAnnualRollover, saveManualWeeklySummary } = useTimeTracking();
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [chartsOpen, setChartsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [showReleaseNotes, setShowReleaseNotes] = useState(false);
  const [showBackupReminder, setShowBackupReminder] = useState(false);
  const [pendingBackupReminderYear, setPendingBackupReminderYear] = useState<number | null>(null);
  const [startupChecked, setStartupChecked] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('personal');
  const [showAnnualRollover, setShowAnnualRollover] = useState(false);
  const [displayedDate, setDisplayedDate] = useState<Date>(getAppDate());

  const [today, setToday] = useState(getAppDate);
  const [preparing, setPreparing] = useState(false);
  const [requestedDate, setRequestedDate] = useState<Date | null>(null);
  const active = book.calendars[book.activeYear];
  const due = isAnnualRolloverDue(active, today);
  const targetYear = preparing ? book.activeYear + 1 : today.getFullYear();
  const canPrepare = today.getMonth() === 11 && today.getFullYear() === book.activeYear
    && !book.calendars[book.activeYear + 1];
  useEffect(() => {
    const refresh = () => setToday(previous => {
      const now = getAppDate();
      return now.toDateString() === previous.toDateString() ? previous : now;
    });
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const showWrapped = !onboardingStep && canWrap(config.calendarYear, today);
  const simulatedDate = getSimulatedDate();
  const isOnboarding = onboardingStep > 0;

  useEffect(() => {
    const storedStep = getOnboardingStep();
    const initialSetup = !hasStoredUserConfig() || storedStep > 0;

    let nextStep = storedStep;
    if (!hasStoredUserConfig() && storedStep === 0) {
      nextStep = 1;
      saveOnboardingStep(nextStep);
    }
    setOnboardingStep(nextStep);
    if (nextStep > 0) {
      setSettingsOpen(true);
    }

    const lastSeenVersion = getLastSeenVersion();
    if (initialSetup) {
      saveLastSeenVersion(APP_INFO.version);
    } else if (shouldShowReleaseNotes(lastSeenVersion, APP_INFO.version, initialSetup)) {
      setShowReleaseNotes(true);
    }
    const now = getAppDate();
    if (!initialSetup && isAnnualBackupReminderDue(now, getLastBackupReminderYear())) {
      setPendingBackupReminderYear(now.getFullYear());
    }
    setStartupChecked(true);
    if (!initialSetup && due) {
      setPreparing(false);
      setShowAnnualRollover(true);
    }
  }, [due]);

  useEffect(() => {
    if (onboardingStep > 0) {
      setSettingsOpen(true);
    }
  }, [onboardingStep]);

  useEffect(() => {
    if (
      !startupChecked
      || pendingBackupReminderYear === null
      || onboardingStep > 0
      || settingsOpen
      || showReleaseNotes
      || showBackupReminder
    ) {
      return;
    }

    saveBackupReminderShown(pendingBackupReminderYear);
    setPendingBackupReminderYear(null);
    setShowBackupReminder(true);
  }, [
    onboardingStep,
    pendingBackupReminderYear,
    settingsOpen,
    showBackupReminder,
    showReleaseNotes,
    startupChecked,
  ]);

  const handleOnboardingStepChange = (step: number) => {
    setOnboardingStep(step);
    saveOnboardingStep(step);
    if (step === 0) {
      setSettingsOpen(false);
    }
  };

  const handleCloseSettings = () => {
    if (isOnboarding) {
      return;
    }
    setSettingsOpen(false);
  };

  const handleCloseReleaseNotes = () => {
    setShowReleaseNotes(false);
    saveLastSeenVersion(APP_INFO.version);
  };

  const handleOpenBackupSettings = () => {
    setShowBackupReminder(false);
    setSettingsInitialTab('data');
    setSettingsOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {simulatedDate && (
        <div className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-950">
          Mode de proves — data simulada: {simulatedDate}
        </div>
      )}
      {wrappedOpen && <Wrapped today={today} config={config} daysData={daysData} onClose={() => setWrappedOpen(false)} />}
      <Header
        onWrapped={showWrapped ? () => setWrappedOpen(true) : undefined}
        activeYear={book.activeYear}
        years={Object.keys(book.calendars).map(Number)}
        onYearChange={selectYear}
        onOpenDay={date => {
          selectYear(date.getFullYear());
          setRequestedDate(date);
        }}
        onPrepare={canPrepare && !isOnboarding ? () => {
          setPreparing(true);
          setShowAnnualRollover(true);
        } : undefined}
        config={config}
        daysData={daysData}
        onConfigUpdate={updateConfig}
        onOpenCharts={() => setChartsOpen(true)}
        onOpenSettings={() => {
          setSettingsInitialTab('personal');
          setSettingsOpen(true);
        }}
        displayedDate={displayedDate}
      />
      
      <main className="container mx-auto px-4 py-6 space-y-6">
        {due && !isOnboarding && (
          <Button onClick={() => { setPreparing(false); setShowAnnualRollover(true); }}>
            Completar el canvi al {today.getFullYear()}
          </Button>
        )}
        {config.calendarYear !== book.activeYear && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted px-4 py-2 text-sm">
            {config.calendarYear < book.activeYear ? 'Estàs consultant un any anterior' : 'Estàs preparant el calendari'} · {config.calendarYear}
            <Button size="sm" variant="outline" onClick={() => selectYear(book.activeYear)}>Tornar al {book.activeYear}</Button>
          </div>
        )}
        {isOnboarding ? (
          <div className="rounded-lg border border-dashed border-muted-foreground/40 bg-muted/30 p-8 text-center text-muted-foreground">
            <h2 className="text-lg font-semibold text-foreground">Completa la configuració inicial</h2>
            <p className="mt-2 text-sm">
              Revisa i desa les pestanyes Personal, Horari i Festius per començar a fer servir el calendari.
            </p>
          </div>
        ) : (
          <CalendarGrid
            key={config.calendarYear}
            requestedDate={requestedDate}
            onRequestedDateHandled={() => setRequestedDate(null)}
            onNextYear={book.calendars[config.calendarYear + 1] ? () => selectYear(config.calendarYear + 1) : undefined}
            daysData={daysData}
            config={config}
            onDayUpdate={updateDayData}
            onDisplayedDateChange={setDisplayedDate}
            onManualWeeklySummarySave={saveManualWeeklySummary}
          />
        )}
        
      </main>

      <Dialog open={showReleaseNotes} onOpenChange={(open) => (!open ? handleCloseReleaseNotes() : null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Versió {APP_INFO.version}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Millores:</p>
            <ul className="list-disc pl-5 space-y-1">
              {(RELEASE_NOTES[APP_INFO.version] || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={handleCloseReleaseNotes}>Tancar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showBackupReminder}
        onOpenChange={(open) => (!open ? setShowBackupReminder(false) : null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Fes una còpia abans de vacances</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              Et recomanem descarregar una còpia de seguretat de les dades abans de marxar
              de vacances.
            </p>
            <p>
              Obtindràs un fitxer JSON que podràs tornar a importar des de la pestanya
              Dades si mai el necessites.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBackupReminder(false)}>
              Ara no
            </Button>
            <Button onClick={handleOpenBackupSettings}>
              <Download className="mr-2 h-4 w-4" />
              Fer còpia de seguretat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SettingsDialog
        open={settingsOpen}
        config={config}
        onClose={handleCloseSettings}
        onSave={updateConfig}
        onboardingStep={onboardingStep}
        onOnboardingStepChange={handleOnboardingStepChange}
        initialTab={settingsInitialTab}
      />

      <ChartsDialog
        onWrapped={showWrapped ? () => { setChartsOpen(false); setWrappedOpen(true); } : undefined}
        open={chartsOpen}
        config={config}
        daysData={daysData}
        onClose={() => setChartsOpen(false)}
      />

      <AnnualRolloverDialog
        open={showAnnualRollover && !showReleaseNotes && !settingsOpen && !showBackupReminder}
        config={active}
        targetYear={targetYear}
        prepared={book.calendars[targetYear]}
        preparing={preparing}
        daysData={daysData}
        today={today}
        onCancel={() => setShowAnnualRollover(false)}
        onComplete={nextConfig => {
          if (!applyAnnualRollover(nextConfig, !preparing)) return;
          setShowAnnualRollover(false);
          if (book.calendars[targetYear]) return;
          setSettingsInitialTab('schedule');
          setSettingsOpen(true);
        }}
      />
    </div>
  );
};

export default Index;
