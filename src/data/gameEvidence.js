import { locale } from '../i18n/routes.js'
import { msg } from '../i18n/portfolio.js'
import { recordings, runs, venues } from './en/portfolio.js'
// Times are offsets in the published cuts, not simulation ticks or full play times.
const sourceDemos = {
  town: {
    name: 'Truman World',
    title: '公寓停电调查',
    intro: '对照三个视角，留意楚门的调查笔记在切换身份后是否还可见。',
    asset: 'town',
    poster: 'town.jpg',
    duration: 44,
    label: 'UE5 实机 · 离线规则',
    chapters: [
      [0, '进入小镇', '创建世界，选择导演身份。'],
      [10, '导演干预', '导演在地图上选中公寓，触发停电。'],
      [16, '现场调查', '切换到楚门视角。调查现场后，笔记中多了一条见闻。'],
      [29, '询问邻居', '第二条记录来自转述。两条线索指向同一次停电。'],
      [38, '切换视角', '观察者能看见更多居民，个人笔记不会随视角一起转移。'],
    ],
  },
  fakeos: {
    name: 'fakeOS',
    title: 'AI 自主试玩',
    intro: '智能体用 Playwright 操作窗口，不读答案或存档。选取时间点，核对它的判断和画面。',
    asset: 'playtest',
    poster: 'desk.jpg',
    preview: 17,
    duration: 52,
    label: '实录节选 · 2 倍速 · 原解说字幕',
    chapters: [
      [0, '接手渡印', '从空存档开始，智能体先阅读开场交代的任务。'],
      [8, '观察桌面', '进入桌面，寻找可以打开的文件和工具。'],
      [14, '查阅文书', '打开接印札，核对凭据的留存规则。'],
      [22, '检索线索', '智能体根据文书调整查询词，查找渡印的留存记录。'],
      [39, '签收渡印', '根据文书选择留存的凭据，确认签收并进入下一卷。'],
    ],
  },
}

export function startTime(search, duration) {
  const n = Number(new URLSearchParams(search).get('t'))
  return Number.isFinite(n) && n >= 0 && n < duration ? n : 0
}

// Historical rule runs, not a live model or a counterfactual prediction.
const sourcePaths = [
  {
    id: 'normal',
    name: '原址可用',
    venue: 'square', place: '广场',
    time: '06:15',
    result: '两人依照前一天的约定行动，没有发起改约',
    events: [
      [145, '两人按原约出发'],
      [146, '到达广场'],
      [147, '双方在广场会面'],
    ],
  },
  {
    id: 'brief',
    name: '短暂不可用',
    venue: 'square', place: '广场',
    time: '06:20',
    result: '广场在改约确认前恢复可用，双方仍按原约在广场见面',
    events: [
      [145, '停电后提出更换地点'],
      [148, '新地点未获确认，恢复供电后在广场会面'],
    ],
  },
  {
    id: 'long',
    name: '持续不可用',
    venue: 'cafe', place: '咖啡馆',
    time: '06:25',
    result: '双方确认改去咖啡馆，见面时间比原址可用时晚了十分钟',
    events: [
      [145, '一方提出更换地点'],
      [146, '另一方接受新地点'],
      [147, '双方前往咖啡馆'],
      [148, '到达咖啡馆'],
      [149, '双方在咖啡馆会面'],
    ],
  },
]

// Timing, order and venue IDs always come from the original recordings and runs.
export function demosFor(language) {
  if (language !== 'en') return sourceDemos
  return Object.fromEntries(Object.entries(sourceDemos).map(([id, demo]) => [id, {
    ...demo, ...recordings[id],
    chapters: demo.chapters.map(([at], i) => [at, ...recordings[id].chapters[i]]),
  }]))
}
export function pathsFor(language) {
  if (language !== 'en') return sourcePaths
  return sourcePaths.map(path => ({
    ...path, ...runs[path.id], place: venues[path.venue],
    events: path.events.map(([at], i) => [at, runs[path.id].events[i]]),
  }))
}
export const demos = demosFor(locale)
export const paths = pathsFor(locale)

export const chapterAt = (chapters, seconds) =>
  Math.max(
    0,
    chapters.findLastIndex(([at]) => seconds >= at),
  )
export const clock = (seconds) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((n) => String(n).padStart(2, '0')).join(':')

// The timeline and both players share the same chapter summaries.
export function captions({ chapters, duration }) {
  const stamp = (t) => clock(t) + '.000'
  const cues = chapters.map(([start, , text], i) => {
    const end = chapters[i + 1]?.[0] ?? duration
    // Leave one frame between cues so seeking to a chapter doesn't stack adjacent captions.
    const stop = end === duration ? stamp(end) : clock(end - 1) + '.933'
    return stamp(start) + ' --> ' + stop + '\n' + text
  })
  return 'data:text/vtt;charset=utf-8,' + encodeURIComponent('WEBVTT\n\n' + cues.join('\n\n') + '\n')
}

export const meetingFilm = {
  src: '/portfolio/truman-meeting.mp4',
  duration: 42,
  hypotheticalAt: 29.1,
}

// Exact speech intervals from the V4 SRT. Keep silent gaps between lines.
const speech = [
  '00:00.260 --> 00:02.910',
  '00:03.100 --> 00:05.000',
  '00:05.130 --> 00:06.210',
  '00:07.180 --> 00:08.960',
  '00:09.060 --> 00:11.140',
  '00:11.340 --> 00:13.250',
  '00:18.570 --> 00:20.640',
  '00:20.740 --> 00:22.720',
  '00:29.380 --> 00:31.420',
  '00:31.790 --> 00:33.550',
  '00:33.600 --> 00:35.170',
  '00:36.100 --> 00:37.450',
  '00:39.170 --> 00:40.340',
  '00:40.730 --> 00:41.960',
]

export function trailerCaptions(language) {
  const lines = msg('promoCues', { lng: language, returnObjects: true })
  const cues = speech.map((time, i) => time + '\n' + lines[i])
  return 'data:text/vtt;charset=utf-8,' + encodeURIComponent('WEBVTT\n\n' + cues.join('\n\n') + '\n')
}
