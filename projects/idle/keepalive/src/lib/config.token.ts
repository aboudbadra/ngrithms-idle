import { InjectionToken } from '@angular/core';
import type { ResolvedKeepaliveConfig } from './keepalive-config';

export const KEEPALIVE_CONFIG = new InjectionToken<ResolvedKeepaliveConfig>('KEEPALIVE_CONFIG');

export const DEFAULT_KEEPALIVE_CONFIG: Omit<ResolvedKeepaliveConfig, 'url'> = {
  intervalSeconds: 60,
  method: 'GET',
  withCredentials: true,
  headers: {},
};
