import { localPath } from '../i18n/routes.js'
import { accounts } from './identity.js'
import { FaGithub, FaEnvelope, FaRss } from 'react-icons/fa'
import { SiGitee, SiBilibili } from 'react-icons/si'

// 全站社交链接唯一源:Hero 侧栏/页脚、BlogPost "关于作者" 等都从这里取,避免多处硬编码。
export const GITHUB_URL = accounts.GitHub

export const SOCIAL_LINKS = [
  { name: 'GitHub',     url: accounts.GitHub,                  icon: FaGithub,      label: 'github.com/gqy20' },
  { name: 'Gitee',      url: accounts.Gitee,                   icon: SiGitee,       label: 'gitee.com/gqy20' },
  { name: 'Bilibili',   url: accounts.Bilibili,      icon: SiBilibili,    label: 'space.bilibili.com/500302320' },
  { name: 'ModelScope', url: accounts.ModelScope,     icon: 'modelscope',  label: 'modelscope.cn/profile/gqy2025' },
  { name: 'RSS',        url: localPath('/rss.xml'),                                  icon: FaRss,         label: 'RSS / Atom feed' },
  { name: 'Email',      url: 'mailto:qingyu_ge@foxmail.com',              icon: FaEnvelope,    label: 'qingyu_ge@foxmail.com' },
]
