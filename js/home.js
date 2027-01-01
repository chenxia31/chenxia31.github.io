(() => {
  const list = document.querySelector('.tabs')
  const tabs = [...list.querySelectorAll('a')]
  const panel = tab => document.getElementById('panel-' + tab.dataset.section)
  list.setAttribute('role','tablist')
  function select(active) {
    for (const tab of tabs) {
      const chosen = tab === active
      tab.tabIndex = chosen ? 0 : -1
      tab.setAttribute('aria-selected', String(chosen))
      panel(tab).hidden = !chosen
    }
  }
  function restore() {
    select(tabs.find(tab => location.hash === '#' + tab.dataset.section) || tabs[0])
  }
  tabs.forEach((tab,i) => {
    const target = panel(tab)
    tab.setAttribute('role','tab')
    tab.setAttribute('aria-controls', target.id)
    target.setAttribute('role','tabpanel')
    target.tabIndex = 0
    tab.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      const hash = '#' + tab.dataset.section
      if (location.hash !== hash) history.pushState(null,'',hash)
      select(tab)
    })
    tab.addEventListener('keydown', e => {
      const index = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key]
      if (index === undefined) return
      e.preventDefault()
      const next = tabs[(index+tabs.length)%tabs.length]
      next.focus()
      next.click()
    })
  })
  window.addEventListener('hashchange',restore)
  restore()

  const dialog = document.querySelector('#search')
  const input = dialog.querySelector('input')
  const results = dialog.querySelector('ul')
  const status = dialog.querySelector('p')
  async function search(){
    const query = input.value.trim()
    results.replaceChildren()
    status.textContent = '正在加载…'
    let hits
    try {
      hits = await window.searchPosts(query)
    } catch {
      status.textContent = '搜索暂时不可用，请重新输入关键词。'
      return
    }
    if (input.value.trim() !== query) return
    status.textContent = query ? '找到 '+hits.length+' 篇文章' : '输入关键词搜索全站文章'
    for(const post of hits){
      const row = document.createElement('li')
      const a = document.createElement('a')
      a.textContent = post.title
      a.href = post.url
      row.append(a)
      results.append(row)
    }
  }
  input.addEventListener('input',search)
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.isComposing){
      e.preventDefault()
      results.querySelector('a')?.click()
    }
  })
  dialog.addEventListener('click',e=>{if(e.target===dialog && !dialog.matches(':hover'))dialog.close()})
  document.querySelector('#open-search').addEventListener('click',async()=>{
    dialog.showModal()
    input.focus()
    search()
  })
})()
