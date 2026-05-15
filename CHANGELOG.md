# Changelog

All notable changes to `@ngrithms/idle` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-05-15

First useful release. The state machine and listener wiring promised by the v0.0.0 scaffold are now live.

### Added

- **`IdleService` state machine.** Transitions `ACTIVE → IDLE → TIMED_OUT` driven by user activity events. Activity after `TIMED_OUT` does NOT auto-restart — callers must invoke `reset()`. Exposes `state()`, `countdown()`, `lastActivity()`, `interrupts()` as signals and `onIdleStart`, `onTimeout`, `onInterrupt` as observables.
- **DOM activity listener wiring.** `watch()` attaches passive listeners for the configured `events` (default: `mousemove`, `keydown`, `touchstart`, `scroll`, `click`, `wheel`) to `document`. `stop()` cleanly removes them. The service auto-starts on construction unless `autoStart: false`.
- **Leading-edge throttle** on the activity handler (configurable via `throttleMs`, default 250 ms) prevents change-detection churn on continuous mousemove streams. 100 synchronous events fire the handler at most twice.
- **1 Hz countdown** during the IDLE window via `setInterval`. `countdown()` reflects seconds remaining until `TIMED_OUT`.
- **Page Visibility pause/resume.** With `pauseWhenHidden: true` (default), the timer freezes when `document.visibilityState === 'hidden'` and resumes from the snapshot when visible. Prevents backgrounded tabs from timing out instantly due to throttled `setTimeout` / `requestAnimationFrame`.
- **SSR safety.** All DOM listeners, `document.hidden` reads, and timer scheduling are guarded by `isPlatformBrowser(inject(PLATFORM_ID))`. On the server the service returns a frozen `state = 'active'` and `watch()` is a no-op.
- **`*ngrIfIdle` structural directive** now reacts correctly to runtime state changes via Angular's `effect()` + signal-input binding. Default form (`*ngrIfIdle`) matches `'idle'`; pass `'active'` or `'timedOut'` to match other states.
- **DestroyRef cleanup.** The service tears down all listeners and timers automatically when the injector is destroyed.

### Tests

- 11 passing across 3 spec files. Service spec covers the 8 v0.1 mandates from the scope: idle transition, timeout transition, interrupt-during-idle, no-auto-restart-after-timeout, countdown decrement, page-visibility pause, server-platform no-op, throttle. Plus directive smoke test and provider config-merging tests.

### Deferred (planned for v0.2)

- BroadcastChannel multi-tab sync.
- Sleep watchdog (wall-clock skew detection for laptop-sleep / system-suspend).

### Deferred (planned for v0.3)

- `@ngrithms/idle/keepalive` secondary entry point.
