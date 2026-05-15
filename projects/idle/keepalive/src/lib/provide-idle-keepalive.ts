import {
  ENVIRONMENT_INITIALIZER,
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';
import { DEFAULT_KEEPALIVE_CONFIG, KEEPALIVE_CONFIG } from './config.token';
import { IdleKeepaliveService } from './idle-keepalive.service';
import type { KeepaliveConfig } from './keepalive-config';

/**
 * Register the keepalive companion to `provideIdle`.
 *
 * Pings `url` every `intervalSeconds` while the user is `'active'`, stops pinging
 * once they go `'idle'` or `'timedOut'`. Pair with `provideIdle({...})` from
 * `@ngrithms/idle` in the same `ApplicationConfig`.
 *
 * ```ts
 * providers: [
 *   provideIdle({ idleAfter: 5 * 60_000, timeout: 30_000 }),
 *   provideIdleKeepalive({ url: '/api/keepalive', intervalSeconds: 60 }),
 * ]
 * ```
 */
export function provideIdleKeepalive(config: KeepaliveConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: KEEPALIVE_CONFIG,
      useValue: { ...DEFAULT_KEEPALIVE_CONFIG, ...config },
    },
    {
      provide: ENVIRONMENT_INITIALIZER,
      multi: true,
      useValue: () => inject(IdleKeepaliveService),
    },
  ]);
}
