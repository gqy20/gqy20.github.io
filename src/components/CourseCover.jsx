import { useState } from 'react'

export default function CourseCover({ episode }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return <span className="course-cover-text" aria-hidden="true">
      <small>GIT / {episode.number}</small>
      <strong>{episode.topic}</strong>
    </span>
  }
  return <img src={episode.cover} loading="lazy" width="1280" height="720" alt=""
    onError={() => setFailed(true)} />
}
