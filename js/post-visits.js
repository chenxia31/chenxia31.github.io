(async () => {
  const box = document.querySelector('.post-visits')
  if (!box || box.dataset.started) return
  box.dataset.started = 'true'
  const [pv, uv] = box.querySelectorAll('b')
  const path = box.dataset.postPath // Preserve the legacy /posts/<id>.html/ target.
  const visitor = 'post-uv:' + path
  const key = 'LeanCloud_UV_Flag:' + path
  const {enable, leancloud} = CONFIG.web_analytics
  const count = enable && !Fluid.ctx.dnt && location.hostname === CONFIG.hostname
  const endpoint = leancloud.server_url + '/1.1/classes/Counter'
  const headers = {'X-LC-Id': leancloud.app_id, 'X-LC-Key': leancloud.app_key}
  const format = n => n.toLocaleString('zh-CN')

  async function update() {
    const where = encodeURIComponent(JSON.stringify({target: {$in: [path, visitor]}}))
    const response = await fetch(endpoint + '?order=-time&where=' + where, {headers, cache:'no-store'})
    if (!response.ok) throw Error()
    const {results} = await response.json()
    async function show(node, target, shouldCount) {
      const record = results.find(row => row.target === target)
      const previous = record?.time ?? 0
      if (record) node.textContent = format(previous)
      if (!shouldCount) {
        if (!record) node.textContent = '0'
        return
      }
      const url = record ? endpoint + '/' + record.objectId + '?fetchWhenSave=true' : endpoint
      const body = record ? {time:{__op:'Increment', amount:1}} : {target, time:1}
      const result = await fetch(url, {
        method: record ? 'PUT' : 'POST',
        headers: {...headers, 'Content-Type':'application/json'},
        body: JSON.stringify(body)
      })
      if (!result.ok) return
      if (node === uv) {
        try { localStorage.setItem(key, String(Date.now())) } catch {}
      }
      const saved = await result.json()
      node.textContent = format(saved.time ?? previous + 1)
    }
    let due = false
    try { due = count && Date.now() - Number(localStorage.getItem(key) || 0) >= 86400000 } catch {}
    await Promise.allSettled([show(pv, path, count), show(uv, visitor, due)])
  }

  try {
    if (count && navigator.locks) await navigator.locks.request(key, update)
    else await update()
  } catch { /* Keep the article readable when the counter service is unavailable. */ }
  if (pv.textContent === '—' && uv.textContent === '—') box.style.display = 'none'
})()
