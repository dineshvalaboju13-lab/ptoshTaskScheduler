import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
  selector: 'app-admin-key-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatFormFieldModule, MatInputModule, FormsModule, MatButtonModule, MatCheckboxModule],
  template: `
  <h2 mat-dialog-title>Admin API Key</h2>
  <mat-dialog-content>
    <mat-form-field appearance="fill" style="width:100%">
      <mat-label>API Key</mat-label>
      <input matInput [(ngModel)]="key" />
    </mat-form-field>
    <mat-checkbox [(ngModel)]="remember">Remember key for session</mat-checkbox>
  </mat-dialog-content>
  <mat-dialog-actions align="end">
    <button mat-button (click)="cancel()">Cancel</button>
    <button mat-raised-button color="primary" (click)="ok()">OK</button>
  </mat-dialog-actions>
  `,
})
export class AdminKeyDialogComponent {
  key = '';
  remember = false;

  private ref = inject(MatDialogRef) as MatDialogRef<AdminKeyDialogComponent>;

    ok() {
      this.ref.close({ key: this.key, remember: this.remember });
    }
    cancel() {
      this.ref.close(null);
    }
}
