import { LuBookmark } from 'react-icons/lu'
import blog from '../../data/blog/index.json'
import { readingNote } from './readingNotes.js'
import { getStamps } from './Drawer.jsx'
import { lastVisit } from './visits.js'
import './Collection.css'

export function shelfBooks(posts, last) {
  const books = posts.filter(post => post.published !== false)
  const visible = books.slice(0, 10)
  const marked = books.find(p => p.slug === last)
  if (marked && !visible.includes(marked)) visible[visible.length - 1] = marked
  return visible
}

export function BookSpines() {
  const last = lastVisit('article')
  const posts = shelfBooks(blog.posts, last)
  return <span className="book-collection" aria-hidden>
    {posts.map((p, index) => {
      const code = [...p.slug].reduce((sum, c) => sum + c.charCodeAt(0), 0)
      return <span className={'volume cloth-' + index % 5} key={p.slug} data-book={p.slug}
        style={{ height: (78 + code % 20) + '%' }}>
        <i />
        {p.slug === last && <LuBookmark className="ribbon" fill="currentColor" />}
        <b>{readingNote(p)[0]}</b>
      </span>
    })}
  </span>
}

export function BoardPhoto() {
  const last = lastVisit('photo')
  if (!last || !getStamps()[last] || !['day','noon','dusk','night'].includes(last)) return null
  return <span className="board-photo" aria-hidden>
    <img src={'/study/preview/' + last + '.webp'} alt="" onError={e => { e.currentTarget.parentElement.hidden = true }} />
  </span>
}
