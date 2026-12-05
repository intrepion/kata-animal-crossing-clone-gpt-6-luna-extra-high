# Mosswharf extended authored coverage

Run from a checkout with the same Node 24.20.0 and locked tooling as the
existing coverage report:

```sh
npm ci --prefix coverage-tools --ignore-scripts --no-audit --no-fund
node .github/test-fixtures/mosswharf/report.cjs
```

The opt-in report extends the existing deterministic fixture in a temporary
workspace. It checks partial loan payments, insufficient Bells, full-pocket
purchase refusal, dialogue dismissal, and repeated fishing input. It uses
DOM, storage and Canvas substitutes, and does not measure browser fidelity.
Hosted CI continues to run the baseline report.
