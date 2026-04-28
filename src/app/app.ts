import { Component } from '@angular/core';
import { SchedulerRootComponent } from './features/scheduler/components/scheduler-root/scheduler-root.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SchedulerRootComponent],
  template: '<app-scheduler></app-scheduler>',
  styleUrl: './app.css',
})
export class App {}
