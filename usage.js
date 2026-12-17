function clean(input) {
  const map = new Map()
  for (const row of input) {
    const service = row.service.trim().toLowerCase()
    const key = [row.date, service, row.region].join('/')
    // Prefer the canonical spelling when two observations conflict.
    if (map.has(key) && row.service !== service) continue
    map.set(key, { ...row, service, cost_usd: row.cost_usd < 0 ? null : row.cost_usd })
  }
  return [...map.values()].sort((a,b) => a.date.localeCompare(b.date))
}
module.exports = { clean }
