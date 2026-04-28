import { Injectable, signal } from '@angular/core';
import { RecurrenceRule, TimeSlot } from '../models/recurrence.model';
import { RecurrenceService } from './recurrence.service';

@Injectable({ providedIn: 'root' })
export class TimeslotService {
  // simple signal for slots
  slots = signal<TimeSlot[]>([]);

  constructor(private recurrence: RecurrenceService) {}

  generate(rule: RecurrenceRule, limit = 500) {
    const generated = this.recurrence.generateSlots(rule, limit);
    this.slots.set(generated);
    return generated;
  }
}
