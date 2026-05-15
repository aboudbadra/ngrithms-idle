/*
 * Public API surface of @ngrithms/idle
 */

// Setup
export { provideIdle } from './lib/providers/provide-idle';

// Service
export { IdleService } from './lib/services/idle.service';

// Directive
export { IfIdleDirective } from './lib/directives/if-idle.directive';

// Tokens — for advanced override
export { IDLE_CONFIG, DEFAULT_IDLE_CONFIG } from './lib/tokens/config.token';

// Types
export type { IdleConfig, ResolvedIdleConfig, IdleState } from './lib/types/idle-config';
