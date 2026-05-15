import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="demo-title">@ngrithms/idle</h1>
    <p class="demo-subtitle">
      Signal-first user-inactivity detector for Angular 17+. Standalone, SSR-safe, zero deps.
    </p>

    <div class="demo-section">
      <h2>Quick start</h2>
      <pre><code>{{ quickStart }}</code></pre>
    </div>

    <div class="demo-section">
      <h2>Live demo</h2>
      <p>
        See the idle state machine in action with a live status panel and Reset button.
      </p>
      <a routerLink="/live-demo" class="demo-btn demo-btn--primary">Open live demo →</a>
    </div>
  `,
})
export class HomeComponent {
  readonly quickStart = `// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideIdle } from '@ngrithms/idle';

export const appConfig: ApplicationConfig = {
  providers: [
    provideIdle({
      idleAfter: 5 * 60_000,  // 5 min until "idle"
      timeout: 30_000,        // 30 s until "timed out"
    }),
  ],
};`;
}
