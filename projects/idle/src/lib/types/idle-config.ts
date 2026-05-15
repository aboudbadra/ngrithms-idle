/**
 * Public configuration for `@ngrithms/idle`.
 *
 * Consumed via `provideIdle({...})` at application bootstrap, available at
 * runtime via the `IDLE_CONFIG` injection token (resolved against defaults).
 */
export interface IdleConfig {
  /** Milliseconds of inactivity before the service transitions ACTIVE → IDLE. */
  idleAfter?: number;
  /** Milliseconds of further inactivity after IDLE before transitioning IDLE → TIMED_OUT. */
  timeout?: number;
  /** If true, pause the timer when the document becomes hidden. */
  pauseWhenHidden?: boolean;
  /** If true, activity in any tab resets the timer in every tab via BroadcastChannel. */
  multiTabSync?: boolean;
  /**
   * If true (default), a TIMED_OUT transition in any tab puts every listening tab into TIMED_OUT.
   * Aligns idle-as-session-expiry semantics so the user can't avoid timeout merely by being
   * active in a different tab. Requires `multiTabSync` to take effect.
   */
  crossTabTimeout?: boolean;
  /**
   * If true (default), calling `reset()` in any tab resets every listening tab back to `'active'`.
   * Lets a single "Stay signed in" click revive all tabs at once. Requires `multiTabSync`.
   */
  crossTabReset?: boolean;
  /**
   * If true (default false), a remote activity message arriving in a TIMED_OUT tab calls `reset()`
   * on it. Opt-in because most session-expiry flows want TIMED_OUT to be terminal. Apps using
   * idle as a soft prompt (not a hard logout) can flip this on. Requires `multiTabSync`.
   */
  crossTabRevival?: boolean;
  /**
   * Behavior when a system-sleep / wall-clock skew is detected (laptop lid closed,
   * tab hard-throttled). `'timeout'` (default) snaps to `'timedOut'` — assumes the
   * user was genuinely away. `'pause'` shifts the relevant anchor timestamp forward
   * by the detected sleep duration so the idle counter effectively pauses through
   * sleep and resumes on wake.
   */
  onSystemSleep?: 'timeout' | 'pause';
  /** DOM event names treated as user activity. */
  events?: readonly string[];
  /** Throttle interval (ms) for the activity handler. */
  throttleMs?: number;
  /** If true, the service starts watching immediately on construction. */
  autoStart?: boolean;
}

/** Resolved (defaults-merged) shape used internally. */
export type ResolvedIdleConfig = Required<IdleConfig>;

/** Public state machine. */
export type IdleState = 'active' | 'idle' | 'timedOut';
