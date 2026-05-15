import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIdle } from '../providers/provide-idle';
import { IdleService } from './idle.service';
import type { IdleConfig } from '../types/idle-config';

function setup(overrides: IdleConfig = {}): IdleService {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideIdle({ autoStart: false, ...overrides })],
  });
  return TestBed.inject(IdleService);
}

function setDocumentHidden(value: boolean): void {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => value,
  });
}

describe('IdleService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setDocumentHidden(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('transitions ACTIVE → IDLE after idleAfter ms of silence', () => {
    const idle = setup({ idleAfter: 5000, timeout: 30000 });
    idle.watch();
    expect(idle.state()).toBe('active');
    vi.advanceTimersByTime(5000);
    expect(idle.state()).toBe('idle');
  });

  it('transitions IDLE → TIMED_OUT after idleAfter + timeout ms', () => {
    const idle = setup({ idleAfter: 5000, timeout: 3000 });
    const onTimeout = vi.fn();
    idle.onTimeout.subscribe(onTimeout);
    idle.watch();
    vi.advanceTimersByTime(5000 + 3000);
    expect(idle.state()).toBe('timedOut');
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it('activity during IDLE returns to ACTIVE and emits interrupt', () => {
    const idle = setup({ idleAfter: 5000, timeout: 30000, throttleMs: 0 });
    const onInterrupt = vi.fn();
    idle.onInterrupt.subscribe(onInterrupt);
    idle.watch();
    vi.advanceTimersByTime(5000);
    expect(idle.state()).toBe('idle');
    document.dispatchEvent(new Event('mousemove'));
    expect(idle.state()).toBe('active');
    expect(onInterrupt).toHaveBeenCalledTimes(1);
  });

  it('activity after TIMED_OUT does NOT auto-restart', () => {
    const idle = setup({ idleAfter: 5000, timeout: 3000, throttleMs: 0 });
    idle.watch();
    vi.advanceTimersByTime(5000 + 3000);
    expect(idle.state()).toBe('timedOut');
    document.dispatchEvent(new Event('mousemove'));
    expect(idle.state()).toBe('timedOut');
  });

  it('countdown decrements once per second during the IDLE window', () => {
    const idle = setup({ idleAfter: 5000, timeout: 5000 });
    idle.watch();
    vi.advanceTimersByTime(5000);
    expect(idle.state()).toBe('idle');
    expect(idle.countdown()).toBe(5);
    vi.advanceTimersByTime(1000);
    expect(idle.countdown()).toBe(4);
    vi.advanceTimersByTime(1000);
    expect(idle.countdown()).toBe(3);
    vi.advanceTimersByTime(2000);
    expect(idle.countdown()).toBe(1);
  });

  it('pauseWhenHidden: visibility hidden freezes the timer until visible', () => {
    const idle = setup({ idleAfter: 5000, timeout: 30000, pauseWhenHidden: true });
    idle.watch();
    vi.advanceTimersByTime(2000);
    expect(idle.state()).toBe('active');

    setDocumentHidden(true);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(10000);
    expect(idle.state()).toBe('active');

    setDocumentHidden(false);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(2999);
    expect(idle.state()).toBe('active');
    vi.advanceTimersByTime(1);
    expect(idle.state()).toBe('idle');
  });

  it('on the server platform no listeners are attached and state stays active', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        provideIdle({ idleAfter: 5000, timeout: 30000, autoStart: true }),
      ],
    });
    const addSpy = vi.spyOn(document, 'addEventListener');
    const idle = TestBed.inject(IdleService);
    idle.watch();
    expect(addSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10000);
    expect(idle.state()).toBe('active');
    expect(idle.interrupts()).toEqual([]);
    addSpy.mockRestore();
  });

  it('leading-edge throttle: 100 rapid events fire the handler ≤ 2 times', () => {
    const idle = setup({ idleAfter: 5000, timeout: 30000, throttleMs: 250 });
    const onInterrupt = vi.fn();
    idle.onInterrupt.subscribe(onInterrupt);
    idle.watch();
    for (let i = 0; i < 100; i++) {
      document.dispatchEvent(new Event('mousemove'));
    }
    expect(onInterrupt.mock.calls.length).toBeLessThanOrEqual(2);
    expect(onInterrupt.mock.calls.length).toBeGreaterThanOrEqual(1);
  });
});
