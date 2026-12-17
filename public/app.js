const $ = id => document.getElementById(id)
const number = n => n.toLocaleString('en-US')
const percent = n => n.toFixed(2) + '%'
const money = n => n == null ? '—' : '$' + n.toLocaleString('en-US',{minimumFractionDigits:2})
const format = {requests:number, rate:percent, cost:money}
const service = $('service'), from = $('from'), to = $('to')
let data, days, names

function plot(series, key, color, mini=false) {
  const values = series.map(s => s?.[key] ?? null)
  if (values.every(v=>v==null)) return '<p>No measurements available</p>'
  const max = Math.max(...values) || 1
  const w = mini ? 120 : 700, h = mini ? 44 : 220
  const left = mini ? 0 : 85, right = mini ? w : w-32
  const base = h - (mini ? 3 : 32)
  const x = i => values.length===1 ? (left+right)/2 : left+i*(right-left)/(values.length-1)
  const y = v => base - v/max*(base-(mini?4:16))
  const id = mini ? key : 'main'
  let svg = `<svg viewBox="0 0 ${w} ${h}" aria-label="Daily ${key}"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".21"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>`
  if (!mini) {
    for(let i=0;i<=4;i++){
      const v=max*i/4
      svg+=`<path d="M${left} ${y(v)}H${right}" stroke="#e7ebf3"/><text x="${left-10}" y="${y(v)+4}" text-anchor="end">${key==='requests'?number(Math.round(v)):format[key](v)}</text>`
    }
    const ticks=Math.min(6,values.length)
    for(let i=0;i<ticks;i++){
      const j=Math.round(i*(values.length-1)/Math.max(1,ticks-1))
      svg+=`<text x="${x(j)}" y="214" text-anchor="middle">Oct ${series[j].date.slice(-2)}</text>`
    }
  }
  let points=[]
  values.forEach((v,i)=>{
    if(v==null) return
    points.push(x(i)+','+y(v))
    if(values[i+1]==null){
      const line='M'+points.join(' L')
      svg+=`<path d="${line} V${base} H${x(i-points.length+1)} Z" fill="url(#${id})"/><path d="${line}" fill="none" stroke="${color}" stroke-width="${mini?2:3}" stroke-linejoin="round"/>`
      points=[]
    }
  })
  values.forEach((v,i)=>{
    if(v!=null) svg+=`<circle cx="${x(i)}" cy="${y(v)}" r="${mini?1:3.5}" fill="${color}"><title>${series[i].date} · ${format[key](v)}${series[i].missing || (key==='cost' && series[i].partial)?' (partial)':''}</title></circle>`
  })
  return svg+'</svg>'
}

function render() {
  const dates=days.filter(d=>d>=from.value && d<=to.value)
  const selected=names.filter(n=>!service.value || n===service.value)
  const rows=data.filter(r=>selected.includes(r.service)&&dates.includes(r.date))
  const invalid=!from.value || !to.value || !from.validity.valid || !to.validity.valid || from.value>to.value
  $('dashboard').hidden=invalid || !rows.length
  $('status').textContent=invalid?'Choose a valid range within October 1–30.':!rows.length?'No observations for this selection.':''
  if ($('dashboard').hidden) return
  const series=dates.map(date=>{
    const group=rows.filter(r=>r.date===date)
    return {date,missing:group.length<selected.length,...(group.length?summarize(group):{})}
  })
  const total=summarize(rows)
  const missing=series.some(s=>s.missing)
  const cards=[
    ['requests','Total requests','#4965ec',rows.length+' of '+dates.length*selected.length+' service days'],
    ['rate','Error rate','#e16b38',number(total.errors)+' failed requests'],
    ['cost','Reported cost','#079b86',total.partial?'Incomplete cost data':'USD · selected period']
  ]
  $('metrics').innerHTML=cards.map(([key,label,color,note])=>
    `<article>${plot(series,key,color,true)}<b>${label}</b><strong>${format[key](total[key])}${missing || (key==='cost' && total.partial)?'*':''}</strong><p>${note}</p></article>`).join('')
  const key=$('metric').value
  $('chart').innerHTML=plot(series,key,'#4863e8')+(missing?'<p>* Partial coverage on Oct 19</p>':'')
  const size=Math.min(7,Math.floor(dates.length/2))
  const groups=selected.map(name=>{
    const list=rows.filter(r=>r.service===name)
    const latency=list.map(r=>r.p95_ms).filter(v=>v!=null)
    const recent=list.filter(r=>dates.slice(-size).includes(r.date))
    const prior=list.filter(r=>dates.slice(-2*size,-size).includes(r.date))
    const now=summarize(recent).rate, before=summarize(prior).rate
    const change=size && recent.length===size && prior.length===size ? now-before : null
    return {name,...summarize(list),now,before,change,star:list.length<dates.length?'*':'',
      peak:latency.length?number(Math.max(...latency))+' ms'+(latency.length<dates.length?'*':''):'—'}
  }).filter(g=>g.requests).sort((a,b)=>b.rate-a.rate)
  const top=groups.filter(g=>g.change>=0.25).sort((a,b)=>b.change-a.change)[0]
  const period=size===1?'day':size+' days'
  $('signal').innerHTML=top?`<span class="tag">↗ &nbsp; Needs attention</span><h2>${top.name} errors rose</h2>
    <p>The error rate climbed from <b>${percent(top.before)}</b> to <b>${percent(top.now)}</b> over the last ${period} compared with the previous ${period}.</p>
    <b>+${top.change.toFixed(2)} percentage points</b>
    <button id="inspect">Review ${top.name} →</button>`:
    `<span class="tag quiet">Trend check</span><h2>${groups.some(g=>g.change!=null)?'No sharp increase':'Insufficient history'}</h2><p>${groups.filter(g=>g.change!=null).length} of ${selected.length} services have two complete windows. Alerts start at a rise of 0.25 percentage points.</p>`
  if(top) $('inspect').onclick=()=>{from.value=dates.at(-2*size);$('metric').value='rate';focusService(top.name)}
  $('body').innerHTML=groups.filter(g=>g.name.includes($('query').value.trim().toLowerCase())).map(g=>
    `<tr><td><button>${g.name}</button></td><td>${number(g.requests)}${g.star}</td><td>${number(g.errors)}${g.star}</td><td><b class="${g===top?'tag':''}">${percent(g.rate)}${g.star}</b></td><td>${g.peak}</td><td>${money(g.cost)}${g.partial?'*':g.star}</td></tr>`).join('') || '<tr><td colspan="6">No matching services</td></tr>'
}
function focusService(name){
  service.value=name
  $('query').value=''
  render()
  window.scrollTo(0,0)
}
function reset(){
  from.value=days[0]
  to.value=days.at(-1)
  $('metric').value='rate'
  focusService('')
}
fetch('./usage.json').then(r=>r.json()).then(rows=>{
  data=rows
  names=[...new Set(rows.map(r=>r.service))].sort()
  days=[...new Set(rows.map(r=>r.date))]
  names.forEach(n=>service.add(new Option(n,n)))
  for(const el of [from,to]){
    el.min=days[0]
    el.max=days.at(-1)
    el.onchange=render
  }
  service.onchange=()=>focusService(service.value)
  $('metric').onchange=render
  $('query').oninput=render
  $('reset').onclick=reset
  $('body').onclick=e=>{if(e.target.matches('button'))focusService(e.target.textContent)}
  reset()
}).catch(err=>{console.error(err);$('status').textContent='Could not load usage. Refresh to try again.'})
