import { Component, HostBinding, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RecurrenceFormComponent } from '../recurrence-form/recurrence-form.component';
import { TimeslotPreviewComponent } from '../timeslot-preview/timeslot-preview.component';
import { TimeslotService } from '../../services/timeslot.service';
import { ApiService } from '../../../../core/services/api.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { SharedMaterialModule } from '../../../../shared/material.module';

@Component({
  selector: 'app-scheduler',
  standalone: true,
  imports: [CommonModule, RecurrenceFormComponent, TimeslotPreviewComponent, SharedMaterialModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="max-w-4xl mx-auto rounded shadow p-0 overflow-hidden" [class.dark-theme]="isDark">
    <mat-toolbar color="primary">
      <span class="text-xl font-bold">📅 Task Scheduler</span>
      <span class="flex-1"></span>
      <button mat-raised-button (click)="onExport()" class="mr-2" matTooltip="Export all appointments">
        <mat-icon class="mr-1">download</mat-icon>
        Export
      </button>
      <button mat-raised-button color="warn" (click)="onClear()" class="mr-2" matTooltip="Clear all data">
        <mat-icon class="mr-1">delete</mat-icon>
        Clear
      </button>
      <mat-slide-toggle [checked]="isDark" (change)="toggleTheme($any($event).checked)" matTooltip="Toggle dark mode">
        <mat-icon>dark_mode</mat-icon>
      </mat-slide-toggle>
    </mat-toolbar>
    <div class="p-4 bg-white dark-theme:bg-gray-800">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <app-recurrence-form (ruleChange)="onRule($event)" (saved)="onSaved($event)"></app-recurrence-form>
        <app-timeslot-preview [slots]="slots" [timezone]="currentRule?.timezone"></app-timeslot-preview>
      </div>
      <div class="mt-4">
        <h4 class="mb-2 text-lg font-semibold">📋 Saved Rules</h4>
        <mat-list>
          <mat-list-item *ngFor="let r of savedRules">
            <div class="flex-1">{{ r.title || r.id }} — {{ r.frequency }} @ {{ r.startTime }} ({{ r.timezone || 'local' }})</div>
            <button mat-stroked-button color="primary" (click)="loadRule(r)" [disabled]="loadingSaved" matTooltip="Load this rule">
              <mat-icon class="mr-1">load</mat-icon>
              Load
            </button>
            <button mat-stroked-button color="warn" (click)="deleteRule(r)" [disabled]="loadingSaved" matTooltip="Delete this rule" class="ml-2">
              <mat-icon class="mr-1">delete</mat-icon>
              Delete
            </button>
          </mat-list-item>
        </mat-list>
        <div *ngIf="loadingSaved" class="mt-2 flex items-center gap-2">
          <mat-progress-spinner diameter="18" mode="indeterminate"></mat-progress-spinner>
          <div class="text-sm">Updating…</div>
        </div>
      </div>
    </div>
  </div>
  `,
})
export class SchedulerRootComponent {
  slots: any[] = [];
  currentRule: any = null;
  savedRules: any[] = [];
  isDark = false;
  loadingSaved = false;
  private snack = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private cdr = inject(ChangeDetectorRef);

  constructor(private ts: TimeslotService, private api: ApiService) {
    this.slots = ts.slots();
    this.fetchSaved();
  }

  onRule(rule: any) {
    this.currentRule = rule;
    this.ts.generate(rule as any);
    this.slots = this.ts.slots();
    this.cdr.markForCheck();
  }

  async fetchSaved() {
    this.loadingSaved = true;
    this.cdr.markForCheck();
    try {
      this.savedRules = await this.api.listAppointments();
      this.cdr.markForCheck();
    } catch (e) {
      console.warn('Failed to fetch saved rules', e);
      try { this.snack.open('Failed to load saved rules', 'OK'); } catch {}
    } finally {
      this.loadingSaved = false;
      this.cdr.markForCheck();
    }
  }

  async loadRule(r: any) {
    this.currentRule = r;
    this.ts.generate(r as any);
    this.slots = this.ts.slots();
    this.cdr.markForCheck();
    try {
      if (r.id) {
        const remote = await this.api.getSlots(r.id);
        if (Array.isArray(remote) && remote.length) this.slots = remote;
        try { this.snack.open('Loaded rule slots', 'OK', { duration: 1500 }); } catch {}
        this.cdr.markForCheck();
      }
    } catch (e) {
      console.warn('Failed to fetch slots from server', e);
      try { this.snack.open('Failed to fetch slots from server', 'OK'); } catch {}
    }
  }

  async deleteRule(r: any) {
    try {
      if (r.id) {
        this.loadingSaved = true;
        this.cdr.markForCheck();
        await this.api.deleteAppointment(r.id);
        try { this.snack.open('Deleted rule', 'OK', { duration: 1500 }); } catch {}
      }
    } catch (e) {
      console.warn('Delete request failed, falling back to local removal', e);
      try { this.snack.open('Failed to delete rule', 'OK'); } catch {}
    }
    await this.fetchSaved();
    if (this.currentRule?.id === r.id) {
      this.currentRule = null;
      this.slots = [];
      this.cdr.markForCheck();
    }
  }

  async onSaved(saved: any) {
    await this.fetchSaved();
    if (saved && saved.id) {
      const found = this.savedRules.find(x => x.id === saved.id) || saved;
      if (found) this.loadRule(found);
    }
  }

  toggleTheme(v: boolean) {
    this.isDark = !!v;
    this.cdr.markForCheck();
  }

  private async promptAdminKey() {
    const savedKey = sessionStorage.getItem('admin_api_key') || '';
    let key = savedKey;
    if (!key) {
      const mod = await import('../admin-key-dialog/admin-key-dialog.component');
      const ref = this.dialog.open(mod.AdminKeyDialogComponent, { width: '360px' });
      const res: any = await firstValueFrom(ref.afterClosed());
      if (res && res.key) {
        key = res.key;
        if (res.remember) sessionStorage.setItem('admin_api_key', key);
      }
    }
    return key || undefined;
  }

  async onExport() {
    try {
      const key = await this.promptAdminKey();
      const text = await this.api.exportAppointments(key);
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'appointments.json';
      a.click();
      URL.revokeObjectURL(url);
      try { this.snack.open('Exported appointments', 'OK', { duration: 1500 }); } catch {}
    } catch (e) {
      console.error(e);
      try { this.snack.open('Export failed', 'OK'); } catch {}
    }
  }

  async onClear() {
    if (!confirm('Are you sure you want to clear all appointments? This cannot be undone.')) return;
    try {
      const key = await this.promptAdminKey();
      const ok = await this.api.clearAppointments(key);
      if (ok) {
        await this.fetchSaved();
        try { this.snack.open('Cleared all appointments', 'OK', { duration: 1500 }); } catch {}
      } else {
        try { this.snack.open('Clear failed', 'OK'); } catch {}
      }
    } catch (e) {
      console.error(e);
      try { this.snack.open('Clear failed', 'OK'); } catch {}
    }
  }
}
