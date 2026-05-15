# Changelog

All notable changes to `@ngrithms/idle` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial monorepo scaffold (Angular 21.2 workspace, lib + demo projects, vitest, CI + publish workflows).
- Public API surface materialised: `provideIdle()`, `IdleService`, `IfIdleDirective`, `IDLE_CONFIG`, `IdleConfig` / `ResolvedIdleConfig` / `IdleState` types.
- v0.0.0 stubs only — state machine, BroadcastChannel multi-tab sync, page-visibility pause, and sleep watchdog land in v0.1.0.
