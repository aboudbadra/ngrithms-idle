import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { IdleService, IfIdleDirective } from '@ngrithms/idle';

type Tab = 'preview' | 'code';

interface ExampleSection {
  id: string;
  title: string;
  blurb: string;
}

const SECTIONS: readonly ExampleSection[] = [
  {
    id: 'state-machine',
    title: 'The state machine',
    blurb:
      'Stop interacting with the page to watch active → idle → timedOut. Move your mouse or press a key to reset back.',
  },
  {
    id: 'if-idle',
    title: '*ngrIfIdle structural directive',
    blurb:
      'Conditionally render templates per state. No subscriptions, no manual cleanup — the directive listens to the state signal and toggles the view.',
  },
  {
    id: 'programmatic',
    title: 'Programmatic — observables & signals',
    blurb:
      'Subscribe to onIdleStart / onTimeout for one-shot side effects (toasts, analytics). Read state() / countdown() / lastActivity() reactively in templates.',
  },
  {
    id: 'multi-tab',
    title: 'Multi-tab sync',
    blurb:
      'Activity in any tab resets every listening tab. Open this page in two windows and stop interacting in one — both transition together.',
  },
  {
    id: 'pause-hidden',
    title: 'Pause when hidden',
    blurb:
      'Switch to another browser tab and back — the idle clock pauses while the document is hidden and resumes from exactly where it stopped.',
  },
  {
    id: 'sleep',
    title: 'Sleep watchdog',
    blurb:
      'On laptop-lid-closed or hard tab throttling, the wall-clock skews. Snap to timedOut (default) or shift the anchor and resume the counter — your choice.',
  },
  {
    id: 'keepalive',
    title: 'Server keepalive (secondary entry)',
    blurb:
      'Ping the server while the user is active, stop while they aren\'t. Keeps your server session in lockstep with the client without the user touching the network.',
  },
  {
    id: 'custom-events',
    title: 'Custom event list',
    blurb:
      'Replace the default activity events. Want only keyboard / mouse-click as activity? Drop mousemove and scroll.',
  },
];

const CODE_STATE_MACHINE = `import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { IdleService } from '@ngrithms/idle';

@Component({
  standalone: true,
  imports: [DatePipe],
  template: \`
    <span class="pill" [class]="'pill--' + idle.state()">{{ idle.state() }}</span>
    <p>countdown: {{ idle.countdown() }}s</p>
    <p>last activity: {{ idle.lastActivity() | date: 'HH:mm:ss.SSS' }}</p>
    <button (click)="idle.reset()">Reset</button>
  \`,
})
export class StatusPanel {
  protected readonly idle = inject(IdleService);
}`;

const CODE_IF_IDLE = `<div *ngrIfIdle="'active'">All good — you're here.</div>

<div *ngrIfIdle>
  Looks like you stepped away. {{ idle.countdown() }}s until timeout.
</div>

<div *ngrIfIdle="'timedOut'">
  Session ended. <button (click)="idle.reset()">Resume</button>
</div>`;

const CODE_PROGRAMMATIC = `import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IdleService } from '@ngrithms/idle';

@Component({ /* ... */ })
export class SessionWarner {
  constructor() {
    const idle = inject(IdleService);

    idle.onIdleStart
      .pipe(takeUntilDestroyed())
      .subscribe(() => toast.warn('Are you still there?'));

    idle.onTimeout
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.authService.logout());
  }
}`;

const CODE_MULTI_TAB = `// app.config.ts — default is multiTabSync: true
provideIdle({
  idleAfter: 5 * 60_000,
  timeout: 30_000,
  multiTabSync: true,    // BroadcastChannel('ngrithms-idle')
  crossTabTimeout: true, // timedOut in any tab → all tabs
  crossTabReset: true,   // reset() in any tab → all tabs
  crossTabRevival: false // remote activity does NOT revive a timed-out tab
});`;

const CODE_PAUSE_HIDDEN = `provideIdle({
  idleAfter: 5 * 60_000,
  timeout: 30_000,
  pauseWhenHidden: true, // default
});

// While the tab is in the background:
//   - the idleAfter / timeout clock stops
//   - on focus return, both anchors shift forward by the hidden duration
//   - the countdown picks up from exactly where it left off`;

const CODE_SLEEP = `provideIdle({
  idleAfter: 5 * 60_000,
  timeout: 30_000,
  onSystemSleep: 'timeout', // default — laptop-lid scenarios snap to timedOut
});

// Alternative: 'pause' shifts both anchors forward by the detected sleep duration
provideIdle({
  idleAfter: 5 * 60_000,
  timeout: 30_000,
  onSystemSleep: 'pause',
});

// Detection: the 1 Hz countdown tick observes a wall-clock gap > 2× expected.
// In production this catches laptop-lid-closed AND aggressive tab throttling.`;

const CODE_KEEPALIVE = `// app.config.ts
import { provideIdle } from '@ngrithms/idle';
import { provideIdleKeepalive } from '@ngrithms/idle/keepalive';

export const appConfig: ApplicationConfig = {
  providers: [
    provideIdle({ idleAfter: 5 * 60_000, timeout: 30_000 }),
    provideIdleKeepalive({
      url: '/api/keepalive',
      intervalSeconds: 60,
      method: 'POST',
      withCredentials: true,
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }),
  ],
};

// The keepalive service auto-starts pinging on app init.
// Pings only fire while IdleService.state() === 'active'.`;

const CODE_CUSTOM_EVENTS = `provideIdle({
  // Only count explicit keyboard / mouse-click as activity.
  // Drops mousemove (constant noise) and scroll (passive reading).
  events: ['keydown', 'click', 'touchstart'],
  throttleMs: 250,
});

// Useful when you want a stricter "actually engaged" definition than
// the default (any pointer movement counts).`;

@Component({
  selector: 'app-examples',
  standalone: true,
  imports: [IfIdleDirective, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">Examples</h1>
    <p class="page-subtitle">
      Interactive demos of every feature. The idle service used on this page is configured with
      <code>idleAfter: 30s, timeout: 15s</code> so transitions are observable.
    </p>

    <aside class="stats">
      <div class="stats__row">
        <div class="stat">
          <span class="stat__label">state</span>
          <span class="pill" [class]="'pill--' + idle.state()">{{ idle.state() }}</span>
        </div>
        <div class="stat">
          <span class="stat__label">countdown</span>
          <span class="stat__value">{{ idle.countdown() }}s</span>
        </div>
        <div class="stat">
          <span class="stat__label">last activity</span>
          <span class="stat__value stat__value--mono">
            {{ idle.lastActivity() | date: 'HH:mm:ss' }}
          </span>
        </div>
        <div class="stat">
          <span class="stat__label">idle entries</span>
          <span class="stat__value">{{ idleEntries() }}</span>
        </div>
        <div class="stat">
          <span class="stat__label">timeouts</span>
          <span class="stat__value">{{ timeouts() }}</span>
        </div>
        <div class="stat">
          <span class="stat__label">resets</span>
          <span class="stat__value">{{ resets() }}</span>
        </div>
        <button class="stat__reset" (click)="reset()">Reset</button>
      </div>
    </aside>

    @for (section of sections; track section.id) {
      <section class="example" [id]="section.id">
        <header class="example__head">
          <h2>{{ section.title }}</h2>
          <p>{{ section.blurb }}</p>
          <div class="tabs">
            <button
              class="tabs__btn"
              [class.tabs__btn--active]="tab(section.id) === 'preview'"
              (click)="setTab(section.id, 'preview')"
            >
              Preview
            </button>
            <button
              class="tabs__btn"
              [class.tabs__btn--active]="tab(section.id) === 'code'"
              (click)="setTab(section.id, 'code')"
            >
              Code
            </button>
          </div>
        </header>

        @if (tab(section.id) === 'preview') {
          <div class="example__preview">
            @switch (section.id) {
              @case ('state-machine') {
                <div class="preview-panel">
                  <p>
                    <strong>State:</strong>
                    <span class="pill" [class]="'pill--' + idle.state()">{{ idle.state() }}</span>
                  </p>
                  <p><strong>Countdown:</strong> {{ idle.countdown() }}s</p>
                  <p>
                    <strong>Last activity:</strong>
                    <code>{{ idle.lastActivity() | date: 'HH:mm:ss.SSS' }}</code>
                  </p>
                  <button class="btn" (click)="idle.reset()">Reset</button>
                </div>
              }
              @case ('if-idle') {
                <div class="preview-panel">
                  <div class="alert alert--active" *ngrIfIdle="'active'">
                    All good — you're here.
                  </div>
                  <div class="alert alert--idle" *ngrIfIdle>
                    Looks like you stepped away. {{ idle.countdown() }}s until timeout.
                  </div>
                  <div class="alert alert--timedOut" *ngrIfIdle="'timedOut'">
                    Session ended.
                    <button class="btn btn--inline" (click)="idle.reset()">Resume</button>
                  </div>
                </div>
              }
              @case ('programmatic') {
                <div class="preview-panel">
                  <p class="muted">Subscriptions wired in this component:</p>
                  <ul class="log">
                    <li>onIdleStart fired {{ idleEntries() }} time(s)</li>
                    <li>onTimeout fired {{ timeouts() }} time(s)</li>
                    <li>last fire: <code>{{ lastFire() }}</code></li>
                  </ul>
                </div>
              }
              @case ('multi-tab') {
                <div class="preview-panel">
                  <p>
                    Open this page in a second window and place it side-by-side. Stop
                    interacting in <em>this</em> window — the other one transitions too.
                  </p>
                  <p class="muted">
                    Channel: <code>BroadcastChannel('ngrithms-idle')</code>. Activity messages
                    in either tab call the local reset on every listener. Defaults shipped:
                    <code>crossTabTimeout: true</code>, <code>crossTabReset: true</code>,
                    <code>crossTabRevival: false</code>.
                  </p>
                </div>
              }
              @case ('pause-hidden') {
                <div class="preview-panel">
                  <p>
                    Switch to another browser tab right now, wait 10 seconds, and switch back.
                    The <code>countdown()</code> picks up from where it was — not from where it
                    would have been if the timer had kept running in the background.
                  </p>
                  <p class="muted">
                    Implementation: <code>visibilitychange</code> handler clears timers on
                    hidden, shifts <code>lastActivity</code> / <code>idleStartedAt</code> forward
                    by the hidden duration on focus return.
                  </p>
                </div>
              }
              @case ('sleep') {
                <div class="preview-panel">
                  <p>
                    Hard to demo without actually closing your laptop lid — but you can simulate
                    it: open DevTools → Performance → throttle CPU 20× → wait a minute.
                  </p>
                  <p class="muted">
                    The wall-clock skew detector fires when the 1 Hz countdown tick sees a gap
                    larger than <code>2× COUNTDOWN_TICK_MS</code>. With the default
                    <code>onSystemSleep: 'timeout'</code> the state snaps to
                    <code>timedOut</code> immediately.
                  </p>
                </div>
              }
              @case ('keepalive') {
                <div class="preview-panel">
                  <p>
                    This demo doesn't ship a backend, so the preview is conceptual. The keepalive
                    service watches <code>idle.state()</code> via <code>effect()</code> and
                    auto-starts / stops a <code>setInterval</code> of fetch calls based on the
                    current state.
                  </p>
                  <p class="muted">
                    Ships as a secondary entry — if you don't import
                    <code>&#64;ngrithms/idle/keepalive</code>, nothing lands in your bundle.
                  </p>
                </div>
              }
              @case ('custom-events') {
                <div class="preview-panel">
                  <p>Currently watching these events on this page:</p>
                  <ul class="event-list">
                    @for (e of idle.interrupts(); track e) {
                      <li><code>{{ e }}</code></li>
                    }
                  </ul>
                  <p class="muted">
                    Override via <code>provideIdle(&#123; events: [...] &#125;)</code>. Note:
                    mousemove is noisy. Strict apps often drop it to require explicit clicks /
                    keystrokes.
                  </p>
                </div>
              }
            }
          </div>
        } @else {
          <pre class="code"><code>{{ codeFor(section.id) }}</code></pre>
        }
      </section>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .page-title {
        margin: 0 0 6px;
        font-size: 34px;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--ink);
      }
      .page-subtitle {
        margin: 0 0 24px;
        color: var(--ink-soft);
        font-size: 16px;
      }
      .stats {
        position: sticky;
        top: 56px;
        z-index: 20;
        margin: 0 -4px 24px;
        padding: 12px 14px;
        background: rgba(255, 255, 255, 0.86);
        backdrop-filter: saturate(140%) blur(8px);
        -webkit-backdrop-filter: saturate(140%) blur(8px);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        box-shadow: var(--shadow-sm);
      }
      .stats__row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 18px;
        font-size: 13px;
      }
      .stat {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .stat__label {
        color: var(--ink-muted);
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .stat__value {
        font-weight: 700;
        color: var(--ink);
      }
      .stat__value--mono {
        font-family: var(--font-mono);
        font-weight: 500;
        font-size: 12px;
      }
      .stat__reset {
        margin-left: auto;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 6px 10px;
        border-radius: var(--r-sm);
        border: 1px solid var(--border-strong);
        background: var(--surface);
        cursor: pointer;
      }
      .stat__reset:hover {
        background: var(--surface-muted);
      }

      .pill {
        display: inline-block;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .pill--active {
        background: var(--state-active-bg);
        color: var(--state-active-fg);
      }
      .pill--idle {
        background: var(--state-idle-bg);
        color: var(--state-idle-fg);
      }
      .pill--timedOut {
        background: var(--state-timedOut-bg);
        color: var(--state-timedOut-fg);
      }

      .example {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        margin-bottom: 16px;
        box-shadow: var(--shadow-sm);
        overflow: hidden;
        scroll-margin-top: 140px;
      }
      .example__head {
        padding: 18px 22px 0;
      }
      .example__head h2 {
        margin: 0 0 6px;
        font-size: 17px;
        font-weight: 700;
        letter-spacing: -0.005em;
      }
      .example__head p {
        margin: 0 0 14px;
        color: var(--ink-soft);
        font-size: 13.5px;
        line-height: 1.55;
      }
      .tabs {
        display: inline-flex;
        gap: 0;
        border-bottom: 1px solid var(--border);
      }
      .tabs__btn {
        font: inherit;
        font-size: 12.5px;
        font-weight: 600;
        padding: 8px 14px;
        background: none;
        border: none;
        border-bottom: 2px solid transparent;
        margin-bottom: -1px;
        color: var(--ink-muted);
        cursor: pointer;
        transition: color 120ms ease, border-color 120ms ease;
      }
      .tabs__btn:hover {
        color: var(--ink);
      }
      .tabs__btn--active {
        color: var(--brand);
        border-bottom-color: var(--brand);
      }

      .example__preview {
        padding: 18px 22px 22px;
        background: var(--surface-muted);
        border-top: 1px solid var(--border);
      }
      .preview-panel {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-md);
        padding: 16px 18px;
        font-size: 13.5px;
        line-height: 1.55;
      }
      .preview-panel p {
        margin: 0 0 10px;
      }
      .preview-panel p:last-child {
        margin-bottom: 0;
      }
      .preview-panel .muted {
        color: var(--ink-muted);
        font-size: 12.5px;
      }
      .preview-panel code {
        background: var(--surface-muted);
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 12px;
        border: 1px solid var(--border);
      }
      .btn {
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        padding: 7px 14px;
        border-radius: var(--r-sm);
        border: 1px solid var(--border-strong);
        background: var(--surface);
        cursor: pointer;
        color: var(--ink);
      }
      .btn:hover {
        background: var(--surface-muted);
      }
      .btn--inline {
        margin-left: 8px;
        padding: 4px 10px;
        font-size: 12px;
      }

      .alert {
        padding: 10px 14px;
        border-radius: var(--r-sm);
        margin-bottom: 8px;
        font-size: 13px;
      }
      .alert:last-child {
        margin-bottom: 0;
      }
      .alert--active {
        background: var(--state-active-bg);
        color: var(--state-active-fg);
      }
      .alert--idle {
        background: var(--state-idle-bg);
        color: var(--state-idle-fg);
      }
      .alert--timedOut {
        background: var(--state-timedOut-bg);
        color: var(--state-timedOut-fg);
      }

      .log {
        margin: 0;
        padding-left: 18px;
      }
      .log li {
        margin: 4px 0;
      }
      .event-list {
        list-style: none;
        margin: 0 0 10px;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .event-list li {
        background: var(--brand-soft);
        color: var(--brand-ink);
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 12px;
      }
      .event-list code {
        background: transparent;
        border: none;
        padding: 0;
        font-size: 12px;
        color: inherit;
      }

      .code {
        margin: 0;
        padding: 18px 22px;
        background: var(--surface-code);
        color: var(--surface-code-fg);
        font-size: 13px;
        line-height: 1.6;
        overflow-x: auto;
        border-top: 1px solid var(--border);
      }
      .code code {
        font-family: var(--font-mono);
      }
    `,
  ],
})
export class ExamplesComponent {
  protected readonly idle = inject(IdleService);
  protected readonly sections = SECTIONS;

  private readonly tabState = signal<Record<string, Tab>>(
    Object.fromEntries(SECTIONS.map((s) => [s.id, 'preview' as Tab])),
  );

  private readonly _idleEntries = signal(0);
  private readonly _timeouts = signal(0);
  private readonly _resets = signal(0);
  private readonly _lastFire = signal<string>('—');

  protected readonly idleEntries = this._idleEntries.asReadonly();
  protected readonly timeouts = this._timeouts.asReadonly();
  protected readonly resets = this._resets.asReadonly();
  protected readonly lastFire = this._lastFire.asReadonly();

  protected readonly tab = (id: string): Tab => this.tabState()[id] ?? 'preview';

  protected setTab(id: string, t: Tab): void {
    this.tabState.update((s) => ({ ...s, [id]: t }));
  }

  protected reset(): void {
    this._idleEntries.set(0);
    this._timeouts.set(0);
    this._resets.set(0);
    this._lastFire.set('—');
    this.idle.reset();
  }

  protected codeFor(id: string): string {
    switch (id) {
      case 'state-machine':
        return CODE_STATE_MACHINE;
      case 'if-idle':
        return CODE_IF_IDLE;
      case 'programmatic':
        return CODE_PROGRAMMATIC;
      case 'multi-tab':
        return CODE_MULTI_TAB;
      case 'pause-hidden':
        return CODE_PAUSE_HIDDEN;
      case 'sleep':
        return CODE_SLEEP;
      case 'keepalive':
        return CODE_KEEPALIVE;
      case 'custom-events':
        return CODE_CUSTOM_EVENTS;
      default:
        return '';
    }
  }

  constructor() {
    const destroyRef = inject(DestroyRef);

    const idleSub = this.idle.onIdleStart.subscribe(() => {
      this._idleEntries.update((n) => n + 1);
      this._lastFire.set(`onIdleStart @ ${new Date().toLocaleTimeString()}`);
    });
    const timeoutSub = this.idle.onTimeout.subscribe(() => {
      this._timeouts.update((n) => n + 1);
      this._lastFire.set(`onTimeout @ ${new Date().toLocaleTimeString()}`);
    });
    destroyRef.onDestroy(() => {
      idleSub.unsubscribe();
      timeoutSub.unsubscribe();
    });

    // Track resets by watching lastActivity going forward while state is 'active'
    // (a manual reset() is observable as a fresh lastActivity bump regardless of input events).
    let prevActivity = this.idle.lastActivity();
    let prevState = this.idle.state();
    effect(() => {
      const state = this.idle.state();
      const activity = this.idle.lastActivity();
      if ((prevState === 'idle' || prevState === 'timedOut') && state === 'active') {
        this._resets.update((n) => n + 1);
        this._lastFire.set(`reset @ ${new Date().toLocaleTimeString()}`);
      }
      prevState = state;
      prevActivity = activity;
    });
    // Silence unused-warning for prevActivity used inside the effect closure.
    void prevActivity;
  }
}
