import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addCalendar, calendarView, initialCalendar, reconcile } from './calendarBook';
import { exportAllData, importAllData, loadBook, resetAllData, saveBook } from './storage';
import { isCarryoverSelectable } from './annualRollover';
import { calculateWeeklySummary } from './timeCalculations';
import { validateExportData } from './validation';

const config = { ...initialCalendar(2026), flexibilityHours: 12, totalAPHours: 120 };
const pending = (date: string) => ({
  date, dayStatus: 'assumpte_propi', requestStatus: 'pendent', apHours: 3,
  absences: [{ type: 'assumpte_propi', hours: 3, requestStatus: 'pendent' },
    { type: 'flexibilitat', hours: 1, requestStatus: 'pendent' }],
});
const jan = '2027-01-07';
const dec = '2026-12-14';
const daysData = { [dec]: pending(dec), [jan]: pending(jan) };
beforeEach(() => {
  const frame = document.body.appendChild(document.createElement("iframe"));
  vi.stubGlobal("localStorage", frame.contentWindow.localStorage);
  localStorage.clear();
  resetAllData();
  localStorage.setItem('control-horari-config', JSON.stringify(config));
  localStorage.setItem('control-horari-days', JSON.stringify(daysData));
});

describe('multi-year calendars', () => {
  it('migrates once, preserves the original and activates the prepared calendar without overwriting it', () => {
    const original = loadBook();
    expect(loadBook()).toEqual(original);
    expect(localStorage.getItem('control-horari-days')).toBe(JSON.stringify(daysData));
    const prepared = addCalendar(original, { ...initialCalendar(2027), otherNotes: 'Planificació' }, false);
    expect(prepared.activeYear).toBe(2026);
    expect(prepared.calendars[2026].usedAPHours).toBe(6);
    expect(prepared.calendars[2027].usedAPHours).toBe(0);
    saveBook(prepared);
    const active = addCalendar(loadBook(), initialCalendar(2027), true);
    expect(active.calendars[2027].otherNotes).toBe('Planificació');
    saveBook(active);
    const backup = JSON.parse(JSON.stringify(exportAllData()));
    resetAllData();
    expect(importAllData(backup)).toBe(true);
    expect(loadBook()).toEqual(active);
  });

  it('releases pending hours and moves charges between years without double counting', () => {
    const book = addCalendar(loadBook(), initialCalendar(2027), true);
    const balance = () => calendarView(reconcile(book), 2027).annualArchives[0];
    expect(balance()).toMatchObject({ remainingAPHours: 114, remainingFlexHours: 10 });
    book.daysData[dec].absences[0].requestStatus = 'aprovat';
    expect(balance().remainingAPHours).toBe(114);
    delete book.daysData[dec];
    expect(balance()).toMatchObject({ remainingAPHours: 117, remainingFlexHours: 11 });
    for (const item of book.daysData[jan].absences) delete item.sourceYear;
    expect(balance()).toMatchObject({ remainingAPHours: 120, remainingFlexHours: 12 });
    expect(reconcile(book).calendars[2027]).toMatchObject({ usedAPHours: 3, usedFlexHours: 1 });
  });

  it('keeps the previous data when the manifest write fails', () => {
    const book = loadBook();
    const write = Object.getPrototypeOf(localStorage).setItem;
    const spy = vi.spyOn(Object.getPrototypeOf(localStorage), 'setItem').mockImplementation(function(key, value) {
      if (key === 'control-horari-v2') throw new Error('quota');
      write.call(this, key, value);
    });
    expect(() => saveBook({ ...book, daysData: { [jan]: book.daysData[jan] } })).toThrow('quota');
    spy.mockRestore();
    expect(loadBook()).toEqual(book);
  });

  it('accepts 1.8 downloads and rejects invalid active years', () => {
    loadBook();
    expect(importAllData({ config, daysData, version: '1.8', exportDate: '2026-12-29' })).toBe(true);
    expect(() => validateExportData({ ...exportAllData(), activeYear: 2030 })).toThrow();
  });

  it('allows exceptional AP but not FX in late January', () => {
    expect(isCarryoverSelectable(2026, new Date(2027, 0, 31), 'assumpte_propi')).toBe(true);
    expect(isCarryoverSelectable(2026, new Date(2027, 0, 16), 'flexibilitat')).toBe(false);
    expect(isCarryoverSelectable(2026, new Date(2027, 1, 1), 'assumpte_propi')).toBe(false);
  });
});

it('applies each year’s holidays and hours to the same transition week', () => {
  const book = addCalendar(loadBook(), initialCalendar(2027), true);
  book.calendars[2026].holidays.push('2026-12-29');
  const monday = new Date(2026, 11, 28);
  for (const year of [2026, 2027]) {
    expect(calculateWeeklySummary(monday, {}, calendarView(book, year)).theoreticalHours).toBe(21);
  }
});
