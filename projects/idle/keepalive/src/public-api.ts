/*
 * Public API surface of @ngrithms/idle/keepalive
 */

export { provideIdleKeepalive } from './lib/provide-idle-keepalive';
export { IdleKeepaliveService } from './lib/idle-keepalive.service';
export { KEEPALIVE_CONFIG, DEFAULT_KEEPALIVE_CONFIG } from './lib/config.token';
export type { KeepaliveConfig, ResolvedKeepaliveConfig } from './lib/keepalive-config';
