import { describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideIdle } from './provide-idle';
import { DEFAULT_IDLE_CONFIG, IDLE_CONFIG } from '../tokens/config.token';

describe('provideIdle', () => {
  it('registers IDLE_CONFIG with defaults when called with no args', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideIdle()] });
    const config = TestBed.inject(IDLE_CONFIG);
    expect(config).toEqual(DEFAULT_IDLE_CONFIG);
  });

  it('merges user overrides on top of defaults', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideIdle({ idleAfter: 1000, timeout: 500 })],
    });
    const config = TestBed.inject(IDLE_CONFIG);
    expect(config.idleAfter).toBe(1000);
    expect(config.timeout).toBe(500);
    expect(config.pauseWhenHidden).toBe(DEFAULT_IDLE_CONFIG.pauseWhenHidden);
    expect(config.events).toEqual(DEFAULT_IDLE_CONFIG.events);
  });
});
