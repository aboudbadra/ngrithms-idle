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

  it('sleep watchdog: a wall-clock jump during the IDLE window snaps to TIMED_OUT', () => {
    const idle = setup({ idleAfter: 5000, timeout: 30000 });
    idle.watch();
    vi.advanceTimersByTime(5000);
    expect(idle.state()).toBe('idle');
    vi.advanceTimersByTime(2000);
    expect(idle.state()).toBe('idle');

    // Simulate system sleep: jump Date forward 10 minutes WITHOUT firing the
    // setInterval ticks that would normally happen in between.
    vi.setSystemTime(Date.now() + 600_000);

    // Fire the next interval tick — the watchdog should detect the skew.
    vi.advanceTimersByTime(1000);
    expect(idle.state()).toBe('timedOut');
  });

  describe("onSystemSleep: 'pause'", () => {
    it('does NOT snap during the IDLE window — shifts the anchor and resumes countdown', () => {
      const idle = setup({ idleAfter: 5000, timeout: 30000, onSystemSleep: 'pause' });
      idle.watch();
      vi.advanceTimersByTime(5000);
      expect(idle.state()).toBe('idle');
      vi.advanceTimersByTime(2000); // 2s into the countdown
      const countdownBefore = idle.countdown();

      // Simulate 60s sleep.
      vi.setSystemTime(Date.now() + 60_000);
      vi.advanceTimersByTime(1000);

      expect(idle.state()).toBe('idle');
      // Countdown should have advanced by roughly 1 second (the shifted anchor
      // means the long sleep didn't eat into the remaining timeout).
      expect(idle.countdown()).toBe(countdownBefore - 1);
    });

    it('does NOT snap during the ACTIVE phase — shifts lastActivity forward and reschedules', () => {
      const idle = setup({ idleAfter: 5000, timeout: 30000, onSystemSleep: 'pause' });
      idle.watch();
      vi.advanceTimersByTime(2000);
      expect(idle.state()).toBe('active');

      // Simulate sleep starting at t=2s and ending at t=12s (10s sleep). The
      // idle setTimeout was scheduled for t=5s, so it'll fire ~7s late.
      vi.setSystemTime(Date.now() + 10_000);
      vi.advanceTimersByTime(3001);

      // The pause-mode handler shifts lastActivity by skew (~8s), then
      // reschedules. With idleAfter=5s and elapsed=5s, remaining is 0 and the
      // service enters idle on the very next tick — but not timedOut.
      expect(idle.state()).toBe('idle');
    });
  });
});

describe('IdleService — multi-tab sync (BroadcastChannel)', () => {
  class MockBroadcastChannel {
    static instances: MockBroadcastChannel[] = [];
    onmessage: ((e: { data: unknown }) => void) | null = null;
    posted: unknown[] = [];

    constructor(public readonly name: string) {
      MockBroadcastChannel.instances.push(this);
    }
    postMessage(data: unknown): void {
      this.posted.push(data);
      for (const inst of MockBroadcastChannel.instances) {
        if (inst !== this && inst.name === this.name && inst.onmessage) {
          inst.onmessage({ data });
        }
      }
    }
    close(): void {
      const idx = MockBroadcastChannel.instances.indexOf(this);
      if (idx >= 0) MockBroadcastChannel.instances.splice(idx, 1);
    }
  }

  beforeEach(() => {
    vi.useFakeTimers();
    setDocumentHidden(false);
    MockBroadcastChannel.instances = [];
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('posts an activity message to the channel on local activity', () => {
    const idle = setup({ idleAfter: 5000, multiTabSync: true, throttleMs: 0 });
    idle.watch();
    const channel = MockBroadcastChannel.instances[0]!;
    expect(channel).toBeDefined();
    expect(channel.name).toBe('ngrithms-idle');

    document.dispatchEvent(new Event('mousemove'));
    expect(channel.posted.length).toBe(1);
    expect(channel.posted[0]).toMatchObject({ type: 'activity' });
  });

  it('returns to ACTIVE when a remote activity message arrives during IDLE', () => {
    const idle = setup({ idleAfter: 5000, timeout: 30000, multiTabSync: true });
    idle.watch();
    vi.advanceTimersByTime(5000);
    expect(idle.state()).toBe('idle');

    // Another tab broadcasts activity.
    const otherTab = new BroadcastChannel('ngrithms-idle');
    otherTab.postMessage({ type: 'activity', t: Date.now() });

    expect(idle.state()).toBe('active');
  });

  it('does not re-broadcast remote messages (no feedback loop)', () => {
    const idle = setup({ idleAfter: 5000, multiTabSync: true });
    idle.watch();
    const ownChannel = MockBroadcastChannel.instances[0]!;

    const otherTab = new BroadcastChannel('ngrithms-idle');
    otherTab.postMessage({ type: 'activity', t: Date.now() });
    otherTab.postMessage({ type: 'timedOut', t: Date.now() });
    otherTab.postMessage({ type: 'reset', t: Date.now() });

    expect(ownChannel.posted.length).toBe(0);
  });

  describe('crossTabTimeout', () => {
    it('broadcasts a timedOut message when the local tab enters TIMED_OUT (default on)', () => {
      const idle = setup({ idleAfter: 5000, timeout: 3000, multiTabSync: true });
      idle.watch();
      vi.advanceTimersByTime(5000 + 3000);
      const channel = MockBroadcastChannel.instances[0]!;
      const sent = channel.posted as Array<{ type: string }>;
      expect(sent.some((m) => m.type === 'timedOut')).toBe(true);
    });

    it('does not broadcast when crossTabTimeout is false', () => {
      const idle = setup({
        idleAfter: 5000,
        timeout: 3000,
        multiTabSync: true,
        crossTabTimeout: false,
      });
      idle.watch();
      vi.advanceTimersByTime(5000 + 3000);
      const channel = MockBroadcastChannel.instances[0]!;
      const sent = channel.posted as Array<{ type: string }>;
      expect(sent.some((m) => m.type === 'timedOut')).toBe(false);
    });

    it('puts the local tab into TIMED_OUT on a remote timedOut message', () => {
      const idle = setup({ idleAfter: 5000, multiTabSync: true });
      const onTimeout = vi.fn();
      idle.onTimeout.subscribe(onTimeout);
      idle.watch();
      expect(idle.state()).toBe('active');

      const otherTab = new BroadcastChannel('ngrithms-idle');
      otherTab.postMessage({ type: 'timedOut', t: Date.now() });

      expect(idle.state()).toBe('timedOut');
      expect(onTimeout).toHaveBeenCalledTimes(1);
    });
  });

  describe('crossTabReset', () => {
    it('broadcasts a reset message when reset() is called (default on)', () => {
      const idle = setup({ multiTabSync: true });
      idle.watch();
      idle.reset();
      const channel = MockBroadcastChannel.instances[0]!;
      const sent = channel.posted as Array<{ type: string }>;
      expect(sent.some((m) => m.type === 'reset')).toBe(true);
    });

    it('does not broadcast reset when crossTabReset is false', () => {
      const idle = setup({ multiTabSync: true, crossTabReset: false });
      idle.watch();
      idle.reset();
      const channel = MockBroadcastChannel.instances[0]!;
      const sent = channel.posted as Array<{ type: string }>;
      expect(sent.some((m) => m.type === 'reset')).toBe(false);
    });

    it('returns the local tab to ACTIVE on a remote reset message', () => {
      const idle = setup({ idleAfter: 5000, multiTabSync: true });
      idle.watch();
      vi.advanceTimersByTime(5000);
      expect(idle.state()).toBe('idle');

      const otherTab = new BroadcastChannel('ngrithms-idle');
      otherTab.postMessage({ type: 'reset', t: Date.now() });

      expect(idle.state()).toBe('active');
    });
  });

  describe('crossTabRevival', () => {
    it('default off: remote activity does NOT revive a TIMED_OUT tab', () => {
      const idle = setup({ idleAfter: 5000, timeout: 3000, multiTabSync: true });
      idle.watch();
      vi.advanceTimersByTime(5000 + 3000);
      expect(idle.state()).toBe('timedOut');

      const otherTab = new BroadcastChannel('ngrithms-idle');
      otherTab.postMessage({ type: 'activity', t: Date.now() });

      expect(idle.state()).toBe('timedOut');
    });

    it('opt-in: remote activity revives a TIMED_OUT tab when crossTabRevival is true', () => {
      const idle = setup({
        idleAfter: 5000,
        timeout: 3000,
        multiTabSync: true,
        crossTabRevival: true,
        // Turn crossTabTimeout off so a single instance's local-only timeout doesn't
        // immediately re-broadcast back through our mock channel.
        crossTabTimeout: false,
      });
      idle.watch();
      vi.advanceTimersByTime(5000 + 3000);
      expect(idle.state()).toBe('timedOut');

      const otherTab = new BroadcastChannel('ngrithms-idle');
      otherTab.postMessage({ type: 'activity', t: Date.now() });

      expect(idle.state()).toBe('active');
    });
  });
});
