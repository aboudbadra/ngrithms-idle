import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { IdleService, IfIdleDirective } from '@ngrithms/idle';

@Component({
  selector: 'app-live-demo',
  standalone: true,
  imports: [IfIdleDirective, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .pill {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 600;
      }
      .pill--active {
        background: #dcfce7;
        color: #166534;
      }
      .pill--idle {
        background: #fef3c7;
        color: #92400e;
      }
      .pill--timedOut {
        background: #fee2e2;
        color: #991b1b;
      }
      .panel {
        font-family: 'SF Mono', Menlo, monospace;
        font-size: 14px;
      }
      .panel dt {
        color: rgba(31, 41, 55, 0.6);
        margin-top: 8px;
      }
      .alert {
        padding: 12px 16px;
        border-radius: 8px;
        margin-top: 16px;
      }
      .alert--idle {
        background: #fef3c7;
        color: #92400e;
      }
      .alert--timedOut {
        background: #fee2e2;
        color: #991b1b;
      }
    `,
  ],
  template: `
    <h1 class="demo-title">Live demo</h1>
    <p class="demo-subtitle">
      Move your mouse or press a key to reset the timer. Stop interacting to watch the state machine
      transition through <code>active → idle → timedOut</code>.
    </p>

    <div class="demo-section panel">
      <h2>Status</h2>
      <dl>
        <dt>state</dt>
        <dd>
          <span class="pill" [class]="'pill--' + idle.state()">{{ idle.state() }}</span>
        </dd>
        <dt>countdown</dt>
        <dd>{{ idle.countdown() }}s</dd>
        <dt>last activity</dt>
        <dd>{{ idle.lastActivity() | date: 'HH:mm:ss.SSS' }}</dd>
      </dl>

      <button class="demo-btn demo-btn--primary" (click)="idle.reset()">Reset</button>

      <div class="alert alert--idle" *ngrIfIdle>
        Looks like you stepped away. {{ idle.countdown() }}s until timeout.
      </div>
      <div class="alert alert--timedOut" *ngrIfIdle="'timedOut'">
        Session timed out. Hit Reset to start over.
      </div>
    </div>

    <div class="demo-section">
      <h2>Config used on this page</h2>
      <pre><code>provideIdle({{ '{' }}
  idleAfter: 30_000,   // 30s of silence → idle
  timeout: 15_000,     // 15s of idle → timedOut
{{ '}' }})</code></pre>
    </div>
  `,
})
export class LiveDemoComponent {
  protected readonly idle = inject(IdleService);
}
