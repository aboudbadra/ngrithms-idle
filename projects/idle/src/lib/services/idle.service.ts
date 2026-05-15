import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  inject,
  signal,
  type Signal,
} from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { IDLE_CONFIG } from '../tokens/config.token';
import type { IdleState } from '../types/idle-config';

interface WiredListener {
  target: EventTarget;
  type: string;
  handler: EventListener;
}

type SyncMessage =
  | { type: 'activity'; t: number }
  | { type: 'timedOut'; t: number }
  | { type: 'reset'; t: number };

const BROADCAST_CHANNEL_NAME = 'ngrithms-idle';
const COUNTDOWN_TICK_MS = 1000;

/**
 * Tracks user activity and transitions between `'active' | 'idle' | 'timedOut'`.
 *
 * State machine:
 *
 *   ACTIVE  --(idleAfter ms quiet)-->  IDLE  --(timeout ms quiet)-->  TIMED_OUT
 *      ^------------------- interrupt -------------------|
 *
 * Activity after `'timedOut'` does NOT auto-restart — callers must invoke `reset()`.
 *
 * Multi-tab sync (`multiTabSync: true`): activity in any tab is broadcast over a
 * `BroadcastChannel('ngrithms-idle')` and resets the timer in every listening tab.
 * State transitions sync too — `crossTabTimeout` propagates `'timedOut'` to all tabs
 * (default on), `crossTabReset` propagates `reset()` calls (default on), and
 * `crossTabRevival` lets remote activity revive a timed-out tab (default off).
 *
 * Sleep watchdog: if the 1 Hz countdown tick sees a wall-clock gap of more than
 * 2× the expected tick interval, the system likely slept — snap to TIMED_OUT.
 */
@Injectable({ providedIn: 'root' })
export class IdleService {
  private readonly config = inject(IDLE_CONFIG);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _state = signal<IdleState>('active');
  private readonly _countdown = signal<number>(0);
  private readonly _lastActivity = signal<number>(Date.now());
  private readonly _interrupts = signal<readonly string[]>([]);

  private readonly idleStart$ = new Subject<void>();
  private readonly timeoutEvent$ = new Subject<void>();
  private readonly interrupt$ = new Subject<void>();

  readonly state: Signal<IdleState> = this._state.asReadonly();
  readonly countdown: Signal<number> = this._countdown.asReadonly();
  readonly lastActivity: Signal<number> = this._lastActivity.asReadonly();
  readonly interrupts: Signal<readonly string[]> = this._interrupts.asReadonly();

  readonly onIdleStart: Observable<void> = this.idleStart$.asObservable();
  readonly onTimeout: Observable<void> = this.timeoutEvent$.asObservable();
  readonly onInterrupt: Observable<void> = this.interrupt$.asObservable();

  private watching = false;
  private idleTimerId: ReturnType<typeof setTimeout> | null = null;
  private countdownIntervalId: ReturnType<typeof setInterval> | null = null;
  private idleStartedAt: number | null = null;
  private lastThrottleFire = 0;
  private hiddenAt: number | null = null;
  private lastTickAt: number | null = null;
  private listeners: WiredListener[] = [];
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (this.isBrowser && this.config.autoStart) {
      this.watch();
    }
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  watch(): void {
    if (!this.isBrowser || this.watching) return;
    this.watching = true;

    const activityHandler: EventListener = () => this.handleLocalActivity();
    for (const type of this.config.events) {
      this.document.addEventListener(type, activityHandler, { passive: true });
      this.listeners.push({ target: this.document, type, handler: activityHandler });
    }

    if (this.config.pauseWhenHidden) {
      const visibilityHandler: EventListener = () => this.handleVisibilityChange();
      this.document.addEventListener('visibilitychange', visibilityHandler);
      this.listeners.push({
        target: this.document,
        type: 'visibilitychange',
        handler: visibilityHandler,
      });
    }

    if (this.config.multiTabSync && typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      this.channel.onmessage = (e: MessageEvent) => this.handleRemoteMessage(e.data);
    }

    this._interrupts.set([...this.config.events]);
    this._lastActivity.set(Date.now());
    this.scheduleIdleTransition();
  }

  stop(): void {
    this.watching = false;
    this.clearTimers();
    for (const { target, type, handler } of this.listeners) {
      target.removeEventListener(type, handler);
    }
    this.listeners = [];
    if (this.channel !== null) {
      this.channel.close();
      this.channel = null;
    }
    this._interrupts.set([]);
    this.hiddenAt = null;
  }

  reset(): void {
    this.resetLocal();
    if (this.config.crossTabReset) {
      this.broadcast({ type: 'reset', t: Date.now() });
    }
  }

  private resetLocal(): void {
    this.clearTimers();
    this._state.set('active');
    this._countdown.set(0);
    this._lastActivity.set(Date.now());
    this.idleStartedAt = null;
    this.hiddenAt = null;
    if (this.watching) {
      this.scheduleIdleTransition();
    }
  }

  private handleLocalActivity(): void {
    const now = Date.now();
    if (now - this.lastThrottleFire < this.config.throttleMs) return;
    this.lastThrottleFire = now;
    this.applyActivity(now, true);
  }

  private handleRemoteMessage(data: unknown): void {
    if (!data || typeof data !== 'object') return;
    const msg = data as Partial<SyncMessage>;
    switch (msg.type) {
      case 'activity':
        if (this._state() === 'timedOut') {
          // Default: terminal. Opt-in: remote activity revives a timed-out tab.
          if (!this.config.crossTabRevival) return;
          this.resetLocal();
        }
        this.applyActivity(Date.now(), false);
        return;
      case 'timedOut':
        if (this._state() === 'timedOut') return;
        this.enterTimedOutLocal();
        return;
      case 'reset':
        this.resetLocal();
        return;
    }
  }

  private applyActivity(now: number, broadcast: boolean): void {
    // Activity after timeout does not auto-restart — caller must reset() explicitly.
    if (this._state() === 'timedOut') return;

    this._lastActivity.set(now);
    this.interrupt$.next();

    if (this._state() === 'idle') {
      this._state.set('active');
      this.idleStartedAt = null;
      if (this.countdownIntervalId !== null) {
        clearInterval(this.countdownIntervalId);
        this.countdownIntervalId = null;
      }
      this._countdown.set(0);
    }

    this.scheduleIdleTransition();

    if (broadcast) {
      this.broadcast({ type: 'activity', t: now });
    }
  }

  private broadcast(msg: SyncMessage): void {
    if (this.channel !== null) {
      this.channel.postMessage(msg);
    }
  }

  private handleVisibilityChange(): void {
    if (!this.isBrowser) return;
    if (this.document.hidden) {
      if (this._state() === 'timedOut') return;
      this.hiddenAt = Date.now();
      this.clearTimers();
    } else if (this.hiddenAt !== null) {
      const pauseDuration = Date.now() - this.hiddenAt;
      this.hiddenAt = null;

      if (this._state() === 'active') {
        this._lastActivity.update((t) => t + pauseDuration);
        this.scheduleIdleTransition();
      } else if (this._state() === 'idle' && this.idleStartedAt !== null) {
        this.idleStartedAt += pauseDuration;
        this.startCountdown();
      }
    }
  }

  private scheduleIdleTransition(): void {
    if (this.idleTimerId !== null) clearTimeout(this.idleTimerId);
    const elapsed = Date.now() - this._lastActivity();
    const remaining = Math.max(0, this.config.idleAfter - elapsed);
    const expectedFireAt = Date.now() + remaining;
    this.idleTimerId = setTimeout(() => {
      this.idleTimerId = null;
      // Detect sleep spanning the ACTIVE → IDLE boundary. If the timer fired
      // significantly later than scheduled, the system was likely asleep.
      const skew = Date.now() - expectedFireAt;
      if (skew > 2 * COUNTDOWN_TICK_MS && this.config.onSystemSleep === 'pause') {
        // Sleep doesn't count toward elapsed — shift lastActivity forward and
        // reschedule. If the original window has now fully elapsed even after the
        // shift, the new setTimeout(remaining=0) fires immediately and enters IDLE.
        this._lastActivity.update((t) => t + skew);
        this.scheduleIdleTransition();
        return;
      }
      this.enterIdle();
    }, remaining);
  }

  private enterIdle(): void {
    this._state.set('idle');
    // Anchor to when idle conceptually started (lastActivity + idleAfter) rather
    // than to Date.now(). If the system slept across the ACTIVE → IDLE boundary,
    // this lets the first countdown tick correctly detect that the timeout window
    // has already elapsed and snap to TIMED_OUT.
    this.idleStartedAt = this._lastActivity() + this.config.idleAfter;
    this.idleStart$.next();
    this.startCountdown();
  }

  private startCountdown(): void {
    if (this.countdownIntervalId !== null) clearInterval(this.countdownIntervalId);
    if (this.idleStartedAt === null) return;

    this.lastTickAt = Date.now();

    const tick = (): void => {
      if (this.idleStartedAt === null) return;
      const now = Date.now();

      // Sleep watchdog: if the wall-clock jumped much more than the expected
      // 1s tick interval, the system likely slept (or the tab was throttled
      // hard).
      if (this.lastTickAt !== null && now - this.lastTickAt > 2 * COUNTDOWN_TICK_MS) {
        if (this.config.onSystemSleep === 'pause' && this.idleStartedAt !== null) {
          // Shift the idle anchor forward by the pause duration so the timeout
          // window picks up where it left off, rather than snapping.
          const pauseDuration = now - this.lastTickAt - COUNTDOWN_TICK_MS;
          this.idleStartedAt += pauseDuration;
          this.lastTickAt = now;
          // Fall through to normal tick logic below with the adjusted anchor.
        } else {
          this.enterTimedOut();
          return;
        }
      } else {
        this.lastTickAt = now;
      }

      const elapsed = now - this.idleStartedAt;
      const remaining = Math.max(0, this.config.timeout - elapsed);
      this._countdown.set(Math.ceil(remaining / COUNTDOWN_TICK_MS));
      if (remaining <= 0) {
        this.enterTimedOut();
      }
    };

    tick();
    this.countdownIntervalId = setInterval(tick, COUNTDOWN_TICK_MS);
  }

  private enterTimedOut(): void {
    this.enterTimedOutLocal();
    if (this.config.crossTabTimeout) {
      this.broadcast({ type: 'timedOut', t: Date.now() });
    }
  }

  private enterTimedOutLocal(): void {
    this._state.set('timedOut');
    this._countdown.set(0);
    this.idleStartedAt = null;
    this.lastTickAt = null;
    if (this.countdownIntervalId !== null) {
      clearInterval(this.countdownIntervalId);
      this.countdownIntervalId = null;
    }
    if (this.idleTimerId !== null) {
      clearTimeout(this.idleTimerId);
      this.idleTimerId = null;
    }
    this.timeoutEvent$.next();
  }

  private clearTimers(): void {
    if (this.idleTimerId !== null) {
      clearTimeout(this.idleTimerId);
      this.idleTimerId = null;
    }
    if (this.countdownIntervalId !== null) {
      clearInterval(this.countdownIntervalId);
      this.countdownIntervalId = null;
    }
    this.lastTickAt = null;
  }
}
