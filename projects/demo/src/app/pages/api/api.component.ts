import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-api',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">API reference</h1>
    <p class="page-subtitle">Every public option, input, signal, and method.</p>

    <!-- provideIdle -->
    <section class="api-section" id="provide-idle">
      <h2>provideIdle(config?)</h2>
      <p>
        Registers the library. Call once in your <code>ApplicationConfig.providers</code>. All
        options are optional.
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Option</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>idleAfter</code></td>
              <td><code>number</code></td>
              <td><code>300_000</code></td>
              <td>Milliseconds of inactivity before <code>active → idle</code>.</td>
            </tr>
            <tr>
              <td><code>timeout</code></td>
              <td><code>number</code></td>
              <td><code>30_000</code></td>
              <td>
                Milliseconds of further inactivity in <code>idle</code> before
                <code>idle → timedOut</code>.
              </td>
            </tr>
            <tr>
              <td><code>pauseWhenHidden</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>
                Pause the timer when the document is hidden. On focus return, the timer resumes
                from exactly where it stopped.
              </td>
            </tr>
            <tr>
              <td><code>multiTabSync</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>
                Synchronize activity across tabs via <code>BroadcastChannel('ngrithms-idle')</code>.
              </td>
            </tr>
            <tr>
              <td><code>crossTabTimeout</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>
                A <code>timedOut</code> transition in any tab puts every listening tab into
                <code>timedOut</code>. Requires <code>multiTabSync</code>.
              </td>
            </tr>
            <tr>
              <td><code>crossTabReset</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>
                Calling <code>reset()</code> in any tab resets every listening tab. Lets a single
                "Stay signed in" click revive all tabs at once. Requires <code>multiTabSync</code>.
              </td>
            </tr>
            <tr>
              <td><code>crossTabRevival</code></td>
              <td><code>boolean</code></td>
              <td><code>false</code></td>
              <td>
                Remote activity arriving in a <code>timedOut</code> tab calls <code>reset()</code>
                on it. Opt-in — most session-expiry flows want <code>timedOut</code> to be
                terminal. Requires <code>multiTabSync</code>.
              </td>
            </tr>
            <tr>
              <td><code>onSystemSleep</code></td>
              <td><code>'timeout' | 'pause'</code></td>
              <td><code>'timeout'</code></td>
              <td>
                Behavior when a sleep / hard-throttle gap is detected. <code>'timeout'</code>
                snaps to <code>timedOut</code>; <code>'pause'</code> shifts the anchor forward
                so the counter resumes through sleep.
              </td>
            </tr>
            <tr>
              <td><code>events</code></td>
              <td><code>string[]</code></td>
              <td>
                <code>['mousemove', 'keydown', 'touchstart', 'scroll', 'click', 'wheel']</code>
              </td>
              <td>DOM event names treated as user activity.</td>
            </tr>
            <tr>
              <td><code>throttleMs</code></td>
              <td><code>number</code></td>
              <td><code>250</code></td>
              <td>Throttle interval (ms) for the activity handler.</td>
            </tr>
            <tr>
              <td><code>autoStart</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>
                Start watching immediately on construction. Set <code>false</code> to defer until
                you call <code>idle.watch()</code> manually.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- IdleService -->
    <section class="api-section" id="idle-service">
      <h2>IdleService</h2>
      <p>Injectable at root. Provides the live state plus imperative control.</p>

      <h3>Signals</h3>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>state</code></td>
              <td><code>Signal&lt;'active' | 'idle' | 'timedOut'&gt;</code></td>
              <td>Current state machine value.</td>
            </tr>
            <tr>
              <td><code>countdown</code></td>
              <td><code>Signal&lt;number&gt;</code></td>
              <td>
                Seconds remaining in the timeout window while <code>'idle'</code>;
                <code>0</code> otherwise. Ticks 1/sec.
              </td>
            </tr>
            <tr>
              <td><code>lastActivity</code></td>
              <td><code>Signal&lt;number&gt;</code></td>
              <td><code>Date.now()</code> of the most-recent activity (local or remote).</td>
            </tr>
            <tr>
              <td><code>interrupts</code></td>
              <td><code>Signal&lt;readonly string[]&gt;</code></td>
              <td>The current set of watched event names.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Observables</h3>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>onIdleStart</code></td>
              <td><code>Observable&lt;void&gt;</code></td>
              <td>Fires on every <code>active → idle</code> transition.</td>
            </tr>
            <tr>
              <td><code>onTimeout</code></td>
              <td><code>Observable&lt;void&gt;</code></td>
              <td>Fires on every <code>idle → timedOut</code> transition.</td>
            </tr>
            <tr>
              <td><code>onInterrupt</code></td>
              <td><code>Observable&lt;void&gt;</code></td>
              <td>
                Fires on every activity event after throttling. Useful for activity logging.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Methods</h3>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Returns</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>watch()</code></td>
              <td><code>void</code></td>
              <td>
                Start watching. Called automatically when <code>autoStart: true</code> (default).
              </td>
            </tr>
            <tr>
              <td><code>stop()</code></td>
              <td><code>void</code></td>
              <td>Stop watching and tear down all listeners.</td>
            </tr>
            <tr>
              <td><code>reset()</code></td>
              <td><code>void</code></td>
              <td>
                Reset to <code>'active'</code> and restart the idle countdown. Required to
                resume after <code>timedOut</code>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- *ngrIfIdle -->
    <section class="api-section" id="if-idle">
      <h2>*ngrIfIdle — directive</h2>
      <p>
        Structural directive. Renders its template while the service is in the specified state
        (default <code>'idle'</code>).
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Input</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>ngrIfIdle</code></td>
              <td><code>'active' | 'idle' | 'timedOut' | ''</code></td>
              <td><code>''</code> (treated as <code>'idle'</code>)</td>
              <td>
                State to match. Examples: <code>*ngrIfIdle</code>,
                <code>*ngrIfIdle="'timedOut'"</code>, <code>*ngrIfIdle="'active'"</code>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Types -->
    <section class="api-section" id="types">
      <h2>Types</h2>
      <h3>IdleState</h3>
      <pre class="code"><code>{{ codeIdleState }}</code></pre>

      <h3>IdleConfig</h3>
      <p>
        See the <a href="#provide-idle">provideIdle</a> table above — every option is a
        field on <code>IdleConfig</code>. <code>ResolvedIdleConfig</code> is the defaults-merged
        shape exposed via the <code>IDLE_CONFIG</code> injection token.
      </p>
    </section>

    <!-- Keepalive -->
    <section class="api-section" id="keepalive">
      <h2>provideIdleKeepalive(config)</h2>
      <p>
        From the secondary entry <code>&#64;ngrithms/idle/keepalive</code>. Pings <code>url</code>
        every <code>intervalSeconds</code> while the user is <code>active</code>, stops while they
        aren't.
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Option</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>url</code></td>
              <td><code>string</code></td>
              <td>—</td>
              <td>URL to ping. Required.</td>
            </tr>
            <tr>
              <td><code>intervalSeconds</code></td>
              <td><code>number</code></td>
              <td><code>60</code></td>
              <td>Seconds between pings.</td>
            </tr>
            <tr>
              <td><code>method</code></td>
              <td><code>'GET' | 'POST' | 'HEAD'</code></td>
              <td><code>'GET'</code></td>
              <td>HTTP method for the ping request.</td>
            </tr>
            <tr>
              <td><code>withCredentials</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>Send cookies with the request.</td>
            </tr>
            <tr>
              <td><code>headers</code></td>
              <td><code>Record&lt;string, string&gt;</code></td>
              <td><code>&#123;&#125;</code></td>
              <td>Optional headers merged into every ping.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .page-title {
        margin: 0 0 6px;
        font-size: 34px;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--ink);
      }
      .page-subtitle {
        margin: 0 0 36px;
        color: var(--ink-soft);
        font-size: 16px;
      }
      .api-section {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        padding: 24px 26px;
        margin-bottom: 18px;
        box-shadow: var(--shadow-sm);
        scroll-margin-top: 80px;
      }
      .api-section h2 {
        margin: 0 0 6px;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: var(--ink);
      }
      .api-section h3 {
        margin: 22px 0 10px;
        font-size: 11px;
        font-weight: 700;
        color: var(--ink-muted);
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .api-section p {
        margin: 0 0 14px;
        color: var(--ink-soft);
        line-height: 1.6;
      }
      .table-wrap {
        overflow-x: auto;
        margin: 10px 0;
        border: 1px solid var(--border);
        border-radius: var(--r-md);
      }
      .api-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        font-size: 13px;
        background: var(--surface);
      }
      .api-table th,
      .api-table td {
        text-align: left;
        padding: 11px 14px;
        vertical-align: top;
        line-height: 1.5;
      }
      .api-table thead th {
        background: var(--surface-muted);
        color: var(--ink-muted);
        font-weight: 600;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        border-bottom: 1px solid var(--border);
      }
      .api-table tbody tr:not(:last-child) td {
        border-bottom: 1px solid var(--border);
      }
      .api-table tbody tr:hover {
        background: var(--surface-muted);
      }
      .api-table td:nth-child(2),
      .api-table td:nth-child(3) {
        white-space: nowrap;
      }
      .api-table td:first-child code {
        background: var(--brand-soft);
        color: var(--brand-ink);
        border: none;
        font-weight: 600;
      }
      code {
        background: var(--surface-muted);
        padding: 1.5px 6px;
        border-radius: 4px;
        font-size: 12px;
        font-family: var(--font-mono);
        border: 1px solid var(--border);
      }
      .code {
        background: var(--surface-code);
        color: var(--surface-code-fg);
        padding: 18px 20px;
        border-radius: var(--r-md);
        font-size: 13px;
        line-height: 1.6;
        overflow-x: auto;
        margin: 0;
      }
      .code code {
        background: transparent;
        color: inherit;
        padding: 0;
        border: none;
        font-size: 13px;
      }
    `,
  ],
})
export class ApiComponent {
  protected readonly codeIdleState = `type IdleState = 'active' | 'idle' | 'timedOut';`;
}
