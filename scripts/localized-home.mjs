import { origin } from './search-revisions.mjs'

export function localizedHome(html, language) {
  if (language !== 'en') return html
  const title = 'Qingyu Ge (gqy20) | AI Agents and Open Source'
  const description = 'Explore Qingyu Ge’s interactive study. Try AI agent simulations, trace scientific papers, browse open-source projects and read engineering notes.'
  return html
    .replace('lang="zh-CN"', 'lang="en"')
    .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>')
    .replace(/((?:name|property)="(?:og:|twitter:)?description" content=")[^"]+"/g, '$1' + description + '"')
    .replace(/(property="(?:og|twitter):title" content=")[^"]+"/g, '$1' + title + '"')
    .replace(/(property="og:image:alt" content=")[^"]+"/, '$1A blueprint of Qingyu Ge’s study and a rainy night at the desk"')
    .replaceAll(origin + '/"', origin + '/en/"')
    .replace('href="/rss.xml"', 'href="/en/rss.xml"')
    .replace('href="/atom.xml"', 'href="/en/atom.xml"')
    .replace('正在打开页面', 'Opening page')
    .replace('交互书房需要 JavaScript。', 'The interactive study requires JavaScript.')
    .replace('重新加载', 'Reload')
}
