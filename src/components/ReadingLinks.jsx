import { Link } from 'react-router-dom'
import { readingNote } from './study/readingNotes.js'
import './ReadingLinks.css'

export default function ReadingLinks({ posts, heading, className, state }) {
  if (!posts.length) return null
  const direct = document.querySelector('#root[data-post], #root[data-project]')
  return (
    <nav className={'reading-links ' + className} aria-label={heading}>
      <h2>{heading}</h2>
      {posts.map(post => {
        const [title, intro] = readingNote(post)
        const path = '/blog/' + post.slug
        const label = <>
          <span className="reading-label">{title}</span>
          <small>{post.readTime}</small>
          {intro && <span className="reading-intro">{intro}</span>}
        </>
        return direct
          ? <a key={post.id} href={path + '/'}>{label}</a>
          : <Link key={post.id} to={path} state={state}>{label}</Link>
      })}
    </nav>
  )
}
