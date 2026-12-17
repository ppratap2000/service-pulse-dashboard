# Pulse — service overview

With Node.js 20 and npm, run `npm ci && npm start` from the repository root. Open http://127.0.0.1:3000. Run tests with `npm test`.

Express serves the static page and cleaned daily records at `GET /api/usage`. Optional filters are inclusive, e.g. `/api/usage?service=search&from=2026-10-24&to=2026-10-30`. The page loads all records once and filters locally. Search narrows only the table.

## Morning review

Start with the alert. Search rose from 0.84% errors on Oct 17–23 to 2.70% on Oct 24–30 despite lower traffic. Select Review to isolate both weeks. Check the error count for impact and the daily latency peak for context. Reset restores the snapshot.

Error rate uses summed errors divided by summed requests. Costs sum in cents. The alert compares the last two consecutive windows of equal length (half the range rounded down, capped at seven days), skipping services missing any day in those windows. A rise of 0.25 percentage points is a configurable-in-code heuristic, not an agreed service objective.

## Data decisions

The source is an immutable October 2026 snapshot. One observation is expected per service, region and date. Of 241 rows, 239 remain.

- Collapse the identical payments-api duplicate on Oct 12.
- Normalize case and whitespace. Prefer the canonical lowercase record for the Oct 19 payments-api conflict. The extra mixed-case row coincides with missing web-gateway data. Its identity needs confirmation, so leave the gap open.
- Treat the negative search cost on Oct 9 as unknown until a credit is confirmed. Keep the traffic. Report known spend only.
- Skip null p95 readings for media-resize on Oct 5 and auth-api on Oct 15. Show the maximum daily p95, since a pooled percentile cannot be recovered from daily percentiles.
- Asterisks flag partial totals. Missing service days can affect aggregate trends. No imputation.

The dashboard targets this fixed snapshot. For another month, update the date labels and quality notes alongside the data.
