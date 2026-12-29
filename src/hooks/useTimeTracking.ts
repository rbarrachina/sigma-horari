import { useMemo, useState } from 'react';
import { lastPresence } from '@/lib/monthlyFlexibility';
import { format, parseISO, startOfWeek } from 'date-fns';
import type { DayData, ManualWeeklySummary, UserConfig } from '@/types';
import { loadBook, saveBook } from '@/lib/storage';
import { addCalendar, calendarView, reconcile, type CalendarBook } from '@/lib/calendarBook';
import { MAX_FLEXIBILITY_HOURS, MIN_WEEKLY_SURPLUS_FOR_FLEXIBILITY } from '@/lib/constants';
import { calculateWeeklySummary, getDayTypeForDate, normalizeHoursDifference } from '@/lib/timeCalculations';
import { markJanuaryCarryovers } from '@/lib/annualRollover';

export function useTimeTracking() {
  const [book, setBook] = useState(loadBook);
  const [year, selectYear] = useState(book.activeYear);
  const config = useMemo(() => calendarView(book, year), [book, year]);

  function commit(next: CalendarBook, target = year, historical = year < book.activeYear) {
    if (historical && !window.confirm("Estàs editant un any anterior. El canvi pot afectar els romanents. Vols desar-lo?")) return false;
    try {
      const updated = reconcile(next);
      saveBook(updated);
      setBook(updated);
      selectYear(target);
      return true;
    } catch (error) {
      window.alert("No s'han desat els canvis. " + String(error));
      return false;
    }
  }

  function updateConfig(input: UserConfig) {
    const calendars = { ...book.calendars };
    const previous = calendars[year];
    const target = input.calendarYear;
    const updated = { ...input, annualArchives: previous.annualArchives,
      manualWeeklySummaries: previous.manualWeeklySummaries };
    delete updated.adjacentCalendars;
    if (target !== year) delete calendars[year];
    calendars[target] = updated;
    for (const [key, value] of Object.entries(calendars)) {
      calendars[Number(key)] = { ...value, firstName: input.firstName };
    }
    const daysData = Object.fromEntries(Object.entries(book.daysData).map(([date, day]) =>
      [date, date.startsWith(target + '-') ? { ...day, dayType: getDayTypeForDate(parseISO(date), updated) } : day]));
    return commit({ calendars, activeYear: target === year ? book.activeYear : target, daysData }, target);
  }

  function saveWeek(next: CalendarBook, monday: Date, historical: boolean) {
    const last = lastPresence(monday, next.daysData, config) ?? monday;
    const owner = book.calendars[last.getFullYear()] ? last.getFullYear() : year;
    const eligible = (state: CalendarBook) => {
      const { difference } = calculateWeeklySummary(monday, state.daysData, calendarView(state, owner));
      return difference >= MIN_WEEKLY_SURPLUS_FOR_FLEXIBILITY ? difference : 0;
    };
    const current = next.calendars[owner];
    const delta = eligible(next) - eligible(book);
    const flexibilityHours = Math.max(0, Math.min(MAX_FLEXIBILITY_HOURS, normalizeHoursDifference(current.flexibilityHours + delta)));
    return commit({ ...next, calendars: { ...next.calendars, [owner]: { ...current, flexibilityHours } } }, year, historical);
  }

  function updateDayData(day: DayData) {
    const date = parseISO(day.date);
    const previous = book.daysData[day.date];
    const saved = book.calendars[date.getFullYear()] ? day : markJanuaryCarryovers({ [day.date]: day }, year)[day.date];
    const historical = year < book.activeYear || [previous, saved].some(entry =>
      entry?.absences?.some(item => item.sourceYear < book.activeYear));
    return saveWeek({ ...book, daysData: { ...book.daysData, [day.date]: saved } },
      startOfWeek(date, { weekStartsOn: 1 }), historical);
  }

  function saveManualWeeklySummary(summary: ManualWeeklySummary | null, monday: Date) {
    const owner = book.calendars[monday.getFullYear()] ? monday.getFullYear() : year;
    const current = book.calendars[owner];
    const manualWeeklySummaries = { ...current.manualWeeklySummaries };
    const key = format(monday, 'yyyy-MM-dd');
    if (summary) manualWeeklySummaries[key] = summary;
    else delete manualWeeklySummaries[key];
    return saveWeek({ ...book, calendars: { ...book.calendars, [owner]: { ...current, manualWeeklySummaries } } },
      monday, owner < book.activeYear);
  }

  function applyAnnualRollover(next: UserConfig, activate: boolean) {
    return commit(addCalendar(book, next, activate), next.calendarYear, false);
  }

  return { config, daysData: book.daysData, book, selectYear, updateConfig, updateDayData,
    applyAnnualRollover, saveManualWeeklySummary };
}
