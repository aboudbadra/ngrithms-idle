import { Injectable, inject, signal, type Signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { IDLE_CONFIG } from '../tokens/config.token';
import type { IdleState } from '../types/idle-config';

/**
 * Tracks user activity and transitions between `'active' | 'idle' | 'timedOut'`.
 *
 * v0.0.0: scaffold only. The state machine, BroadcastChannel sync, page-visibility
 * pause, and sleep-watchdog are not wired up yet — those land in v0.1.0.
 */
@Injectable({ providedIn: 'root' })
export class IdleService {
  protected readonly config = inject(IDLE_CONFIG);

  private readonly _state = signal<IdleState>('active');
  private readonly _countdown = signal<number>(0);
  private readonly _lastActivity = signal<number>(Date.now());

  private readonly idleStart$ = new Subject<void>();
  private readonly timeoutEvent$ = new Subject<void>();
  private readonly interrupt$ = new Subject<void>();

  readonly state: Signal<IdleState> = this._state.asReadonly();
  readonly countdown: Signal<number> = this._countdown.asReadonly();
  readonly lastActivity: Signal<number> = this._lastActivity.asReadonly();

  readonly onIdleStart: Observable<void> = this.idleStart$.asObservable();
  readonly onTimeout: Observable<void> = this.timeoutEvent$.asObservable();
  readonly onInterrupt: Observable<void> = this.interrupt$.asObservable();

  reset(): void {
    /* v0.1 */
  }

  watch(): void {
    /* v0.1 */
  }

  stop(): void {
    /* v0.1 */
  }
}
