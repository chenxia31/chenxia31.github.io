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
  let posts
  function search(){
    if (!posts) return
    const query = input.value.trim().toLowerCase()
    const hits = query ? posts.filter(post=>query.split(/\s+/).every(word=>post.text.includes(word))) : []
    results.replaceChildren()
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
    if (posts) return search()
    status.textContent='正在加载…'
    try {
      const response=await fetch('/local-search.xml')
      if(!response.ok) throw Error()
      const xml=new DOMParser().parseFromString(await response.text(),'application/xml')
      if(!xml.querySelector('entry')) throw Error()
      posts=[...xml.querySelectorAll('entry')].map(entry=>{
        const title=entry.querySelector('title').textContent
        const content=entry.querySelector('content')?.textContent || ''
        return {title,url:entry.querySelector('url').textContent,text:(title+' '+content.replace(/<[^>]*>/g,' ')).toLowerCase()}
      }).filter(post=>post.url.startsWith('/posts/'))
      search()
    } catch {status.textContent='搜索暂时不可用，请关闭后重试。'}
  })
})()
