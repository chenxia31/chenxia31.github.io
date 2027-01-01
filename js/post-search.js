window.searchPosts = (() => {
  let index
  const normalize = text => text.normalize('NFKC').toLowerCase()
  async function load() {
    const response = await fetch('/local-search.xml')
    if (!response.ok) throw Error('Search index unavailable')
    const xml = new DOMParser().parseFromString(await response.text(), 'application/xml')
    if (xml.querySelector('parsererror') || !xml.querySelector('entry')) throw Error('Invalid search index')
    return Array.from(xml.querySelectorAll('entry'), entry => {
      const title = entry.querySelector('title').textContent
      const url = entry.querySelector('url').textContent
      const tags = Array.from(entry.querySelectorAll('category,tag'), node => node.textContent)
      const body = entry.querySelector('content')?.textContent || ''
      const template = document.createElement('template')
      template.innerHTML = body.replace(/<[^>]*>/g, ' ')
      const content = template.content.textContent.replace(/\s+/g, ' ').trim()
      return {title, url, content, heading: normalize(title), text: normalize([title,...tags,content].join(' '))}
    }).filter(post => post.url.startsWith('/posts/'))
  }
  return async query => {
    index ||= load().catch(error => { index = null; throw error })
    const posts = await index
    const words = normalize(query).trim().split(/\s+/)
    if (!words[0]) return []
    return posts.filter(post => words.every(word => post.text.includes(word)))
      .sort((a,b) => words.filter(w => b.heading.includes(w)).length - words.filter(w => a.heading.includes(w)).length)
  }
})()
