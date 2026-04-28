export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface RecurrenceRule {
  id?: string;
  title?: string;
  frequency: Frequency;
  interval: number; // every X units
  // weekly
  weekdays?: number[]; // 0=Sun..6=Sat
  // monthly
  monthDay?: number; // date-based (1..31)
  monthNth?: { week: number; weekday: number } | null; // e.g., 2nd Monday

  startTime: string; // HH:mm
  endTime: string; // HH:mm
  startDate: string; // ISO date
  timezone?: string; // IANA timezone identifier, optional

  // end conditions
  endCondition: 'NEVER' | 'ON_DATE' | 'AFTER_OCCURRENCES';
  endDate?: string; // ISO
  occurrences?: number;
}

export interface TimeSlot {
  start: string; // ISO
  end: string; // ISO
}
