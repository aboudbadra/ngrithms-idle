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
