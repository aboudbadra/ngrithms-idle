import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIdle } from '../providers/provide-idle';
import { IfIdleDirective } from './if-idle.directive';

@Component({
  standalone: true,
  imports: [IfIdleDirective],
  template: `
    <span *ngrIfIdle>idle-block</span>
    <span *ngrIfIdle="'timedOut'">timedOut-block</span>
  `,
})
class Host {}

describe('IfIdleDirective', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('renders the default block while idle, not while active', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideIdle({ idleAfter: 1000, timeout: 30000, autoStart: true })],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('idle-block');

    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('idle-block');
    expect(fixture.nativeElement.textContent).not.toContain('timedOut-block');
  });
});
