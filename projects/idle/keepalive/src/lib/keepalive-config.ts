/**
 * Configuration for `provideIdleKeepalive`.
 *
 * Consumed by `IdleKeepaliveService`, which pings `url` every `intervalSeconds`
 * while `IdleService.state() === 'active'` and stops while it isn't.
 */
export interface KeepaliveConfig {
  /** URL to ping. Required. */
  url: string;
  /** Seconds between pings. Default 60. */
  intervalSeconds?: number;
  /** HTTP method. Default `'GET'`. */
  method?: 'GET' | 'POST' | 'HEAD';
  /** Send credentials (cookies) with the request. Default `true`. */
  withCredentials?: boolean;
  /** Optional headers merged into every ping request. */
  headers?: Record<string, string>;
}

export type ResolvedKeepaliveConfig = Required<Omit<KeepaliveConfig, 'headers'>> & {
  headers: Record<string, string>;
};
