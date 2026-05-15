# @ngrithms/idle

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> ⚠️ Pre-release. v0.0.0 scaffold — public API is materialised but the state machine is not yet implemented. v0.1.0 is the first useful release.

Signal-first user-inactivity detector for Angular 17+. Standalone components, signals primary, observables as bridges, SSR-safe, zero runtime dependencies.

## Install

```bash
npm install @ngrithms/idle
```

## Quick start

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideIdle } from '@ngrithms/idle';

export const appConfig: ApplicationConfig = {
  providers: [
    provideIdle({
      idleAfter: 5 * 60_000,  // ms before transitioning ACTIVE → IDLE
      timeout: 30_000,        // ms before transitioning IDLE → TIMED_OUT
    }),
  ],
};
```

```ts
// any component
import { inject } from '@angular/core';
import { IdleService } from '@ngrithms/idle';

const idle = inject(IdleService);

idle.state();          // Signal<'active' | 'idle' | 'timedOut'>
idle.countdown();      // Signal<number>  seconds left in timeout window
idle.lastActivity();   // Signal<number>  Date.now()
idle.onTimeout.subscribe(() => /* log out */);
```

## License

MIT
