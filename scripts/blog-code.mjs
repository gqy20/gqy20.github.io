import { isDeepStrictEqual } from 'node:util'
import Prism from 'prismjs'
import 'prismjs/components/prism-python.js'
import 'prismjs/components/prism-go.js'
import 'prismjs/components/prism-bash.js'
import 'prismjs/components/prism-json.js'
import 'prismjs/components/prism-yaml.js'

const han = /\p{Script=Han}/u

// Preserve schema keys, placeholders, flags, identifiers and quantities even
// when they occur inside a translated prompt, error message or shell transcript.
const protectedParts = line => line.match(/"[\w-]+"(?=\s*:)|\$?\{[\w.]+\}|--[\w-]+|\w+_\w+|\d+|\[y\/N\]|\\.|["{}[\]]/g)
function sameLines(source, target, compare) {
  const original = source.split('\n')
  const translated = target.split('\n')
  return original.length === translated.length && original.every((line, i) =>
    line === translated[i] || (han.test(line) && /[a-z]/i.test(translated[i]) && compare(line, translated[i])))
}

function sameTokens(a, b, type) {
  if (a === b) return true
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((token, i) => sameTokens(token, b[i], type))
  }
  if (a instanceof Prism.Token) {
    return b instanceof Prism.Token && a.type === b.type && sameTokens(a.content, b.content, a.type)
  }
  if (typeof b !== 'string') return false
  if (type === 'comment') return sameLines(a, b, () => true)
  return (type === 'string' || type === 'triple-quoted-string') && sameLines(a, b, sameParts)
}

function sameParts(a, b) {
  return isDeepStrictEqual(protectedParts(a), protectedParts(b))
}

export function matchingExample(language, source, target) {
  if (han.test(target)) return false
  if (source === target || !language || language === 'mermaid') return true
  const grammar = Prism.languages[language]
  if (!grammar) return false
  const compare = (a, b) => sameTokens(Prism.tokenize(a, grammar), Prism.tokenize(b, grammar))
  if (language !== 'bash') return compare(source, target)

  // In recorded sessions only the lines starting with "$ " are commands.
  // Tokenize shell scripts line by line to isolate nested command substitutions.
  const transcript = /^\$ /m.test(source)
  return sameLines(source, target, (a, b) => {
    if (!transcript || /^\s*#/.test(a)) return compare(a, b)
    return !/^\s*\$ /.test(a) && !/^\s*\$ /.test(b) && sameParts(a, b)
  })
}
