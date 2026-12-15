const scopes = [
  'home', 'blog', 'about', 'journey', 'courses',
  'study', 'terminal', 'search', 'navigation',
  'projects', 'atlas', 'issuelab', 'town',
  'ui', 'theme', 'audio', 'seo',
  'deps', 'build', 'actions', 'hooks', 'config', 'roadmap',
]

export default {
  extends: ['@commitlint/config-conventional'],
  defaultIgnores: false,
  ignores: [message => /^Merge (branch |remote-tracking branch |pull request #)/.test(message)],
  plugins: [{
    rules: {
      'project-subject': ({ subject }) => [
        !subject || (/^[a-z]+ [!-~][ -~]*$/.test(subject) && !/^(fix bugs?|update (code|files?))$/i.test(subject)),
        'Use a lowercase English verb and a specific change, e.g. fix(terminal): restore focus on exit',
      ],
    },
  }],
  rules: {
    'type-enum': [2, 'always', ['feat', 'fix', 'perf', 'refactor', 'style', 'docs', 'test', 'build', 'ci', 'chore']],
    'scope-empty': [2, 'never'],
    'scope-enum': [2, 'always', scopes],
    'header-max-length': [2, 'always', 72],
    'project-subject': [2, 'always'],
  },
}
