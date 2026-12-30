import { msg } from '../../../i18n/terminal.js'
// Every example can be executed by the same local interpreter as typed input.
export const groups = [
  [
    'tryIt',
    [
      ['sky --meteor', msg('meteorExample')],
      ['bonsai --seed 42', msg('treeExample')],
      ['swarm 128', msg('flockExample')],
      ['projects --orbit', msg('findProjectsAmongTheStars')],
      ['ai debate', msg('threeVoicesDebateAQuestion')],
      ['coffee', msg('coffeeExample')],
      ['demo', msg('replayTheOpening')],
      ['shuffle', msg('trySomethingAtRandom')],
    ],
  ],
  [
    'explore',
    [
      ['whoami', msg('meetTheAuthor')],
      ['git graph', msg('projectTimeline')],
      ['papers', msg('papersAndCitations')],
      ['skills', msg('projectsAndTools')],
      ['fortune', msg('pickARandomArticle')],
      ['neofetch', msg('terminalProfile')],
      ['projects', msg('projectDirectory')],
      ['blog', msg('blog')],
      ['courses', msg('courses')],
      ['about', msg('aboutMe')],
      ['study', msg('study')],
      ['pet', msg('wakeBitcat')],
    ],
  ],
  [
    'motion',
    [
      ['donut', msg('spinningRing')],
      ['rain', msg('asciiRain')],
      ['cat', msg('playWithTheCat')],
      ['sl', msg('steamTrain')],
      ['sand --water', msg('waterAndSandUnderGravity')],
      ['life --glider', msg('gameOfLife')],
      ['maze --solve', msg('solveAMaze')],
      ['stars', msg('rotateTheStarMap')],
      ['swarm 80 --predator', msg('avoidAPredator')],
      ['bonsai --sakura', msg('cherryBlossoms')],
    ],
  ],
  [
    'agents',
    [
      ['ai', msg('talkToTheLocalAssistant')],
      ['ai spawn 8', msg('qTeam')],
      ['ai society', msg('followNewsThroughTown')],
      ['ai memory', msg('viewAndReplayMemories')],
      [msg('rememberExample'), msg('saveASessionMemory')],
      ['ai dream | stars', msg('turnAMemoryIntoStars')],
      ['ai spawn 20 | swarm', msg('formATeam')],
      ['ai ps', msg('listAgents')],
      ['ai arena maze', msg('mazeRace')],
      [msg('aiAskRecentTasks'), msg('checkTaskProgress')],
      ['ai fork 0.3', msg('simulateAnotherShot')],
      ['ai diff', msg('compareTwoShots')],
      ['ai analyze', msg('checkStatements')],
      ['ai explain', msg('explainHelp')],
      ['ai forget', msg('clearSessionMemory')],
      ['ai exit', msg('leaveAssistant')],
    ],
  ],
  [
    'workstation',
    [
      ['pool', msg('poolHall')],
      ['race', msg('compareTwoRoutes')],
      ['relay', msg('relay')],
      ['codex', msg('simulateACodexShot')],
      ['claude', msg('simulateAClaudeShot')],
      ['wolf', msg('werewolf')],
      ['next', msg('nextStatement')],
      ['status', msg('taskStatus')],
      ['watch shots', msg('watchShotsLive')],
      ['plans', msg('routePlans')],
      ['shots', msg('shotLog')],
      ['clues', msg('reviewStatements')],
      ['shots | ai explain', msg('analyzeShots')],
      ['cat ~/wolf/chat.log | ai analyze', msg('analyzeTheTranscript')],
    ],
  ],
  [
    'commands',
    [
      ['ls', msg('listDirectory')],
      ['cd ~/projects/cc_plugins', msg('enterAProject')],
      ['cat README.md', msg('readTheOverview')],
      ['open',msg('openEntryHelp')],
      ['related',msg('filterAndSelectRelatedContent')],
      ["learn",msg('learnDescription')],
      ['learn git branch',msg('practiceGitBranching')],
      ['journey',msg('journey')],
      ['pwd', msg('currentDirectory')],
      ['env', msg('environment')],
      ['echo Qingyu | life', msg('growAPatternFromText')],
      ['grep Pool ~/tasks.log', msg('filterTasks')],
      ['history', msg('sessionHistory')],
      ['clear', msg('clearScreen')],
      ['help --all', msg('textManual')],
      ['exit', msg('minimizeTerminal')],
    ],
  ],
]

export const manual = groups
  .map(
    ([title, rows]) =>
      msg(title) + '\n' + rows.map(([cmd, label]) => '  ' + cmd.padEnd(29) + ' ' + label).join('\n'),
  )
  .join('\n\n')

export const surprises = [
  'sky --meteor',
  'bonsai --seed 42',
  'swarm 128',
  'life --glider',
  'donut',
  'rain',
  'cat',
  'sl',
  'sand --water',
  'maze --solve',
  'ai society',
  'ai debate',
]

export function opening(scene, hour) {
  if (scene === 'day') return hour < 8 ? 'bonsai --seed 42' : 'ai spawn 20 | swarm'
  if (scene === 'noon') return 'donut'
  if (scene === 'dusk') return 'sand --water'
  if (hour === 23 || hour < 5) return 'cat'
  return hour === 21 ? 'rain' : 'sky --meteor'
}

export function suggestion(prefix, history, mode) {
  if (!prefix || prefix.includes('\n')) return ''
  const previous = history.findLast((s) => !s.includes('\n') && s.startsWith(prefix) && s !== prefix)
  if (previous) return previous
  const examples = mode ? groups[3][1].slice(1).map(([s]) => '/' + s.slice(3)) : surprises
  return examples.find((s) => s.startsWith(prefix)) || ''
}
