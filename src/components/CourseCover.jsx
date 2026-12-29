import { isEnglish } from '../i18n/routes.js'
import { useState } from 'react'

export default function CourseCover({ episode }) {
  const [status, setStatus] = useState('pending')
  const fallback = (
    <span className="course-cover-text" aria-hidden="true">
      <small>GIT / {episode.number}</small>
      <strong>{episode.topic}</strong>
    </span>
  )
  if (isEnglish || status === 'failed') return fallback
  return <>
    {status === 'pending' && fallback}
    <img src={episode.cover} loading="lazy" width="1280" height="720" alt=""
      onLoad={() => setStatus('ready')} onError={() => setStatus('failed')} />
  </>
}
