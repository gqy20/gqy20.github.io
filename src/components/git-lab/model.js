import { msg } from '../../i18n/course.js'
import scenes from './fixtures.json' with { type: 'json' }

export const versions = {
  v0: '<Header />',
  v1: '<Header title="Git" />',
  v2: 'trackClick();\n<Header title="Git" />',
}
export const branches = ['base', 'withFeature', 'switched', 'prepared', 'committed']
export const commands = [
  'git branch feature',
  'git switch feature',
  'git add app.js',
  'git commit -m "try new header"',
  'git log --oneline',
]
export const undoOptions = {
  soft: ['--soft', 'git reset --soft HEAD~', msg('resetSoft')],
  mixed: ['--mixed', 'git reset --mixed HEAD~', msg('resetMixed')],
  hard: ['--hard', 'git reset --hard HEAD~', msg('resetHard')],
  restored: ['restore', 'git restore app.js', msg('restoreFile')],
  reverted: [
    'revert',
    'git revert --no-edit HEAD',
    msg('revertCommit'),
  ],
}
export const startUndo = scenes['08'].start
export function undoResult(mode) {
  const result = scenes['08'][mode]
  return mode === 'reverted' ? { ...result, index: 'v2', workingTree: 'v2' } : result
}

export function initialLab(number) {
  if (number === '04') return { step: 0, ...scenes['04'].base }
  if (number === '08') return { mode: 'soft' }
  const example = scenes['02'].stagedAndModified
  return {
    head: versions.v0,
    index: versions[example.index[0].split(':')[1]],
    work: versions[example.workingTree[0].split(':')[1]],
    commits: 0,
    command: 'git status --short',
    compare: 'index',
  }
}

export function operate(state, action) {
  switch (action.type) {
    case 'reset':
      return initialLab(action.number)
    case 'edit':
      return { ...state, work: action.value, command: 'git status --short', compare: 'work' }
    case 'stage':
      return { ...state, index: state.work, command: 'git add app.js', compare: 'index' }
    case 'commit':
      return state.index === state.head
        ? state
        : {
            ...state,
            head: state.index,
            commits: state.commits + 1,
            command: 'git commit -m "update app"',
            compare: 'work',
          }
    case 'diff':
      return {
        ...state,
        compare: action.value,
        command:
          action.value === 'work'
            ? 'git diff'
            : action.value === 'head'
              ? 'git diff HEAD'
              : 'git diff --staged',
      }
    case 'advance': {
      const step = state.step + 1
      if (!branches[step]) return state
      return { step, ...scenes['04'][step === 3 ? 'switched' : branches[step]] }
    }
    case 'compare':
      return Object.hasOwn(undoOptions, action.value) ? { mode: action.value } : state
    default:
      return state
  }
}
