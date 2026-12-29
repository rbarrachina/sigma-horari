import { format, startOfWeek } from 'date-fns';
import type { DayData, UserConfig } from '@/types';
import { getDayAbsences } from './absences';
import { createAnnualArchive, createNextYearConfig, markJanuaryCarryovers } from './annualRollover';
import { DEFAULT_USER_CONFIG } from './constants';

export interface CalendarBook {
  activeYear: number;
  calendars: Record<number, UserConfig>;
  daysData: Record<string, DayData>;
}

export function initialCalendar(year: number): UserConfig {
  const config = createNextYearConfig(DEFAULT_USER_CONFIG, year, DEFAULT_USER_CONFIG, new Date());
  return { ...config, annualArchives: [] };
}

export function fromLegacy(config: UserConfig, days: CalendarBook['daysData']): CalendarBook {
  const year = config.calendarYear;
  return { activeYear: year, calendars: { [year]: config }, daysData: markJanuaryCarryovers(days, year) };
}

// A day's date determines attendance. Each absence independently selects its allowance.
export function usage(days: CalendarBook['daysData'], year: number) {
  let ap = 0, flex = 0, vacations = 0;
  for (const day of Object.values(days)) {
    for (const item of getDayAbsences(day)) {
      if ((item.sourceYear ?? Number(day.date.slice(0, 4))) !== year) continue;
      const minutes = Math.round((item.hours || 0) * 60);
      if (item.type === 'assumpte_propi') ap += minutes;
      if (item.type === 'flexibilitat') flex += minutes;
      if (item.type === 'vacances' && item.requestStatus === 'aprovat') vacations++;
    }
  }
  return { usedAPHours: ap / 60, usedFlexHours: flex / 60, usedVacationDays: vacations };
}

export function reconcile(book: CalendarBook): CalendarBook {
  const calendars = { ...book.calendars };
  for (const config of Object.values(calendars)) {
    calendars[config.calendarYear] = { ...config, ...usage(book.daysData, config.calendarYear) };
  }
  return { ...book, calendars };
}

export function calendarView(book: CalendarBook, year: number): UserConfig {
  const config = book.calendars[year];
  const annualArchives = [...(config.annualArchives || [])];
  const summaries = { ...config.manualWeeklySummaries };
  for (const previous of Object.values(book.calendars)) {
    if (previous.calendarYear >= year) continue;
    const archive = createAnnualArchive(previous, new Date(year, 0, 1));
    const january = Object.fromEntries(Object.entries(book.daysData).filter(([date]) =>
      date.startsWith((previous.calendarYear + 1) + '-01-')));
    const booked = usage(january, previous.calendarYear);
    archive.transferredAPHours += booked.usedAPHours;
    archive.transferredFlexHours += booked.usedFlexHours;
    annualArchives.push(archive);
  }
  const monday = format(startOfWeek(new Date(year, 0, 1), { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const shared = book.calendars[year - 1]?.manualWeeklySummaries?.[monday];
  if (shared) summaries[monday] = shared;
  return { ...config, manualWeeklySummaries: summaries, annualArchives,
    adjacentCalendars: { [year - 1]: book.calendars[year - 1], [year + 1]: book.calendars[year + 1] } };
}

export function addCalendar(book: CalendarBook, config: UserConfig, activate: boolean): CalendarBook {
  const year = config.calendarYear;
  const previous = book.calendars[book.activeYear];
  const existing = book.calendars[year];
  const next = existing ? { ...existing, totalVacationDays: config.totalVacationDays, totalAPHours: config.totalAPHours }
    : { ...config, annualArchives: previous.annualArchives, manualWeeklySummaries: {} };
  return reconcile({ ...book, activeYear: activate ? year : book.activeYear,
    calendars: { ...book.calendars, [year]: next } });
}
