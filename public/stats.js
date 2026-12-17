function summarize(rows) {
  let requests = 0, errors = 0, cents = 0, priced = 0
  for (const r of rows) {
    requests += r.requests
    errors += r.errors
    if (r.cost_usd != null) {
      cents += Math.round(r.cost_usd * 100)
      priced++
    }
  }
  return { requests, errors, rate: requests ? errors / requests * 100 : null,
    cost: priced ? cents / 100 : null, partial: priced < rows.length }
}
if (typeof module !== 'undefined') module.exports = { summarize }
