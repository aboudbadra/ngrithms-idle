import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, Injectable, PLATFORM_ID, effect, inject } from '@angular/core';
import { IdleService } from '@ngrithms/idle';
import { KEEPALIVE_CONFIG } from './config.token';

/**
 * Pings a server endpoint on a timer while the user is `'active'`, stops when they
 * aren't. Keeps a server-side session expiry in lockstep with the client's idle
 * state — so the user actively reading or typing (no API calls of their own) does
 * not get a 401 from a silently-expired backend session.
 *
 * Activated automatically when `provideIdleKeepalive({...})` is registered.
 */
@Injectable({ providedIn: 'root' })
export class IdleKeepaliveService {
  private readonly config = inject(KEEPALIVE_CONFIG, { optional: true });
  private readonly idle = inject(IdleService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (!this.isBrowser || this.config === null) return;

    effect(() => {
      const state = this.idle.state();
      if (state === 'active') {
        this.startPinging();
      } else {
        this.stopPinging();
      }
    });

    inject(DestroyRef).onDestroy(() => this.stopPinging());
  }

  private startPinging(): void {
    if (this.intervalId !== null || this.config === null) return;
    this.ping();
    this.intervalId = setInterval(() => this.ping(), this.config.intervalSeconds * 1000);
  }

  private stopPinging(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private ping(): void {
    if (this.config === null) return;
    fetch(this.config.url, {
      method: this.config.method,
      credentials: this.config.withCredentials ? 'include' : 'same-origin',
      headers: this.config.headers,
    }).catch(() => {
      // Keepalive is best-effort — a network error or non-2xx response is non-fatal.
    });
  }
}
