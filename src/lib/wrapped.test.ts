import { describe, it, expect } from 'vitest';
import { canWrap, wrappedStats } from './wrapped';
import { initialCalendar } from './calendarBook';
import type { DayData } from '@/types';

const config = initialCalendar(2026);
const today = new Date(2026,11,29);
const day = (date: string): DayData => ({
  date, startTime:'07:30', endTime:'11:00', startTime2:'12:00', endTime2:'15:45',
  dayType:'presencial', dayStatus:'laboral', requestStatus:null,
});
const record = (...entries: DayData[]) => Object.fromEntries(entries.map(d => [d.date,d]));

describe('Wrapped', () => {
  it('unlocks on December 15, with previous years and leap days available', () => {
    expect(canWrap(2026,new Date(2026,11,14))).toBe(false);
    expect(canWrap(2026,new Date(2026,11,15))).toBe(true);
    expect(canWrap(2024,today)).toBe(true);
    expect(canWrap(2027,today)).toBe(false);
    expect(wrappedStats(initialCalendar(2024),{},today)).toMatchObject({provisional:false, total:0, count:0});
    expect(wrappedStats(initialCalendar(2024),{},today).cells).toHaveLength(366);
  });
  it('counts both shifts once, excluding permission hours, holidays, weekends and future dates', () => {
    const data = record(day('2026-01-01'),day('2026-12-26'),day('2026-12-30'),day('2027-01-04'),
      { ...day('2026-12-29'), absences:[{type:'assumpte_propi',hours:1,requestStatus:'pendent'}] });
    expect(wrappedStats(config,data,today).cells.filter(c => c.worked).map(c => c.date)).toEqual(["2026-12-29"]);
    expect(wrappedStats(config,data,today)).toMatchObject({
      provisional:true,total:435,count:1,earliest:'07:30',latest:'15:45',earlyDay:1,office:1,
    });
  });
  it('counts a manual week once in the year of its Friday without inventing timestamps', () => {
    const weekStart = '2026-12-28';
    const manualWeeklySummaries = { [weekStart]: {weekStart, workedHours:30, theoreticalHours:30} };
    const data = record(day(weekStart));
    const later = new Date(2028,0,1);
    expect(wrappedStats({...config,manualWeeklySummaries},data,later).total).toBe(0);
    expect(wrappedStats({...initialCalendar(2027),manualWeeklySummaries},data,later))
      .toMatchObject({total:1800,manual:1,count:0,earliest:''});
  });
  it('bridges weekends between approved vacation days and stops at pending leave', () => {
    const vacation = (date:string): DayData => ({...day(date),dayStatus:'vacances',requestStatus:'aprovat'});
    const data = record(vacation('2026-07-24'),vacation('2026-07-27'),
      {...vacation('2026-07-28'),requestStatus:'pendent'}, vacation('2026-07-29'));
    expect(wrappedStats(config,data,today)).toMatchObject({vacation:3,streak:4,breakDates:'24/07 – 27/07'});
  });
});
