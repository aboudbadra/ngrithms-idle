import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IdleService, provideIdle } from '@ngrithms/idle';
import { provideIdleKeepalive } from './provide-idle-keepalive';
import { IdleKeepaliveService } from './idle-keepalive.service';

function flushEffects(): void {
  TestBed.tick();
}

describe('IdleKeepaliveService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('pings the configured URL immediately when state becomes active', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideIdle({ idleAfter: 5000, autoStart: false }),
        provideIdleKeepalive({ url: '/api/keepalive', intervalSeconds: 60 }),
      ],
    });
    TestBed.inject(IdleKeepaliveService); // force instantiation
    const idle = TestBed.inject(IdleService);
    idle.watch();
    flushEffects();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/keepalive');
  });

  it('pings on the configured interval while active', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideIdle({ idleAfter: 5 * 60_000, autoStart: false }),
        provideIdleKeepalive({ url: '/api/keepalive', intervalSeconds: 60 }),
      ],
    });
    TestBed.inject(IdleKeepaliveService);
    const idle = TestBed.inject(IdleService);
    idle.watch();
    flushEffects();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('stops pinging when the user goes idle', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideIdle({ idleAfter: 5000, timeout: 60_000, autoStart: false }),
        provideIdleKeepalive({ url: '/api/keepalive', intervalSeconds: 1 }),
      ],
    });
    TestBed.inject(IdleKeepaliveService);
    const idle = TestBed.inject(IdleService);
    idle.watch();
    flushEffects();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5000); // → idle
    flushEffects();
    const callsAtIdle = fetchMock.mock.calls.length;
    vi.advanceTimersByTime(10_000); // 10 more keepalive intervals would have fired
    expect(fetchMock.mock.calls.length).toBe(callsAtIdle);
  });

  it('is a no-op on the server platform', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        provideIdle({ autoStart: true }),
        provideIdleKeepalive({ url: '/api/keepalive', intervalSeconds: 60 }),
      ],
    });
    TestBed.inject(IdleKeepaliveService);
    flushEffects();
    vi.advanceTimersByTime(120_000);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
