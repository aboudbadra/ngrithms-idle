# Changelog

All notable changes to `@ngrithms/idle` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.1] — 2026-05-19

Tarball fix for `@ngrithms/idle/keepalive` on Angular 17. Adds the previously-missing Angular compatibility matrix workflow.

### Fixed

- **`@ngrithms/idle/keepalive` now resolves on Angular 17's default `moduleResolution: "node"` config.** ng-packagr auto-emits a `.npmignore` containing `**/package.json`, which stripped `keepalive/package.json` from the published tarball. Without that subpath manifest, Angular 17 apps (whose default `ng new` tsconfig still uses legacy `"node"` resolution) failed at build time with `Cannot find module '@ngrithms/idle/keepalive'`. Angular 18+ users on `"bundler"` resolution were unaffected because they resolved via the `exports` map in the root manifest. The postbuild script now deletes the auto-generated `.npmignore` before publish, so the secondary-entry manifest survives and the package works under both resolution modes — no tsconfig changes required in user apps.

### Added

- **`compat-matrix.yml` workflow.** Scaffolds a throwaway Angular CLI app on every supported Angular major (17 → 21), installs the packed library, wires up `provideIdle`, `IdleService`, `IfIdleDirective`, and `provideIdleKeepalive`, and builds a production bundle. Catches secondary-entry-point breakage and Angular-version compatibility issues before users do.

## [0.4.0] — 2026-05-16

System-sleep behavior is now configurable, and the README is the real documentation surface — a comprehensive rewrite that npm-page visitors can actually use.

### Added

- **`onSystemSleep: 'timeout' | 'pause'` config** (default `'timeout'`, preserves v0.3 behavior). `'pause'` shifts the relevant anchor timestamp forward by the detected sleep duration so the idle counter effectively pauses through sleep and resumes on wake. Applies in both phases: sleep across the `ACTIVE → IDLE` boundary shifts `lastActivity` and reschedules; sleep during the countdown shifts `idleStartedAt` and continues counting rather than snapping. Useful for laptop-with-lid scenarios where closing the lid shouldn't terminate a session.

### Documentation

- **Library README rewritten end-to-end.** What was a 47-line placeholder is now the real docs surface: positioning vs `@ng-idle/core`, install + peer range, quick-start with template, state machine concept with an ASCII diagram, full API reference, every config option in a table with default and rationale, six worked recipes (auto-logout, are-you-still-there modal, autosave-via-two-phases on one service, pause real-time polling, AFK indicator, keepalive cross-link), multi-tab vs multi-browser FAQ section that explains the fundamental cross-process limitation honestly, system-sleep section, keepalive section, SSR note, comparison table.
- Root workspace README now points at the lib README as the canonical surface and lists the secondary entry point in the layout diagram.

### Tests

- 29 passing (up from 27). New: `onSystemSleep: 'pause'` doesn't snap during the IDLE window and resumes from the shifted anchor; `'pause'` doesn't snap during the ACTIVE phase, shifts `lastActivity` forward, and reschedules.

### Deferred

- v1.0 is the next planned release — API freeze after external feedback round, with the deferred items from earlier versions reconsidered (named instances, expanded keepalive options) only if real use cases surface.

## [0.3.0] — 2026-05-16

Cross-tab semantics rounded out, and a new `@ngrithms/idle/keepalive` companion entry point keeps the server's session expiry in lockstep with the client's idle state.

### Added

- **`crossTabTimeout` (default `true`).** A `TIMED_OUT` transition in any tab is broadcast and propagates to every listening tab. Closes the asymmetry where Tab A timing out while Tab B happened to be the active one would leave Tab B alive with a "fresh" session — the auto-logout intent applies to the whole app, not whichever tab happened to lose the race. Set to `false` for genuinely per-tab idle (rare).
- **`crossTabReset` (default `true`).** Calling `reset()` in any tab is broadcast and returns every listening tab to `'active'`. Single "Stay signed in" click now revives all tabs at once.
- **`crossTabRevival` (default `false`, opt-in).** When on, a remote activity message arriving in a `'timedOut'` tab calls `reset()` on it. For apps that treat idle as a soft prompt rather than a hard logout. Default off preserves the "TIMED_OUT is terminal" contract for the auto-logout case.
- **New `@ngrithms/idle/keepalive` secondary entry point.** Ships in the same npm package as a separate import path:
  ```ts
  import { provideIdleKeepalive } from '@ngrithms/idle/keepalive';
  providers: [
    provideIdle({ idleAfter: 5 * 60_000, timeout: 30_000 }),
    provideIdleKeepalive({ url: '/api/keepalive', intervalSeconds: 60 }),
  ];
  ```
  Pings the configured URL while `state() === 'active'`, stops while it isn't. Keeps server-side session expiry synchronised with client-side idle so users who read or type for long stretches don't get 401s from a silently-expired backend session. Fetch-based, SSR-safe, configurable method / credentials / headers. Best-effort — non-2xx responses and network errors are silently swallowed.

### Tests

- 27 passing (up from 15). New: cross-tab timeout broadcasts and applies, cross-tab reset broadcasts and applies, `crossTabRevival` off vs on, no re-broadcast of received `timedOut` / `reset` messages, keepalive pings on interval / stops on idle / no-op on server.

### Behavior change

- `crossTabTimeout` ships **on by default**. Apps on v0.2 that relied on per-tab independence (no consumers exist yet, given this lib is brand-new) need `crossTabTimeout: false` to restore that.

### Deferred (planned for v0.4)

- `onSystemSleep: 'timeout' | 'pause'` config — current behavior is always `'timeout'` (snap on detected wall-clock skew); the `'pause'` mode would shift anchor timestamps forward by the sleep duration instead.
- README "Recipes" section with the six headline use cases, including the two-phase autosave + logout pattern that uses one service to cover both timers.

## [0.2.0] — 2026-05-15

Cross-tab and system-sleep awareness. Two-tab idle no longer drifts apart, and a laptop closing/reopening mid-countdown no longer leaves the user in a stale "Are you still there?" prompt.

### Added

- **Multi-tab sync via `BroadcastChannel('ngrithms-idle')`**. With `multiTabSync: true` (the default), user activity in any tab is broadcast and resets the timer in every listening tab. Single shared channel name, single message shape (`{ type: 'activity', t: number }`). Loop-free — messages received from the channel never re-broadcast. Feature-detected (`typeof BroadcastChannel !== 'undefined'`) so the lib remains safe in environments without the API. Channel is closed in `stop()` and on `DestroyRef`.
- **Sleep watchdog.** During the IDLE countdown, the 1 Hz tick checks the wall-clock gap to its previous fire. If the gap exceeds 2× the expected interval, the system likely slept (or the tab was hard-throttled) — the service snaps directly to `'timedOut'` instead of resuming a stale countdown. Catches the laptop-sleep case where the browser pauses `setInterval` while the lid is closed and resumes minutes or hours later.
- **Cleaner active→idle anchoring.** `enterIdle()` now sets `idleStartedAt = lastActivity + idleAfter` rather than `Date.now()`. If the system slept across the ACTIVE→IDLE transition, the first countdown tick correctly detects that the entire timeout window has already elapsed and snaps to `'timedOut'` immediately.

### Tests

- 15 passing (up from 11). New: watchdog detects 10-min wall-clock jump during a 30 s timeout window; multi-tab activity in one channel instance resets state in another; remote-received messages are not re-broadcast (no feedback loop).

### Deferred (planned for v0.3)

- `@ngrithms/idle/keepalive` secondary entry point — server pinger that runs while the user is active.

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
