import { msg } from '../i18n/projects.js'
import { locale } from '../i18n/routes.js'

// These examples only format text. Keep the executable and flags fixed.
const inputs = {
  'quick-template': { token: 'python', label: msg('projectLanguage'), options: ['Python', 'Go', 'TypeScript'] },
  zotero_cli: { token: 'memory', label: msg('searchTerm') },
  justdo: { token: '"购买牛奶"', sample: 'taskSample', label: msg('taskText') },
  'minimax-studio': { token: '"早上好"', sample: 'voiceSample', label: msg('speechText') },
}

function argument(value) {
  return /^[a-zA-Z0-9_.]+$/.test(value) ? value : "'" + value.replaceAll("'", "'\\''") + "'"
}

export function exampleFor(name, command, language = locale) {
  const input = inputs[name]
  const initial = input?.sample ? msg(input.sample, { lng: language }) : input?.token ?? ''
  const format = (value = initial) => input ? command.replace(input.token, () => argument(value)) : command
  return { input, initial, format }
}
