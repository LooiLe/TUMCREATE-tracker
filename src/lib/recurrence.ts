import { CalendarEvent, RecurrenceRule, RecurrenceFrequency } from '@/types';

// Helper: formats a local Date to 'YYYY-MM-DD' without UTC shift
export function toLocalDateStr(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Returns user-friendly summary text for recurrence rule (Google Calendar style)
 */
export function formatRecurrenceRule(rule?: RecurrenceRule, startDate?: string | Date): string {
  if (!rule || rule.frequency === 'none') {
    return 'Does not repeat';
  }

  const interval = Math.max(1, rule.interval || 1);
  let summary = '';

  const d = startDate ? (typeof startDate === 'string' ? new Date(startDate) : startDate) : new Date();
  const dayName = !isNaN(d.getTime()) ? WEEKDAY_NAMES[d.getDay()] : 'day';
  const dayNum = !isNaN(d.getTime()) ? d.getDate() : 1;

  switch (rule.frequency) {
    case 'daily':
      summary = interval === 1 ? 'Daily' : `Every ${interval} days`;
      break;

    case 'weekdays':
      summary = 'Every weekday (Monday to Friday)';
      break;

    case 'weekly': {
      const days = rule.daysOfWeek && rule.daysOfWeek.length > 0
        ? rule.daysOfWeek.map((dayIdx) => WEEKDAY_SHORT[dayIdx]).join(', ')
        : dayName;

      summary = interval === 1
        ? (rule.daysOfWeek && rule.daysOfWeek.length > 1 ? `Weekly on ${days}` : `Weekly on ${dayName}`)
        : `Every ${interval} weeks on ${days}`;
      break;
    }

    case 'monthly':
      summary = interval === 1 ? `Monthly on day ${dayNum}` : `Every ${interval} months on day ${dayNum}`;
      break;

    case 'custom': {
      const days = rule.daysOfWeek && rule.daysOfWeek.length > 0
        ? rule.daysOfWeek.map((dayIdx) => WEEKDAY_SHORT[dayIdx]).join(', ')
        : '';
      if (days) {
        summary = interval === 1 ? `Weekly on ${days}` : `Every ${interval} weeks on ${days}`;
      } else {
        summary = interval === 1 ? 'Daily' : `Every ${interval} days`;
      }
      break;
    }

    default:
      summary = 'Repeats';
  }

  // End condition summary
  if (rule.endType === 'until_date' && rule.endDate) {
    summary += `, until ${rule.endDate}`;
  } else if (rule.endType === 'count' && rule.count) {
    summary += `, ${rule.count} time${rule.count > 1 ? 's' : ''}`;
  }

  return summary;
}

/**
 * Returns dynamic preset labels based on the currently selected event start date
 */
export function getPresetOptions(startDateStr: string): { value: RecurrenceFrequency; label: string }[] {
  const d = new Date(startDateStr);
  const isValid = !isNaN(d.getTime());
  const dayName = isValid ? WEEKDAY_NAMES[d.getDay()] : 'day';
  const dayNum = isValid ? d.getDate() : 1;

  return [
    { value: 'none', label: 'Does not repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: `Weekly on ${dayName}` },
    { value: 'weekdays', label: 'Every weekday (Monday to Friday)' },
    { value: 'monthly', label: `Monthly on day ${dayNum}` },
    { value: 'custom', label: 'Custom...' },
  ];
}

/**
 * Expands all calendar events into concrete occurrences within a specified date window.
 * Handles one-off events, recurring rules (daily, weekly, weekdays, monthly, custom),
 * exception dates (single occurrences deleted), and single occurrence overrides.
 */
export function expandCalendarEvents(
  events: CalendarEvent[],
  windowStart: Date,
  windowEnd: Date
): CalendarEvent[] {
  const result: CalendarEvent[] = [];

  // Index single-occurrence overrides: keyed by `${recurringEventId}_${originalDateStr}`
  const overrideExceptionsMap = new Map<string, CalendarEvent>();

  // Filter out any standalone overrides first to index them
  const baseEvents: CalendarEvent[] = [];
  for (const evt of events) {
    if (evt.recurringEventId && evt.originalStartTime) {
      const origDateStr = toLocalDateStr(new Date(evt.originalStartTime));
      overrideExceptionsMap.set(`${evt.recurringEventId}_${origDateStr}`, evt);
    } else {
      baseEvents.push(evt);
    }
  }

  const wStartMs = windowStart.getTime();
  const wEndMs = windowEnd.getTime();

  for (const evt of baseEvents) {
    const rule = evt.recurrence;

    // 1. Non-recurring events: simply include if within or overlapping the window
    if (!rule || rule.frequency === 'none') {
      const sMs = new Date(evt.startAt).getTime();
      const eMs = new Date(evt.endAt || evt.startAt).getTime();
      if (eMs >= wStartMs && sMs <= wEndMs) {
        result.push(evt);
      }
      continue;
    }

    // 2. Recurring events expansion
    const baseStart = new Date(evt.startAt);
    const baseEnd = new Date(evt.endAt);
    const durationMs = Math.max(0, baseEnd.getTime() - baseStart.getTime());

    const interval = Math.max(1, rule.interval || 1);
    const exceptionDatesSet = new Set(evt.exceptionDates || []);

    const maxCount = rule.endType === 'count' && rule.count ? rule.count : Infinity;
    const untilMs = rule.endType === 'until_date' && rule.endDate
      ? new Date(`${rule.endDate}T23:59:59`).getTime()
      : Infinity;

    // Days of week for weekly recurrence (0 = Sun, 1 = Mon, ..., 6 = Sat)
    let targetDaysOfWeek: number[] = [];
    if (rule.frequency === 'weekly' || rule.frequency === 'custom') {
      if (rule.daysOfWeek && rule.daysOfWeek.length > 0) {
        targetDaysOfWeek = [...rule.daysOfWeek].sort();
      } else {
        targetDaysOfWeek = [baseStart.getDay()];
      }
    } else if (rule.frequency === 'weekdays') {
      targetDaysOfWeek = [1, 2, 3, 4, 5];
    }

    let occurrenceCounter = 0;
    const safetyLimit = 500; // Prevent infinite loops

    // We start iterating from the event's start date
    const cursor = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate());
    const baseHours = baseStart.getHours();
    const baseMinutes = baseStart.getMinutes();
    const baseSeconds = baseStart.getSeconds();

    // Loop until we pass the window end, the until date, the count limit, or safety cap
    while (cursor.getTime() <= wEndMs && cursor.getTime() <= untilMs && occurrenceCounter < maxCount && occurrenceCounter < safetyLimit) {
      const currentDayOfWeek = cursor.getDay();
      let matchesRule = false;

      if (rule.frequency === 'daily') {
        // Daily: check if day diff aligns with interval
        const diffDays = Math.round((cursor.getTime() - new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate()).getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays % interval === 0) {
          matchesRule = true;
        }
      } else if (rule.frequency === 'weekdays') {
        if (currentDayOfWeek >= 1 && currentDayOfWeek <= 5) {
          matchesRule = true;
        }
      } else if (rule.frequency === 'weekly' || (rule.frequency === 'custom' && targetDaysOfWeek.length > 0)) {
        if (targetDaysOfWeek.includes(currentDayOfWeek)) {
          // Check week interval from base week
          const baseSunday = new Date(baseStart.getFullYear(), baseStart.getMonth(), baseStart.getDate() - baseStart.getDay());
          const cursorSunday = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - currentDayOfWeek);
          const diffWeeks = Math.round((cursorSunday.getTime() - baseSunday.getTime()) / (1000 * 60 * 60 * 24 * 7));
          if (diffWeeks >= 0 && diffWeeks % interval === 0) {
            matchesRule = true;
          }
        }
      } else if (rule.frequency === 'monthly') {
        // Monthly: on same day of month (e.g. 15th)
        if (cursor.getDate() === baseStart.getDate()) {
          const diffMonths = (cursor.getFullYear() - baseStart.getFullYear()) * 12 + (cursor.getMonth() - baseStart.getMonth());
          if (diffMonths >= 0 && diffMonths % interval === 0) {
            matchesRule = true;
          }
        }
      }

      if (matchesRule) {
        occurrenceCounter++;

        // Check if occurrence is within count limit and until date
        if (occurrenceCounter <= maxCount && cursor.getTime() <= untilMs) {
          const occStart = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), baseHours, baseMinutes, baseSeconds);
          const occEnd = new Date(occStart.getTime() + durationMs);
          const dateStr = toLocalDateStr(occStart);

          // Check if this date was deleted from this recurring series
          if (!exceptionDatesSet.has(dateStr)) {
            // Check if there is an overridden exception event for this date
            const overrideKey = `${evt.id}_${dateStr}`;
            const override = overrideExceptionsMap.get(overrideKey);

            if (override) {
              // Use the customized single occurrence event
              const oStartMs = new Date(override.startAt).getTime();
              const oEndMs = new Date(override.endAt || override.startAt).getTime();
              if (oEndMs >= wStartMs && oStartMs <= wEndMs) {
                result.push(override);
              }
            } else {
              // If within window, emit virtual occurrence
              if (occEnd.getTime() >= wStartMs && occStart.getTime() <= wEndMs) {
                result.push({
                  ...evt,
                  id: `${evt.id}__occ_${dateStr}`,
                  startAt: occStart.toISOString(),
                  endAt: occEnd.toISOString(),
                  recurringEventId: evt.id,
                  originalStartTime: occStart.toISOString(),
                });
              }
            }
          }
        }
      }

      // Increment cursor by 1 day
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  // Also include any standalone overrides that weren't captured by the parent loop (e.g. if parent ended)
  for (const override of overrideExceptionsMap.values()) {
    if (!result.some((r) => r.id === override.id)) {
      const sMs = new Date(override.startAt).getTime();
      const eMs = new Date(override.endAt || override.startAt).getTime();
      if (eMs >= wStartMs && sMs <= wEndMs) {
        result.push(override);
      }
    }
  }

  return result;
}
