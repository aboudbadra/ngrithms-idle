# ngrithms-idle

Monorepo for **[`@ngrithms/idle`](./projects/idle/README.md)** — a signal-first user-inactivity detector for Angular 17+.

## Repository layout

```
projects/
  idle/    →  publishable library  (@ngrithms/idle)
  demo/    →  showcase app
```

## Development

```bash
npm install
npm run build:lib       # build the library into dist/idle
npm run start:demo      # serve the demo on http://localhost:4200
npm test                # run the library test suite
```

## Releasing

Versions are kept in lockstep between the root `package.json` and `projects/idle/package.json`:

```bash
npm run release:patch   # 0.0.0 → 0.0.1
npm run release:minor   # 0.0.0 → 0.1.0
npm run release:major   # 0.0.0 → 1.0.0
```

After bumping, commit, tag (`v0.x.y`), and push — CI publishes to npm with provenance.

## License

MIT © Aboud Badra
