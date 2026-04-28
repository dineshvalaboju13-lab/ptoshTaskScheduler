import { Injectable } from '@angular/core';
import { RecurrenceRule, TimeSlot } from '../models/recurrence.model';
import { DateTime } from 'luxon';

/**
 * Recurrence generation service.
 * Focus: efficient generation with boundary checks for month overflow and leap years.
 */
@Injectable({ providedIn: 'root' })
export class RecurrenceService {
  constructor() {}

  generateSlots(rule: RecurrenceRule, maxSlots = 500): TimeSlot[] {
    const slots: TimeSlot[] = [];
    const tz = rule.timezone || DateTime.local().zoneName;
    // build start cursor as Luxon DateTime in zone
    const [startH, startM] = rule.startTime.split(':').map(Number);
    const [endH, endM] = rule.endTime.split(':').map(Number);
    const startDateParts = rule.startDate.split('-').map(Number);
    if (startDateParts.length < 3) return slots;
    let cursor = DateTime.fromObject(
      { year: startDateParts[0], month: startDateParts[1], day: startDateParts[2], hour: startH, minute: startM },
      { zone: tz }
    );

    const maxOccurrences = rule.endCondition === 'AFTER_OCCURRENCES' ? (rule.occurrences || 0) : Infinity;
    const untilDate =
      rule.endCondition === 'ON_DATE' && rule.endDate
        ? DateTime.fromISO(rule.endDate, { zone: tz }).endOf('day')
        : null;

    let produced = 0;

    const pushSlot = (dt: DateTime) => {
      const s = dt.set({ hour: startH, minute: startM, second: 0, millisecond: 0 }).toUTC().toISO();
      const e = dt.set({ hour: endH, minute: endM, second: 0, millisecond: 0 }).toUTC().toISO();
      slots.push({ start: s as string, end: e as string });
      produced++;
    };

    const safePushCheck = (d: DateTime) => {
      if (produced >= maxSlots) return false;
      if (untilDate && d.toMillis() > untilDate.toMillis()) return false;
      if (produced >= maxOccurrences) return false;
      return true;
    };

    // Helper: add months safely (preserve day when possible)
    const addMonths = (dt: DateTime, months: number) => dt.plus({ months });

    // Main generation loop: advance by pattern and push
    const freq = rule.frequency;
    const interval = Math.max(1, rule.interval || 1);

    // For performance, pre-calc weekday set for weekly
    const weekdaySet = new Set<number>((rule.weekdays || []).map((d) => d % 7));

    // Seed occurrence depending on frequency
    if (freq === 'DAILY') {
      while (safePushCheck(cursor)) {
        pushSlot(cursor);
        cursor = cursor.plus({ days: interval });
      }
    } else if (freq === 'WEEKLY') {
      let weekCursor = cursor;
      while (safePushCheck(weekCursor)) {
        for (let d = 0; d < 7 && safePushCheck(weekCursor); d++) {
          const mapped = weekCursor.weekday % 7; // 0=Sun..6=Sat
          if (weekdaySet.size === 0 || weekdaySet.has(mapped)) {
            const occ = weekCursor.set({ hour: startH, minute: startM });
            if (untilDate && occ.toMillis() > untilDate.toMillis()) return slots;
            pushSlot(occ);
          }
          weekCursor = weekCursor.plus({ days: 1 });
        }
        weekCursor = weekCursor.plus({ days: (interval - 1) * 7 });
      }
    } else if (freq === 'MONTHLY') {
      let monthCursor = cursor;
      while (safePushCheck(monthCursor)) {
        if (rule.monthDay && rule.monthDay > 0) {
          let candidate = monthCursor.set({ day: 1 });
          candidate = candidate.set({ day: Math.min(rule.monthDay, 31) });
          // if overflowed, Luxon will adjust to next month; detect and set to endOf('month') if overflowed
          if (candidate.month !== monthCursor.month) candidate = candidate.endOf('month');
          candidate = candidate.set({ hour: startH, minute: startM });
          if (candidate.toMillis() >= cursor.toMillis() && safePushCheck(candidate)) pushSlot(candidate);
        } else if (rule.monthNth) {
          const { week, weekday } = rule.monthNth; // weekday 0=Sun..6=Sat
          const firstOfMonth = monthCursor.set({ day: 1 });
          const firstWeekday = (firstOfMonth.weekday % 7);
          const offset = (weekday - firstWeekday + 7) % 7;
          const date = 1 + offset + (week - 1) * 7;
          let candidate = monthCursor.set({ day: date });
          if (candidate.month === monthCursor.month) {
            candidate = candidate.set({ hour: startH, minute: startM });
            if (candidate.toMillis() >= cursor.toMillis() && safePushCheck(candidate)) pushSlot(candidate);
          }
        }
        monthCursor = addMonths(monthCursor, interval);
      }
    }

    return slots;
  }
}
