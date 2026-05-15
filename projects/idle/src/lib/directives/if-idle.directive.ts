import {
  Directive,
  Input,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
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
 * ```
 *
 * v0.0.0: scaffold only — wires the template based on a static state read. The
 * full reactive matching lands in v0.1.0.
 */
@Directive({
  selector: '[ngrIfIdle]',
  standalone: true,
})
export class IfIdleDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly idle = inject(IdleService);

  private _match: IdleState = 'idle';
  private rendered = false;

  @Input()
  set ngrIfIdle(value: IdleState | '') {
    this._match = (value || 'idle') as IdleState;
  }

  constructor() {
    effect(() => {
      const matches = this.idle.state() === this._match;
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
