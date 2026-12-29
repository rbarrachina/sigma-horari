import { fromLegacy, initialCalendar, reconcile, type CalendarBook } from './calendarBook';
import { getAppDate } from './appDate';
import { validateExportData } from './validation';
import type { UserConfig, DayData, DayType, DayStatus } from '@/types';
import { APP_INFO, DEFAULT_USER_CONFIG } from './constants';
import { getDayTypeForDate } from './timeCalculations';
import { parseISO } from 'date-fns';

const USER_CONFIG_KEY = 'control-horari-config';
const DAYS_DATA_KEY = 'control-horari-days';
const ONBOARDING_STEP_KEY = 'control-horari-onboarding-step';
const LAST_VERSION_KEY = 'control-horari-last-version';
const BACKUP_REMINDER_YEAR_KEY = 'control-horari-backup-reminder-year';

export function hasStoredUserConfig(): boolean {
  try {
    return localStorage.getItem(BOOK_KEY) !== null || localStorage.getItem(USER_CONFIG_KEY) !== null;
  } catch (error) {
    console.error('Error checking user config:', error);
    return false;
  }
}

export function getOnboardingStep(): number {
  try {
    const stored = localStorage.getItem(ONBOARDING_STEP_KEY);
    if (!stored) return 0;
    const parsed = Number(stored);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch (error) {
    console.error('Error loading onboarding step:', error);
    return 0;
  }
}

export function saveOnboardingStep(step: number): void {
  try {
    if (step <= 0) {
      localStorage.removeItem(ONBOARDING_STEP_KEY);
      return;
    }
    localStorage.setItem(ONBOARDING_STEP_KEY, String(step));
  } catch (error) {
    console.error('Error saving onboarding step:', error);
  }
}

export function getLastSeenVersion(): string | null {
  try {
    return localStorage.getItem(LAST_VERSION_KEY);
  } catch (error) {
    console.error('Error loading last version:', error);
    return null;
  }
}

export function saveLastSeenVersion(version: string): void {
  try {
    localStorage.setItem(LAST_VERSION_KEY, version);
  } catch (error) {
    console.error('Error saving last version:', error);
  }
}

export function getLastBackupReminderYear(): number | null {
  try {
    const stored = localStorage.getItem(BACKUP_REMINDER_YEAR_KEY);
    if (!stored) return null;
    const year = Number(stored);
    return Number.isInteger(year) ? year : null;
  } catch (error) {
    console.error('Error loading backup reminder year:', error);
    return null;
  }
}

export function saveBackupReminderShown(year: number): void {
  try {
    localStorage.setItem(BACKUP_REMINDER_YEAR_KEY, String(year));
  } catch (error) {
    console.error('Error saving backup reminder year:', error);
  }
}

function getUserConfig(): UserConfig {
  const stored = localStorage.getItem(USER_CONFIG_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    // Migrate old config without schedulePeriods
    if (!parsed.schedulePeriods) {
      parsed.schedulePeriods = DEFAULT_USER_CONFIG.schedulePeriods;
    }
    if (typeof parsed.calendarYear !== 'number') {
      parsed.calendarYear = DEFAULT_USER_CONFIG.calendarYear;
    }
    // Migrate old weeklyConfig with theoreticalHours
    if (parsed.weeklyConfig && 'theoreticalHours' in (parsed.weeklyConfig.monday || {})) {
      parsed.weeklyConfig = {
        monday: { dayType: parsed.weeklyConfig.monday?.dayType || 'presencial' },
        tuesday: { dayType: parsed.weeklyConfig.tuesday?.dayType || 'presencial' },
        wednesday: { dayType: parsed.weeklyConfig.wednesday?.dayType || 'presencial' },
        thursday: { dayType: parsed.weeklyConfig.thursday?.dayType || 'teletreball' },
        friday: { dayType: parsed.weeklyConfig.friday?.dayType || 'teletreball' },
      };
    }
    if (typeof parsed.usedFlexHours !== 'number') {
      parsed.usedFlexHours = DEFAULT_USER_CONFIG.usedFlexHours;
    }
    if (typeof parsed.otherNotes !== 'string') {
      parsed.otherNotes = DEFAULT_USER_CONFIG.otherNotes;
    }
    return parsed;
  }
  return DEFAULT_USER_CONFIG;
}

function inferDayStatus(dayData: Partial<DayData>): DayStatus {
  if (dayData.absences?.[0]) return dayData.absences[0].type;
  if (dayData.dayStatus) return dayData.dayStatus;
  if (dayData.apHours != null) return 'assumpte_propi';
  if (dayData.flexHours != null) return 'flexibilitat';
  if (dayData.otherHours != null || dayData.otherComment != null) return 'altres';
  if (dayData.requestStatus != null) return 'vacances';
  return 'laboral';
}

function normalizeDayData(date: string, raw: Partial<DayData>, config: UserConfig): DayData {
  return {
    date,
    startTime: raw.startTime ?? null,
    endTime: raw.endTime ?? null,
    startTime2: raw.startTime2 ?? null,
    endTime2: raw.endTime2 ?? null,
    dayType: getDayTypeForDate(parseISO(date), config),
    dayStatus: inferDayStatus(raw),
    requestStatus: raw.requestStatus ?? null,
    apHours: raw.apHours,
    flexHours: raw.flexHours,
    otherHours: raw.otherHours,
    otherComment: raw.otherComment,
    absences: raw.absences?.slice(0, 2),
    notes: raw.notes,
  };
}

function sanitizeDayDataForStorage(date: string, dayData: DayData): Partial<DayData> & { date: string } {
  const cleaned: Partial<DayData> & { date: string } = { date };

  if (dayData.startTime != null) cleaned.startTime = dayData.startTime;
  if (dayData.endTime != null) cleaned.endTime = dayData.endTime;
  if (dayData.startTime2 != null) cleaned.startTime2 = dayData.startTime2;
  if (dayData.endTime2 != null) cleaned.endTime2 = dayData.endTime2;
  if (dayData.dayStatus === 'vacances') cleaned.dayStatus = dayData.dayStatus;
  if (dayData.requestStatus != null) cleaned.requestStatus = dayData.requestStatus;
  if (dayData.apHours != null) cleaned.apHours = dayData.apHours;
  if (dayData.flexHours != null) cleaned.flexHours = dayData.flexHours;
  if (dayData.otherHours != null) cleaned.otherHours = dayData.otherHours;
  if (dayData.otherComment != null && dayData.otherComment !== '') cleaned.otherComment = dayData.otherComment;
  if (dayData.absences?.length) cleaned.absences = dayData.absences.slice(0, 2);
  if (dayData.notes != null) cleaned.notes = dayData.notes;

  return cleaned;
}

const BOOK_KEY = 'control-horari-v2';
const PREFIX = BOOK_KEY + '-days-';
type Manifest = Omit<CalendarBook, 'daysData'> & { files: Record<string, string> };
export type ExportData = CalendarBook & { version: string; exportDate: string };
let revision: string | null = null;

function hydrate(book: CalendarBook) {
  const daysData = Object.fromEntries(Object.entries(book.daysData).map(([date, raw]) => [
    date, normalizeDayData(date, raw, book.calendars[Number(date.slice(0, 4))] ?? book.calendars[book.activeYear])
  ]));
  return reconcile({ ...book, daysData });
}

export function loadBook(): CalendarBook {
  revision = localStorage.getItem(BOOK_KEY);
  if (revision) {
    const { activeYear, calendars, files }: Manifest = JSON.parse(revision);
    const daysData = {};
    for (const key of Object.values(files)) {
      const raw = localStorage.getItem(key);
      if (!raw) throw new Error('Falten registres del calendari');
      Object.assign(daysData, JSON.parse(raw));
    }
    return hydrate({ activeYear, calendars, daysData });
  }
  if (!hasStoredUserConfig()) return fromLegacy(initialCalendar(getAppDate().getFullYear()), {});
  const config = getUserConfig();
  const raw = JSON.parse(localStorage.getItem(DAYS_DATA_KEY) || '{}');
  const days = Object.fromEntries(Object.entries(raw).map(([date, day]) =>
    [date, normalizeDayData(date, day as Partial<DayData>, config)]));
  const book = reconcile(fromLegacy(config, days));
  // Leave the original v1 keys untouched as a recovery copy.
  saveBook(book);
  return book;
}

// Stage changed years separately. Only the final manifest write makes them visible.
export function saveBook(book: CalendarBook) {
  if (revision !== localStorage.getItem(BOOK_KEY)) throw new Error('Les dades han canviat en una altra pestanya. Recarrega la pàgina.');
  const old: Record<string, string> = revision ? JSON.parse(revision).files : {};
  const files: Record<string, string> = {};
  const groups: Record<string, Record<string, Partial<DayData>>> = {};
  for (const [date, day] of Object.entries(book.daysData)) {
    const year = date.slice(0, 4);
    (groups[year] ??= {})[date] = sanitizeDayDataForStorage(date, day);
  }
  const staged: string[] = [];
  try {
    for (const [year, entries] of Object.entries(groups)) {
      const raw = JSON.stringify(entries);
      if (old[year] && localStorage.getItem(old[year]) === raw) {
        files[year] = old[year];
        continue;
      }
      const key = PREFIX + year + '-' + (old[year]?.endsWith('-a') ? 'b' : 'a');
      staged.push(key);
      localStorage.setItem(key, raw);
      if (localStorage.getItem(key) !== raw) throw new Error('Error en verificar les dades');
      files[year] = key;
    }
    const next = JSON.stringify({ activeYear: book.activeYear, calendars: book.calendars, files });
    localStorage.setItem(BOOK_KEY, next);
    revision = next;
  } catch (error) {
    staged.forEach(key => localStorage.removeItem(key));
    throw error;
  }
  for (const [year, key] of Object.entries(old)) {
    if (files[year] !== key && key.startsWith(PREFIX)) localStorage.removeItem(key);
  }
}

export function exportAllData(): ExportData {
  const current = revision;
  try {
    return { ...loadBook(), version: APP_INFO.version, exportDate: new Date().toISOString() };
  } finally {
    revision = current;
  }
}

export function importAllData(data: unknown): boolean {
  try {
    const parsed = validateExportData(data);
    const book = 'config' in parsed
      ? hydrate(fromLegacy(parsed.config as UserConfig, parsed.daysData as CalendarBook['daysData']))
      : hydrate(parsed as CalendarBook);
    saveBook(book);
    saveOnboardingStep(0);
    return true;
  } catch {
    return false;
  }
}

export function resetAllData(): void {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(PREFIX) || [BOOK_KEY, USER_CONFIG_KEY, DAYS_DATA_KEY, ONBOARDING_STEP_KEY].includes(key)) {
      localStorage.removeItem(key);
    }
  }
  revision = null;
}
