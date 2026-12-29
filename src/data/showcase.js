import { locale } from '../i18n/routes.js'
import { covers } from './en/editorial.js'
const source = [
  { id:'trumanworld', name:'TrumanWorld', alt:'居民在图书馆、咖啡馆和公园之间活动的小镇' },
  { id:'issuelab', name:'IssueLab', alt:'同一篇论文在两组同行评审中的不同意见' },
  { id:'article-mcp', name:'article-mcp', alt:'从记忆、检索和评测出发的文献关联图' },
]

export const showcasesFor = language => language === 'en'
  ? source.map(item => ({ ...item, alt: covers[item.id] })) : source
export const showcases = showcasesFor(locale)

export const showcasePath = id => '/projects/' + id + '/'
