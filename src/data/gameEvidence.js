// Times are offsets in the published cuts, not simulation ticks or full play times.
export const demos = {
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
      [22, '尝试查询', '从文件柜找到查询入口，尝试查找指印。'],
      [31, '查询未命中', '查询“季伯指印”没有命中，窗口下方出现“未查到”。'],
      [36, '对照反馈', '智能体认为旧提示还在。窗口已有新回复，输入框上方也恢复了引导文字。'],
      [39, '签收渡印', '根据文书选择留存的凭据，确认签收并进入下一卷。'],
    ],
  },
}

export function startTime(search, duration) {
  const n = Number(new URLSearchParams(search).get('t'))
  return Number.isFinite(n) && n >= 0 && n < duration ? n : 0
}

// Historical rule runs, not a live model or a counterfactual prediction.
export const paths = [
  {
    id: 'normal',
    name: '正常供电',
    place: '广场',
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
    name: '短暂停电',
    place: '广场',
    time: '06:20',
    result: '新提议尚未得到确认，广场已恢复供电，因此原约仍然有效',
    events: [
      [145, '停电后提出更换地点'],
      [148, '新地点未获确认，恢复供电后在广场会面'],
    ],
  },
  {
    id: 'long',
    name: '持续停电',
    place: '咖啡馆',
    time: '06:25',
    result: '改约得到确认，两人在新地点见面，比正常供电时晚了十分钟',
    events: [
      [145, '一方提出更换地点'],
      [146, '另一方接受新地点'],
      [147, '双方前往咖啡馆'],
      [148, '到达咖啡馆'],
      [149, '双方在咖啡馆会面'],
    ],
  },
]

export const integration = 'https://github.com/gqy20/TrumanWorld/blob/main/docs/engineering/INTEGRATION_TESTING.md'
export const architecture =
  'https://github.com/gqy20/TrumanWorld/blob/main/docs/engineering/AGENT_WORLD_ARCHITECTURE.md'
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
