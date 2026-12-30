import { addDays, eachDayOfInterval, format, isWeekend, parseISO, startOfWeek } from 'date-fns';
import type { DayData, UserConfig } from '@/types';
import { getDayAbsences } from './absences';
import { getDayTypeForDate, parseTimeToHours } from './timeCalculations';

export const canWrap = (year: number, today: Date) => today >= new Date(year, 11, 15);
export const duration = (minutes: number) =>
  Math.floor(minutes / 60).toLocaleString('ca-ES') + ' h ' + String(minutes % 60).padStart(2, '0') + ' min';
export const weekdays = ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres'];
const minutes = (time: string) => Math.round(parseTimeToHours(time) * 60);
const key = (date: Date) => format(date, 'yyyy-MM-dd');
const peak = (values: number[]) => values.indexOf(Math.max(...values));

export function wrappedStats(config: UserConfig, days: Record<string, DayData>, today: Date) {
  const year = config.calendarYear;
  const provisional = today.getFullYear() === year;
  const until = provisional ? today : new Date(year, 11, 31);
  const months = Array<number>(12).fill(0);
  const early = Array<number>(5).fill(0);
  const starts = new Map<string, number>();
  const weeks = new Map<string, number>();
  const cells: { date: string; kind: string; worked: boolean; offset: number }[] = [];
  const holidays = new Set(config.holidays);
  const summaries = config.manualWeeklySummaries ?? {};
  let clocked = 0, manual = 0, count = 0, remote = 0, vacation = 0, longest = 0;
  let earliest = '', latest = '', longestDate = '';
  let first = -1, last = -1, streak = 0, breakDates = '';
  const dates = eachDayOfInterval({ start: new Date(year, 0, 1), end: new Date(year, 11, 31) });
  const add = (date: Date, monday: string, value: number) => {
    months[date.getMonth()] += value;
    weeks.set(monday, (weeks.get(monday) || 0) + value);
  };
  // Match the monthly charts: a manual week belongs to its Friday, exactly once.
  for (const summary of Object.values(summaries)) {
    const friday = addDays(parseISO(summary.weekStart), 4);
    if (friday.getFullYear() !== year || friday > until) continue;
    add(friday, summary.weekStart, Math.round(summary.workedHours * 60));
    manual++;
  }

  dates.forEach((date, index) => {
    const id = key(date);
    const cell = { date: id, kind: 'empty', worked: false, offset: (date.getDay() + 6) % 7 };
    cells.push(cell);
    if (date > until) return;
    if (isWeekend(date) || holidays.has(id)) {
      cell.kind = 'off';
      return;
    }
    const day = days[id];
    const absences = getDayAbsences(day);
    const leave = absences.find(a => a.type === 'vacances');
    if (leave?.requestStatus === 'aprovat') {
      cell.kind = 'vacances';
      vacation++;
      if (first < 0) first = index;
      last = index;
      if (last - first + 1 > streak) {
        streak = last - first + 1;
        breakDates = format(dates[first], 'dd/MM') + ' – ' + format(date, 'dd/MM');
      }
      return;
    }
    first = -1;
    const monday = key(startOfWeek(date, { weekStartsOn: 1 }));
    const absence = absences.find(a => a.type !== 'vacances');
    if (absence) cell.kind = absence.type;
    if (summaries[monday] || !day || leave) return;
    const shifts = [[day.startTime, day.endTime], [day.startTime2, day.endTime2]]
      .filter(([a,b]) => a && b && minutes(b) > minutes(a));
    if (!shifts.length) return;
    const worked = shifts.reduce((sum, [a,b]) => sum + minutes(b) - minutes(a), 0);
    const start = shifts.map(([a]) => a).sort()[0];
    const end = shifts.map(([,b]) => b).sort().at(-1);
    add(date, monday, worked);
    cell.worked = true;
    clocked += worked; count++;
    const type = getDayTypeForDate(date, config);
    if (type === 'teletreball') remote++;
    if (!absence) cell.kind = type;
    if (!earliest || start < earliest) earliest = start;
    if (end > latest) latest = end;
    if (worked > longest) {
      longest = worked;
      longestDate = format(date, 'dd/MM');
    }
    if (minutes(start) < 480) early[cell.offset]++;
    starts.set(start, (starts.get(start) || 0) + 1);
  });

  const [usual, repetitions] = [...starts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? ['', 0];
  const total = months.reduce((a,b) => a+b, 0);
  const earlyCount = early.reduce((a,b) => a+b, 0);
  const profile = count < 10 ? ['Primers passos', 'Calen deu jornades amb horari per descobrir el teu perfil.']
    : repetitions / count >= 0.4 ? ['El rellotge suís', 'Has començat a la mateixa hora en almenys quatre de cada deu jornades.']
    : earlyCount / count >= 0.5 ? ['A trenc d’alba', 'La meitat de les jornades o més han començat abans de les vuit.']
    : remote / count > 0.6 ? ['En remot', 'El teu horari preveu teletreball en més del 60 % de les jornades.']
    : ['Ritme variable', 'Has començat la jornada a ' + starts.size + ' hores diferents.'];
  return { average: count ? Math.round(clocked / count) : 0, year, provisional, until: format(until, 'dd/MM'), count, total, months, early, earlyCount,
    remote, office: count - remote, vacation, streak, breakDates, longest, longestDate, latest,
    busiest: peak(months), bestWeek: Math.max(0, ...weeks.values()), earlyDay: peak(early),
    usual, repetitions, earliest, cells, manual, profile,
    flex: Math.round(config.flexibilityHours * 60), requested: Math.round(config.usedFlexHours * 60) };
}

export type WrappedStats = ReturnType<typeof wrappedStats>;
export function cardRows(s: WrappedStats) {
  return [
    ['Jornades amb horari', String(s.count)],
    ['Presencials previstes', String(s.office)],
    ['Teletreball previst', String(s.remote)],
    ['Primera entrada', s.earliest || '—'],
    ['Vacances aprovades', s.vacation + ' dies'],
    ['Flexibilitat acumulada', duration(s.flex)],
  ];
}
