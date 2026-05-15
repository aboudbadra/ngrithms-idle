import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IdleService, IfIdleDirective } from '@ngrithms/idle';

@Component({
  selector: 'app-live-demo',
  standalone: true,
  imports: [IfIdleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="demo-title">Live demo</h1>
    <p class="demo-subtitle">
      The service-state machine is a v0.0.0 stub — once v0.1.0 lands, mouse and
      keyboard activity here will live-update the panel.
    </p>

    <div class="demo-section">
      <h2>Status</h2>
      <p><strong>state:</strong> {{ idle.state() }}</p>
      <p><strong>countdown:</strong> {{ idle.countdown() }}s</p>
      <p><strong>lastActivity:</strong> {{ idle.lastActivity() }}</p>

      <button class="demo-btn" (click)="idle.reset()">Reset</button>
    </div>

    <div class="demo-section" *ngrIfIdle>
      <p>You appear to be idle…</p>
    </div>

    <div class="demo-section" *ngrIfIdle="'timedOut'">
      <p>Session timed out.</p>
    </div>
  `,
})
export class LiveDemoComponent {
  protected readonly idle = inject(IdleService);
}
