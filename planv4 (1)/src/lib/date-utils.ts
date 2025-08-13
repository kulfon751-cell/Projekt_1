import { format, parse, isValid, startOfDay, addMinutes } from 'date-fns';
import { pl } from 'date-fns/locale';

export const DATE_FORMATS = [
  'dd.MM.yyyy HH:mm:ss',
  'dd.MM.yyyy HH:mm', 
  'dd.MM.yyyy',
  'dd-MM-yyyy HH:mm:ss',
  'dd-MM-yyyy HH:mm',
  'dd-MM-yyyy',
  'yyyy-MM-dd HH:mm:ss',
  'yyyy-MM-dd HH:mm',
  'yyyy-MM-dd',
  'dd/MM/yyyy HH:mm:ss',
  'dd/MM/yyyy HH:mm',
  'dd/MM/yyyy',
  'yyyy/MM/dd HH:mm:ss',
];

export function parsePolishDate(dateString: string): Date | null {
  if (!dateString || typeof dateString !== 'string') return null;
  
  const trimmed = dateString.trim();
  if (!trimmed) return null;
  
  console.log('Parsing date string:', trimmed); // Debug log

  for (const formatStr of DATE_FORMATS) {
    try {
      const parsed = parse(trimmed, formatStr, new Date());
      if (isValid(parsed)) {
        console.log('Successfully parsed with format:', formatStr, 'Result:', parsed); // Debug log
        // If date format without time, set to start of day
        if (!formatStr.includes('HH:mm')) {
          return startOfDay(parsed);
        }
        return parsed;
      }
    } catch (error) {
      console.log('Failed to parse with format:', formatStr, 'Error:', error); // Debug log
      continue;
    }
  }

  // Try Excel date serial number
  const excelDate = parseFloat(dateString);
  if (!isNaN(excelDate) && excelDate > 0) {
    console.log('Parsing as Excel date:', excelDate); // Debug log
    // Excel epoch starts from 1900-01-01, but has leap year bug
    // Excel treats 1900 as a leap year (it's not), so we need to adjust
    let daysSinceEpoch = excelDate;
    
    // If date is after Feb 28, 1900, subtract 1 day for Excel's leap year bug
    if (excelDate >= 60) {
      daysSinceEpoch = excelDate - 1;
    }
    
    // Excel epoch is 1900-01-01, but we calculate from 1899-12-30 (day 1 = 1900-01-01)
    const epochStart = new Date(1899, 11, 30); // December 30, 1899
    const result = new Date(epochStart.getTime() + daysSinceEpoch * 24 * 60 * 60 * 1000);
    console.log('Excel date result:', result); // Debug log
    
    // Ensure we have a valid date
    if (isValid(result) && result.getFullYear() > 1900 && result.getFullYear() < 2100) {
      return result;
    }
  }

  // Try parsing as timestamp (milliseconds)
  const timestamp = parseInt(dateString);
  if (!isNaN(timestamp) && timestamp > 946684800000) { // After year 2000
    const result = new Date(timestamp);
    if (isValid(result)) {
      console.log('Parsed as timestamp:', result);
      return result;
    }
  }

  // Try parsing ISO string directly
  try {
    const isoDate = new Date(trimmed);
    if (isValid(isoDate) && !isNaN(isoDate.getTime())) {
      console.log('Parsed as ISO date:', isoDate);
      return isoDate;
    }
  } catch (error) {
    // Ignore ISO parsing errors
  }

  console.log('Failed to parse date:', trimmed); // Debug log
  return null;
}

export function formatPolishDate(date: Date): string {
  return format(date, 'dd.MM.yyyy HH:mm', { locale: pl });
}

export function formatPolishTime(date: Date): string {
  return format(date, 'HH:mm', { locale: pl });
}

export function combineDateAndTime(dateStr: string, timeStr: string): Date | null {
  const baseDate = parsePolishDate(dateStr);
  if (!baseDate) return null;

  if (!timeStr || !timeStr.trim()) {
    return startOfDay(baseDate);
  }

  const timeMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!timeMatch) return baseDate;

  const hours = parseInt(timeMatch[1], 10);
  const minutes = parseInt(timeMatch[2], 10);
  const seconds = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;

  const result = startOfDay(baseDate);
  result.setHours(hours, minutes, seconds);
  
  return result;
}