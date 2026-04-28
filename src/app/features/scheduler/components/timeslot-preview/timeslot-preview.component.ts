import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimeSlot } from '../../models/recurrence.model';
import { DateTime } from 'luxon';

@Component({
  selector: 'app-timeslot-preview',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="p-4">
    <h3 class="font-medium mb-2">Generated Slots ({{ slots?.length || 0 }})</h3>
    <div class="max-h-80 overflow-auto border rounded p-2">
      <div *ngFor="let s of slots" class="py-1 border-b last:border-0">
        <div class="text-sm">
          <div><strong>Rule TZ:</strong> {{ formatInZone(s.start, timezone) }} → {{ formatInZone(s.end, timezone, 'time') }}</div>
          <div class="text-xs text-gray-500"><strong>Your TZ:</strong> {{ formatInZone(s.start) }} → {{ formatInZone(s.end, undefined, 'time') }}</div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class TimeslotPreviewComponent {
  @Input() slots: TimeSlot[] | null = [];
  @Input() timezone?: string;

  formatInZone(iso?: string, zone?: string, type: 'datetime' | 'time' = 'datetime') {
    if (!iso) return '';
    const dt = DateTime.fromISO(iso).setZone(zone || DateTime.local().zoneName);
    return type === 'time' ? dt.toLocaleString(DateTime.TIME_SIMPLE) : dt.toLocaleString(DateTime.DATETIME_MED);
  }
}
