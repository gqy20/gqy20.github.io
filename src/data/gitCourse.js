import { locale } from '../i18n/routes.js'
import * as english from './en/gitCourse.js'
import lessons from './gitLessons.json' with { type:'json' }

const topics = [
  'Git 对象', '工作区与暂存区', 'Commit 快照', '分支指针', 'HEAD 的位置',
  '合并与冲突', 'Rebase 重放', '撤销修改', 'Diff 对比', '选择提交',
  'Tag 与 Branch', '远端跟踪分支', '远端同步', 'Ahead 与 Behind', '冲突的三份版本',
  'Reflog 找回提交', '分块暂存',
]
const descriptions = [
  '沿着一次提交打开目录树，找到真正保存文件内容的 blob。',
  '同一个文件可以同时有两份修改。下一次提交究竟会带走哪份？',
  '拆开提交对象，沿着根树、父提交和说明找到一次快照。',
  '创建分支时只多了一条引用。切换分支后，看看谁会跟随下一次提交移动。',
  '从 HEAD 沿分支引用找到提交，再观察分离 HEAD 会发生什么。',
  '从共同祖先出发，比较快进、三方合并和冲突。',
  '把修改逐个重放到新的起点，观察提交身份为什么会变。',
  '从同一个仓库状态出发，分别观察分支、暂存区和工作区。',
  '沿三层状态找出 git diff 和 git diff --staged 各自比较的内容。',
  '从 HEAD 出发，按祖先关系或提交区间定位一段历史。',
  '为同一个提交创建标签和分支，再观察下一次提交会移动哪个名字。',
  '区分服务器上的分支、本地的远端跟踪引用与当前分支。',
  '依次观察 fetch、pull、push 改变的对象和引用。',
  '沿两个分支回溯共同历史，数清各自独有的提交。',
  '冲突发生时，检查暂存区中的共同祖先、当前版本与对方版本。',
  '从本地引用移动记录中定位原来的提交，再为它创建救援分支。',
  '同一个文件里有两处独立修改，用交互式暂存把它们分成两次提交。',
]

function clock(seconds) {
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}

export const gitExperiments = new Set(["02","04","08"])

const episodes = lessons.episodes.map(e=>({
  ...e, short:topics[+e.number-1] || e.topic, description:descriptions[+e.number-1] || e.title,
  duration:clock(e.seconds), cover:'/courses/git/ep'+e.number+'.webp',
  url:'https://www.bilibili.com/video/'+e.bvid+'/',
}))

const source = {
  slug:'git', title:lessons.title, description:lessons.tagline, episodes,
  seasons:[...new Set(episodes.map(e=>e.season))],
  totalDuration:clock(episodes.reduce((sum,e)=>sum+e.seconds,0)),
}

export function courseFor(language) {
  if (language !== 'en') return source
  const seasons = source.seasons.map((_, i) => 'Season ' + (i + 1))
  return {
    ...source, title: english.title, description: english.description, seasons,
    episodes: episodes.map(episode => {
      const [title, short, description] = english.lessons[episode.number] ||
        [episode.title, episode.short, episode.description]
      return { ...episode, title, short, description, topic: short, season: seasons[source.seasons.indexOf(episode.season)] }
    }),
  }
}

export const GIT_COURSE = courseFor(locale)

export function getBilibiliPlayerUrl(bvid) {
  const params = new URLSearchParams({
    bvid,
    autoplay: '1',
    danmaku: '0',
    poster: '1',
    refer: '1',
  })

  return `https://player.bilibili.com/player.html?${params.toString()}`
}
