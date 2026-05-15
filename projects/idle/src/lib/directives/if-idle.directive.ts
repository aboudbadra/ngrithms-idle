import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { IdleService } from '../services/idle.service';
import type { IdleState } from '../types/idle-config';

/**
 * Structural directive that renders its template while the idle service is in the
 * specified state (default `'idle'`).
 *
 * ```html
 * <div *ngrIfIdle>Are you still there?</div>
 * <div *ngrIfIdle="'timedOut'">Session ended.</div>
 * <div *ngrIfIdle="'active'">Welcome back!</div>
 * ```
 */
@Directive({
  selector: '[ngrIfIdle]',
  standalone: true,
})
export class IfIdleDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly idle = inject(IdleService);

  /** State to match. Falsy / empty string is treated as `'idle'` for the default `*ngrIfIdle` form. */
  readonly ngrIfIdle = input<IdleState | ''>('');

  private rendered = false;

  constructor() {
    effect(() => {
      const target: IdleState = (this.ngrIfIdle() || 'idle') as IdleState;
      const matches = this.idle.state() === target;
      if (matches && !this.rendered) {
        this.vcr.createEmbeddedView(this.tpl);
        this.rendered = true;
      } else if (!matches && this.rendered) {
        this.vcr.clear();
        this.rendered = false;
      }
    });
  }
}
