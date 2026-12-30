import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SettingsDialog } from './SettingsDialog';
import { calendarView, initialCalendar } from '@/lib/calendarBook';
import { holidayComparison } from '@/lib/holidays2027';

const previous = ['01-01','01-06','04-03','04-06','05-01','05-25','06-24','08-15','09-11','09-24',
  '10-12','11-01','12-08','12-24','12-25','12-31'].map(date => '2026-' + date).concat('2027-01-01','2027-01-06');
const all = { barcelona:true, special:true, january:true };
const proposed = ['01-01','01-06','03-26','03-29','05-01','05-17','06-24','09-11','09-24',
  '10-12','11-01','12-06','12-08','12-24','12-25','12-31'].map(date => '2027-' + date).concat('2028-01-01','2028-01-06');
const config = calendarView({
  activeYear:2026, daysData:{},
  calendars:{2026:{...initialCalendar(2026),holidays:previous},2027:initialCalendar(2027)}
},2027);
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('matches movable holidays and preserves custom dates without duplicates', () => {
  const holidays = [...config.holidays,'2027-02-08'];
  const result = holidayComparison(previous,holidays,all);
  expect(result.rows).toContainEqual(expect.objectContaining({before:'2026-04-03',date:'2027-03-26'}));
  expect(result.rows).toContainEqual(expect.objectContaining({before:'2026-08-15',date:''}));
  expect(result.holidays).toEqual([...proposed,'2027-02-08'].sort());
  expect(result.added).toBe(8);
  expect(holidayComparison(previous,result.holidays,all).added).toBe(0);
  expect(holidayComparison([],[],{barcelona:false,special:false,january:false}).holidays).toHaveLength(12);
});

it('compares a prepared calendar and saves only after explicit approval', () => {
  const save = vi.fn(() => true);
  const close = vi.fn();
  render(<SettingsDialog open config={config} initialTab="holidays" onSave={save} onClose={close}/>);
  const compare = () => fireEvent.click(screen.getByText('Comparar festius del 2026 i el 2027'));
  compare();
  expect(screen.getByText('dv. 03/04')).toBeVisible();
  expect(screen.getByText('+ dv. 26/03')).toBeVisible();
  fireEvent.click(screen.getByText('Tornar'));
  expect(save).not.toHaveBeenCalled();
  compare();
  fireEvent.click(screen.getByText('Aplicar i desar'));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({calendarYear:2027,holidays:proposed}));
  expect(close).toHaveBeenCalledOnce();
  expect(config.adjacentCalendars[2026].holidays).toEqual(previous);
});

it('allows a new user to omit provisional dates and keeps local holidays opt-in', () => {
  const save = vi.fn(() => true);
  render(<SettingsDialog open config={initialCalendar(2027)} initialTab="holidays" onSave={save} onClose={vi.fn()}/>);
  fireEvent.click(screen.getByText('Revisar els festius del 2027'));
  expect(screen.getByLabelText(/Barcelona ·/)).not.toBeChecked();
  fireEvent.click(screen.getByLabelText(/provisionals/));
  fireEvent.click(screen.getByText('Aplicar i desar'));
  expect(save).toHaveBeenCalledWith(expect.objectContaining({holidays:[...config.holidays,'2027-03-26','2027-03-29'].sort()}));
});

it('does not show the proposal in 2026', () => {
  render(<SettingsDialog open config={initialCalendar(2026)} initialTab="holidays" onSave={vi.fn()} onClose={vi.fn()}/>);
  expect(screen.queryByText(/Comparar festius|Revisar els festius/)).toBeNull();
});
