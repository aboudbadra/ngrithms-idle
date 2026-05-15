import { InjectionToken } from '@angular/core';
import type { ResolvedIdleConfig } from '../types/idle-config';

/** Resolved idle configuration. Always returns a fully-defaulted object. */
export const IDLE_CONFIG = new InjectionToken<ResolvedIdleConfig>('IDLE_CONFIG');

export const DEFAULT_IDLE_CONFIG: ResolvedIdleConfig = {
  idleAfter: 5 * 60_000,
  timeout: 30_000,
  pauseWhenHidden: true,
  multiTabSync: true,
  crossTabTimeout: true,
  crossTabReset: true,
  crossTabRevival: false,
  onSystemSleep: 'timeout',
  events: ['mousemove', 'keydown', 'touchstart', 'scroll', 'click', 'wheel'],
  throttleMs: 250,
  autoStart: true,
};
