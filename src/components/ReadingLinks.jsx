import { localPath } from '../i18n/routes.js'
import { Link } from 'react-router-dom'
import { readingNote } from './study/readingNotes.js'
import './ReadingLinks.css'

export default function ReadingLinks({ posts, heading, className, state, preview = false }) {
  if (!posts.length) return null
  const direct = document.querySelector('#root[data-post], #root[data-project]')
  return (
    <nav className={'reading-links ' + className} aria-label={heading}>
      <h2>{heading}</h2>
      {posts.map(post => {
        const [title, intro] = readingNote(post)
        const path = '/blog/' + post.slug
        const hint = preview ? intro : undefined
        const label = <>
          <span className="reading-label">{title}</span>
          <small>{post.readTime}</small>
          {intro && <span className="reading-intro" data-tip-inline="">{intro}</span>}
        </>
        return direct
          ? <a key={post.id} data-tip={hint} href={localPath(path + '/')}>{label}</a>
          : <Link key={post.id} data-tip={hint} to={path} state={state}>{label}</Link>
      })}
    </nav>
  )
}
