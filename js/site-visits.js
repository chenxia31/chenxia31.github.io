(() => {
  const footer = document.querySelector('.site-visits')
  if (!footer || footer.dataset.started) return
  footer.dataset.started = 'true'
  const [pv, uv] = footer.querySelectorAll('[data-counter]')
  const analytics = CONFIG.web_analytics
  const {server_url, app_id, app_key} = analytics.leancloud
  const count = analytics.enable && !Fluid.ctx.dnt && location.hostname === CONFIG.hostname
  const key = 'LeanCloud_UV_Flag'

  async function counter(node, increment) {
    const url = server_url + '/1.1/classes/Counter/' + node.dataset.counter
    const headers = {'X-LC-Id': app_id, 'X-LC-Key': app_key}
    const read = async () => {
      const response = await fetch(url, {headers, cache: 'no-store'})
      if (!response.ok) throw Error()
      return response.json()
    }
    let result
    if (increment) {
      // Only retry reads. A timed-out write may have succeeded.
      const response = await fetch(url + '?fetchWhenSave=true', {
        method: 'PUT',
        headers: {...headers, 'Content-Type': 'application/json'},
        body: JSON.stringify({time: {__op: 'Increment', amount: 1}})
      }).catch(() => null)
      if (response?.ok) {
        if (node === uv) {
          try { localStorage.setItem(key, String(Date.now())) } catch {}
        }
        result = await response.json().catch(() => null)
      }
    }
    if (!Number.isSafeInteger(result?.time)) result = await read()
    if (Number.isSafeInteger(result.time)) node.textContent = result.time.toLocaleString('zh-CN')
  }

  function visitor() {
    let due = false
    try {
      due = count && Date.now() - Number(localStorage.getItem(key) || 0) >= 86400000
    } catch {}
    return counter(uv, due)
  }

  const unique = count && navigator.locks
    ? navigator.locks.request(key, visitor)
    : visitor()
  Promise.allSettled([counter(pv, count), unique]).then(() => {
    if ([pv, uv].every(node => node.textContent === '—')) footer.style.display = 'none'
  })
})()
