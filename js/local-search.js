(() => {
  const input = document.querySelector('#local-search-input')
  const list = document.querySelector('#local-search-result')
  const modal = jQuery('#modalSearch')
  if (!input || !list) return
  list.setAttribute('aria-live','polite')
  async function search() {
    const query = input.value.trim()
    list.replaceChildren()
    if (!query) return
    list.textContent = '正在搜索…'
    try {
      const hits = await window.searchPosts(query)
      if (query !== input.value.trim()) return
      list.textContent = hits.length ? '' : '没有找到文章，试试更短的关键词。'
      for (const post of hits) {
        const link = document.createElement('a')
        link.className = 'list-group-item list-group-item-action font-weight-bolder search-list-title'
        link.href = post.url
        link.textContent = post.title
        const excerpt = document.createElement('p')
        excerpt.className = 'search-list-content'
        const keyword = query.split(/\s+/)[0]
        const pos = post.content.toLowerCase().indexOf(keyword.toLowerCase())
        const start = Math.max(0, pos - 20)
        const end = start + 100
        if (pos >= 0) {
          const mark = document.createElement('mark')
          mark.textContent = post.content.slice(pos, pos + keyword.length)
          excerpt.append(post.content.slice(start,pos), mark, post.content.slice(pos + keyword.length,end))
        } else excerpt.textContent = post.content.slice(start,end)
        if (end < post.content.length) excerpt.append('…')
        list.append(link, excerpt)
      }
    } catch {
      if (query === input.value.trim()) list.textContent = '搜索暂时不可用，请重新输入关键词。'
    }
  }
  input.addEventListener('input',search)
  modal.on('shown.bs.modal', () => input.focus())
  modal.on('hidden.bs.modal', () => { input.value = ''; list.replaceChildren() })
})()
