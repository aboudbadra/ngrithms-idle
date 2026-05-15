import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { DEFAULT_IDLE_CONFIG, IDLE_CONFIG } from '../tokens/config.token';
import type { IdleConfig } from '../types/idle-config';

/**
 * Register `@ngrithms/idle` for the application.
 *
 * ```ts
 * // app.config.ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideIdle({ idleAfter: 5 * 60_000, timeout: 30_000 })],
 * };
 * ```
 */
export function provideIdle(config: IdleConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: IDLE_CONFIG,
      useValue: { ...DEFAULT_IDLE_CONFIG, ...config },
    },
  ]);
}
