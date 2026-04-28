import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { Observable, map, startWith } from 'rxjs';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RecurrenceRule } from '../../models/recurrence.model';
import { DateTime } from 'luxon';
import { ApiService } from '../../../../core/services/api.service';

@Component({
  selector: 'app-recurrence-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSlideToggleModule,
    MatAutocompleteModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatTooltipModule,
  ],
  template: `
  <div class="p-4">
    <h2 class="text-lg font-semibold mb-4 flex items-center gap-2">
      <mat-icon>schedule</mat-icon>
      Recurrence Rules
    </h2>
    <div class="grid gap-3">
      <mat-form-field appearance="outline">
        <mat-label>Frequency</mat-label>
        <mat-select [(ngModel)]="rule.frequency">
          <mat-option value="DAILY">
            <mat-icon class="mr-2">repeat_one</mat-icon>
            Daily
          </mat-option>
          <mat-option value="WEEKLY">
            <mat-icon class="mr-2">repeat_on</mat-icon>
            Weekly
          </mat-option>
          <mat-option value="MONTHLY">
            <mat-icon class="mr-2">today</mat-icon>
            Monthly
          </mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Interval</mat-label>
        <input matInput type="number" [(ngModel)]="rule.interval" min="1" />
        <mat-hint>Every X {{ rule.frequency?.toLowerCase() }}</mat-hint>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Start Date</mat-label>
        <input matInput [matDatepicker]="picker" [(ngModel)]="startDateObj" />
        <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
        <mat-datepicker #picker></mat-datepicker>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Timezone</mat-label>
        <input type="text" matInput [formControl]="timezoneControl" [matAutocomplete]="auto" />
        <mat-autocomplete #auto="matAutocomplete" autoActiveFirstOption>
          <mat-option *ngFor="let t of filteredTimezones | async" [value]="t">{{ t }}</mat-option>
        </mat-autocomplete>
      </mat-form-field>

      <div class="flex gap-2">
        <mat-form-field appearance="outline" class="flex-1">
          <mat-label>Start Time</mat-label>
          <input matInput type="time" [(ngModel)]="rule.startTime" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="flex-1">
          <mat-label>End Time</mat-label>
          <input matInput type="time" [(ngModel)]="rule.endTime" />
        </mat-form-field>
      </div>

      <div *ngIf="rule.frequency === 'WEEKLY'">
        <mat-label class="text-sm font-medium">📅 Select Weekdays</mat-label>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            mat-stroked-button
            type="button"
            *ngFor="let d of weekdays; let i = index"
            [class.mat-primary]="isWeekdaySelected(i)"
            [color]="isWeekdaySelected(i) ? 'primary' : 'default'"
            (click)="toggleWeekday(i)"
            matTooltip="Toggle {{ d }}">
            {{ d }}
          </button>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <mat-slide-toggle [(ngModel)]="showEndOptions">
          <mat-icon class="mr-2">event_busy</mat-icon>
          End Options
        </mat-slide-toggle>
      </div>

      <div *ngIf="showEndOptions" class="grid gap-2 p-2 border border-gray-300 rounded bg-gray-50 dark-theme:bg-gray-900">
        <mat-form-field appearance="outline">
          <mat-label>End Condition</mat-label>
          <mat-select [(ngModel)]="rule.endCondition">
            <mat-option value="NEVER">Never</mat-option>
            <mat-option value="ON_DATE">On date</mat-option>
            <mat-option value="AFTER_OCCURRENCES">After N occurrences</mat-option>
          </mat-select>
        </mat-form-field>

        <div *ngIf="rule.endCondition === 'ON_DATE'">
          <mat-form-field appearance="outline">
            <mat-label>End Date</mat-label>
            <input matInput [matDatepicker]="endPicker" [(ngModel)]="endDateObj" />
            <mat-datepicker-toggle matSuffix [for]="endPicker"></mat-datepicker-toggle>
            <mat-datepicker #endPicker></mat-datepicker>
          </mat-form-field>
        </div>

        <div *ngIf="rule.endCondition === 'AFTER_OCCURRENCES'">
          <mat-form-field appearance="outline">
            <mat-label>Number of Occurrences</mat-label>
            <input matInput type="number" [(ngModel)]="rule.occurrences" min="1" />
          </mat-form-field>
        </div>
      </div>

      <div class="pt-4 flex items-center gap-2 border-t">
        <button 
          mat-raised-button 
          color="primary" 
          (click)="emitRule()"
          matTooltip="Generate timeslots based on the rule">
          <mat-icon class="mr-1">play_circle</mat-icon>
          Generate
        </button>
        <button 
          mat-stroked-button 
          color="accent" 
          (click)="saveRule()" 
          [disabled]="saving"
          matTooltip="Save this rule to backend">
          <mat-icon class="mr-1">save</mat-icon>
          Save
        </button>
        <mat-progress-spinner *ngIf="saving" diameter="20" mode="indeterminate"></mat-progress-spinner>
      </div>
    </div>
  </div>
  `,
        
})
export class RecurrenceFormComponent {
  @Output() ruleChange = new EventEmitter<RecurrenceRule>();
  @Output() saved = new EventEmitter<any>();

  rule: RecurrenceRule = {
    frequency: 'WEEKLY',
    interval: 1,
    weekdays: [1],
    startTime: '09:00',
    endTime: '10:00',
    startDate: new Date().toISOString().slice(0, 10),
    endCondition: 'NEVER',
  } as RecurrenceRule;

  weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  showEndOptions = false;
  startDateObj = new Date(this.rule.startDate);
  endDateObj: Date | null = null;
  timezones: string[] = [];
  timezoneControl: FormControl<string | null> = new FormControl<string | null>('');
  filteredTimezones!: Observable<string[]>;
  saving = false;

  private snack = inject(MatSnackBar);

  constructor(private api: ApiService) {
    try {
      // @ts-ignore: Intl.supportedValuesOf may not be available in all runtimes
      const tzs = Intl.supportedValuesOf && Intl.supportedValuesOf('timeZone');
      if (tzs && tzs.length) this.timezones = tzs;
    } catch {
      this.timezones = [
        DateTime.local().zoneName,
        'UTC',
        'America/New_York',
        'America/Los_Angeles',
        'Europe/London',
        'Europe/Berlin',
        'Asia/Kolkata',
        'Asia/Tokyo',
      ];
    }

    if (!this.rule.timezone) this.rule.timezone = DateTime.local().zoneName;
    this.timezoneControl.setValue(this.rule.timezone ?? null);

    this.filteredTimezones = this.timezoneControl.valueChanges.pipe(
      startWith(this.rule.timezone ?? ''),
      map((val: string | null) => {
        const q = (val || '').toLowerCase();
        return this.timezones.filter((t) => t.toLowerCase().includes(q)).slice(0, 50);
      })
    );
  }

  emitRule() {
    const [sh, sm] = this.rule.startTime.split(':').map(Number);
    const [eh, em] = this.rule.endTime.split(':').map(Number);
    if (eh < sh || (eh === sh && em <= sm)) {
      alert('End time must be after start time');
      return;
    }

    if (this.startDateObj) this.rule.startDate = this.startDateObj.toISOString().slice(0, 10);
    if (this.endDateObj) this.rule.endDate = this.endDateObj.toISOString().slice(0, 10);
    this.ruleChange.emit({ ...this.rule });
  }

  isWeekdaySelected(i: number): boolean {
    return this.rule.weekdays?.includes(i) ?? false;
  }

  toggleWeekday(i: number) {
    this.rule.weekdays = this.rule.weekdays || [];
    const idx = this.rule.weekdays.indexOf(i);
    if (idx === -1) this.rule.weekdays.push(i);
    else this.rule.weekdays.splice(idx, 1);
  }

  async saveRule() {
    try {
      this.rule.timezone = this.timezoneControl.value || this.rule.timezone;
      this.saving = true;
      const saved = await this.api.createAppointment(this.rule);
      this.saved.emit(saved);
      this.snack.open('Saved rule', 'OK', { duration: 2000 });
    } catch (err) {
      console.error(err);
      this.snack.open('Failed to save rule', 'OK');
    } finally {
      this.saving = false;
    }
  }
}
