import { format, startOfWeek } from 'date-fns';
import { getDayAbsences } from './absences';
import type { AnnualArchive, DayData, SchedulePeriod, UserConfig } from '@/types';

export function isAnnualRolloverDue(config: UserConfig, today: Date): boolean {
  return today.getFullYear() > config.calendarYear;
}

export function isCarryoverSelectable(sourceYear: number, absenceDate: Date, type: 'assumpte_propi' | 'flexibilitat' = 'flexibilitat'): boolean {
  return absenceDate.getFullYear() === sourceYear + 1
    && absenceDate.getMonth() === 0
    && (type === 'assumpte_propi' || absenceDate.getDate() <= 15);
}

export function isCarryoverSummaryVisible(sourceYear: number, today: Date): boolean {
  return today.getFullYear() === sourceYear + 1 && today.getMonth() === 0;
}

function shiftDate(date: string, targetYear: number): string {
  const [, month, day] = date.split('-').map(Number);
  const shifted = new Date(targetYear, month - 1, day);
  if (shifted.getMonth() !== month - 1) shifted.setDate(0);
  return format(shifted, 'yyyy-MM-dd');
}

function shiftPeriods(periods: SchedulePeriod[], targetYear: number): SchedulePeriod[] {
  return periods.map((period, index) => ({
    ...period,
    id: `annual-${targetYear}-${index + 1}`,
    startDate: index && periods[index - 1].endDate.endsWith('02-28') && period.startDate.endsWith('03-01')
      ? format(new Date(targetYear, 1, 29), 'yyyy-MM-dd')
      : shiftDate(period.startDate, targetYear),
    endDate: shiftDate(period.endDate, targetYear),
  }));
}

export function getFixedCataloniaHolidays(year: number): string[] {
  return [
    '01-01',
    '01-06',
    '05-01',
    '06-24',
    '09-11',
    '10-12',
    '11-01',
    '12-06',
    '12-08',
    '12-25',
  ].map(monthDay => `${year}-${monthDay}`);
}

export function createAnnualArchive(
  config: UserConfig,
  closedAt: Date,
  _daysData: Record<string, DayData> = {},
): AnnualArchive {
  const remainingAPHours = Math.max(0, config.totalAPHours - config.usedAPHours);
  const remainingFlexHours = Math.max(0, config.flexibilityHours - config.usedFlexHours);
  return {
    year: config.calendarYear,
    totalVacationDays: config.totalVacationDays,
    usedVacationDays: config.usedVacationDays,
    totalAPHours: config.totalAPHours,
    usedAPHours: config.usedAPHours,
    totalFlexHours: config.flexibilityHours,
    usedFlexHours: config.usedFlexHours,
    transferredAPHours: remainingAPHours,
    transferredFlexHours: remainingFlexHours,
    remainingAPHours,
    remainingFlexHours,
    closedAt: closedAt.toISOString(),
  };
}

export function createNextYearConfig(
  config: UserConfig,
  targetYear: number,
  totals: { totalVacationDays: number; totalAPHours: number },
  closedAt: Date,
  daysData: Record<string, DayData> = {},
): UserConfig {
  const archive = createAnnualArchive(config, closedAt, daysData);
  const transitionWeekStart = format(
    startOfWeek(new Date(targetYear, 0, 1), { weekStartsOn: 1 }),
    'yyyy-MM-dd'
  );
  const transitionSummary = config.manualWeeklySummaries?.[transitionWeekStart];
  return {
    ...config,
    calendarYear: targetYear,
    otherNotes: '',
    totalVacationDays: totals.totalVacationDays,
    usedVacationDays: 0,
    totalAPHours: totals.totalAPHours,
    usedAPHours: 0,
    flexibilityHours: 0,
    usedFlexHours: 0,
    schedulePeriods: shiftPeriods(config.schedulePeriods, targetYear),
    holidays: [...new Set([...getFixedCataloniaHolidays(targetYear),
      ...config.holidays.filter(date => date.startsWith(targetYear + '-'))])].sort(),
    manualWeeklySummaries: transitionSummary
      ? { [transitionWeekStart]: transitionSummary }
      : {},
    annualArchives: [...(config.annualArchives || []).filter(item => item.year !== archive.year), archive],
  };
}

export function markJanuaryCarryovers(
  daysData: Record<string, DayData>,
  sourceYear: number,
): Record<string, DayData> {
  const prefix = `${sourceYear + 1}-01-`;
  return Object.fromEntries(Object.entries(daysData).map(([date, day]) => {
    if (!date.startsWith(prefix)) return [date, day];
    return [date, {
      ...day,
      absences: getDayAbsences(day).map(absence =>
        (absence.type === 'assumpte_propi' || absence.type === 'flexibilitat')
          ? { ...absence, sourceYear: absence.sourceYear ?? sourceYear }
          : absence
      ),
    }];
  }));
}
