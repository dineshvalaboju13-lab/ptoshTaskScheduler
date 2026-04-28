import { describe, it, expect } from 'vitest';
import { DateTime } from 'luxon';
import serverModule from '../server';
const { generateSlots } = serverModule;

// Test DST transitions: for example, US (America/New_York) DST starts second Sunday in March (clocks jump forward)
// and ends first Sunday in November (clocks go back). We verify that local wall-clock times are preserved.

describe('Recurrence DST handling', () => {
  it('preserves local time across DST start (spring forward)', () => {
    const rule = {
      frequency: 'WEEKLY',
      interval: 1,
      weekdays: [0], // Sunday
      startDate: '2024-03-03', // the Sunday before DST start in 2024
      startTime: '09:00',
      endTime: '10:00',
      endCondition: 'AFTER_OCCURRENCES',
      occurrences: 3,
      timezone: 'America/New_York'
    };

    const slots = generateSlots(rule, 10);
    // Expect three slots on 2024-03-03, 2024-03-10 (DST start), 2024-03-17
    expect(slots.length).toBe(3);

    const locals = slots.map(s => DateTime.fromISO(s.start).setZone(rule.timezone).toFormat("yyyy-MM-dd'T'HH:mm"));
    expect(locals).toEqual(['2024-03-03T09:00', '2024-03-10T09:00', '2024-03-17T09:00']);
  });

  it('preserves local time across DST end (fall back)', () => {
    const rule = {
      frequency: 'WEEKLY',
      interval: 1,
      weekdays: [0], // Sunday
      startDate: '2024-10-27', // the Sunday before DST end in 2024
      startTime: '09:00',
      endTime: '10:00',
      endCondition: 'AFTER_OCCURRENCES',
      occurrences: 3,
      timezone: 'America/New_York'
    };

    const slots = generateSlots(rule, 10);
    expect(slots.length).toBe(3);
    const locals = slots.map(s => DateTime.fromISO(s.start).setZone(rule.timezone).toFormat("yyyy-MM-dd'T'HH:mm"));
    expect(locals).toEqual(['2024-10-27T09:00', '2024-11-03T09:00', '2024-11-10T09:00']);
  });
});
