import { format as formatFn, parseISO } from 'date-fns';
import { utcToZonedTime } from 'date-fns-tz';
import { es } from 'date-fns/locale';

const TIMEZONE = 'America/Argentina/Tucuman';

/**
 * Converts a UTC or ISO date string to a Date object at noon in the local timezone.
 * This helps prevent issues with dates being shifted by one day due to timezone differences.
 * @param date The date to convert.
 * @returns A new Date object set to noon in the local timezone.
 */
export function atNoonLocal(date: Date | string): Date {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const zonedDate = utcToZonedTime(d, TIMEZONE);
  zonedDate.setHours(12, 0, 0, 0);
  return zonedDate;
}

/**
 * Formats a date into a 'YYYY-MM-DD' string based on the local timezone.
 * @param date The date to format.
 * @returns A string in 'YYYY-MM-DD' format.
 */
export function toLocalYmd(date: Date): string {
  const zonedDate = utcToZonedTime(date, TIMEZONE);
  return formatFn(zonedDate, 'yyyy-MM-dd', { timeZone: TIMEZONE });
}

/**
 * Formats a date into a human-readable format for Argentina (e.g., 'dd 'de' MMMM, yyyy').
 * @param date The date to format.
 * @param formatString The desired format string.
 * @returns A formatted date string.
 */
export function formatAR(date: Date | string, formatString = "dd 'de' MMMM, yyyy"): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const zonedDate = utcToZonedTime(d, TIMEZONE);
  return formatFn(zonedDate, formatString, { locale: es, timeZone: TIMEZONE });
}
