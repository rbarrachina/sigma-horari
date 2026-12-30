import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Index from './Index';
import { saveBook, loadBook, resetAllData, saveBackupReminderShown, saveLastSeenVersion } from '@/lib/storage';
import { initialCalendar } from '@/lib/calendarBook';
import { APP_INFO } from '@/lib/constants';

beforeEach(() => {
  vi.stubGlobal('localStorage', document.body.appendChild(document.createElement('iframe')).contentWindow.localStorage);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  resetAllData();
  localStorage.setItem('control-horari-config', JSON.stringify({ ...initialCalendar(2026), totalAPHours: 120 }));
  saveLastSeenVersion(APP_INFO.version);
  saveBackupReminderShown(2026);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  history.replaceState(null, '', '/');
});

it('prepares in December and requires backup in January even after preparation', () => {
  history.replaceState(null, '', '/?data-prova=2026-12-29');
  const app = render(<Index />);
  fireEvent.change(screen.getByLabelText('Any del calendari'), { target: { value: 'create' } });
  expect(screen.getByLabelText('Hores d’AP')).toHaveValue(120);
  fireEvent.change(screen.getByLabelText('Dies de vacances'), { target: { value: '27' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crear 2027' }));
  expect(loadBook().activeYear).toBe(2026);
  expect(loadBook().calendars[2027].totalVacationDays).toBe(27);
  app.unmount();
  history.replaceState(null, '', '/?data-prova=2027-01-01');
  render(<Index />);
  expect(screen.getByText('Continuar')).toBeDisabled();
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  fireEvent.click(screen.getByText('Descarregar còpia de seguretat'));
  expect(click).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('Continuar'));
  expect(screen.getByLabelText('Dies de vacances')).toHaveValue(27);
  fireEvent.click(screen.getByText('Confirmar el canvi d’any'));
  expect(loadBook().activeYear).toBe(2027);
  fireEvent.change(screen.getByLabelText('Any del calendari'), { target: { value: '2026' } });
  expect(screen.getByText('Tornar al 2027')).toBeVisible();
  expect(screen.queryByText('Tancar l’any 2026')).toBeNull();
});

it('does not offer early preparation in November', () => {
  history.replaceState(null, '', '/?data-prova=2026-11-30');
  render(<Index />);
  expect(screen.queryByText('+ Crear 2027')).toBeNull();
});

it('opens a pending December request from January and confirms historical edits', () => {
  history.replaceState(null, '', '/?data-prova=2027-01-08');
  const date = '2026-12-14';
  localStorage.setItem('control-horari-days', JSON.stringify({
    [date]: { date, absences: [{ type: 'assumpte_propi', hours: 2, requestStatus: 'pendent' }] }
  }));
  const book = loadBook();
  saveBook({ ...book, activeYear: 2027, calendars: { ...book.calendars, 2027: initialCalendar(2027) } });
  render(<Index />);
  fireEvent.click(screen.getByText('Romanent 2026'));
  fireEvent.click(screen.getByText(/14\/12\/2026/));
  fireEvent.click(screen.getByLabelText('Aprovat'));
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(screen.getByRole('button', { name: 'Desar' }));
  expect(confirm).toHaveBeenCalledOnce();
  expect(loadBook().daysData[date].absences[0].requestStatus).toBe('aprovat');
  expect(loadBook().calendars[2026].usedAPHours).toBe(2);
});

it('plays the twelve Wrapped screens, pauses, downloads a vertical card and replays', () => {
  history.replaceState(null, '', '/?data-prova=2026-12-29');
  const paint = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({
    fillRect:paint, save:vi.fn(), restore:vi.fn(), translate:vi.fn()
  } as unknown as CanvasRenderingContext2D);
  render(<Index />);
  fireEvent.click(screen.getByText('Wrapped 2026'));
  expect(paint).toHaveBeenCalled();
  expect(screen.getByText('Provisional · 29/12')).toBeVisible();
  fireEvent.click(screen.getByLabelText('Pausar'));
  expect(screen.getByLabelText('Reprendre')).toBeVisible();
  fireEvent.keyDown(screen.getByRole('dialog'), {key:'ArrowRight'});
  expect(screen.getByText('Temps registrat')).toBeVisible();
  fireEvent.click(screen.getByLabelText('Anterior'));
  for (let i=0;i<11;i++) fireEvent.click(screen.getByLabelText('Següent'));
  const ctx = {fillText:vi.fn(),fillRect:vi.fn(),save:vi.fn(),restore:vi.fn(),translate:vi.fn(),
    drawImage:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype,'toDataURL').mockImplementation(function() {
    expect([this.width,this.height]).toEqual([1080,1920]);
    return 'data:image/png;base64,';
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function() {
    expect(this.download).toBe('Sigma-Wrapped-2026.png');
  });
  fireEvent.click(screen.getByText('Descarregar PNG'));
  expect(click).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('Tornar a veure'));
  expect(screen.getByText('01 / 12')).toBeVisible();
});
