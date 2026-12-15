// Shared by the static publisher (plain Node) and the in-app topic route.
import { createElement as h } from 'react'
import { LuBookOpen, LuFiles, LuNetwork, LuTerminal } from 'react-icons/lu'
import { topics } from '../data/topics.js'
import { profiles } from '../data/projectProfiles.js'
import { readingNote } from './study/readingNotes.js'

const symbols = {
  'ai-agents': LuNetwork,
  'ai-research': LuBookOpen,
  'claude-code': LuTerminal,
  'agent-memory': LuFiles,
}

export default function TopicBody({ topic, posts }) {
  const articles = topic.posts
    .map((id) => posts.find((p) => p.slug === id && p.published !== false))
    .filter(Boolean)
  return h(
    'div',
    { className: 'topic-shell' },
    h(
      'nav',
      { className: 'topic-rail', 'aria-label': '阅读专题' },
      topics.map((item) =>
        h(
          'a',
          {
            key: item.slug,
            href: '/topics/' + item.slug + '/',
            'aria-current': topic.slug === item.slug ? 'page' : undefined,
          },
          h(symbols[item.slug], { 'aria-hidden': true }),
          item.short,
        ),
      ),
    ),
    h('header', { className: 'topic-intro' }, h('h1', null, topic.title), h('p', null, topic.intro)),
    h(
      'div',
      { className: 'topic-columns' },
      h(
        'section',
        null,
        h('h2', null, '开源实践'),
        topic.projects.map((name) =>
          h(
            'a',
            {
              key: name,
              className: 'topic-work',
              href: '/projects/' + name.toLowerCase() + '/',
            },
            h('span', null, name),
            h('strong', null, profiles[name].title),
          ),
        ),
      ),
      h(
        'section',
        null,
        h('h2', null, '延伸阅读'),
        articles.map((post) => {
          const [title, lede] = readingNote(post)
          return h(
            'a',
            { key: post.slug, className: 'topic-note', href: '/blog/' + post.slug + '/' },
            h('small', null, post.date + '　' + post.readTime),
            h('strong', null, title),
            h('p', null, lede),
          )
        }),
      ),
    ),
  )
}
