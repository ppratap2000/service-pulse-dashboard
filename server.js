const express = require('express')
const { clean } = require('./usage')
const rows = clean(require('./service-usage.json'))
const app = express()
app.get('/api/usage', (req, res) => {
  const { service, from = '', to = '9999' } = req.query
  res.json(rows.filter(r => (!service || service === r.service) && r.date >= from && r.date <= to))
})
app.use(express.static(__dirname + '/public'))
const port = process.env.PORT || 3000
app.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
