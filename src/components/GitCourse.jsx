import CourseCover from './CourseCover.jsx'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { FaArrowDown, FaExternalLinkAlt, FaPlay } from 'react-icons/fa'
import { LuPanelTopClose, LuRotateCw } from 'react-icons/lu'
import PageHeader from './PageHeader.jsx'
import GitCourseGraph from './GitCourseGraph.jsx'
import GitCourseTitleMark from './GitCourseTitleMark.jsx'
import { GIT_COURSE, getBilibiliPlayerUrl } from '../data/gitCourse.js'
import './GitCourse.css'

export default function GitCourse() {
  const { search } = useLocation()
  useEffect(() => {
    const episode = new URLSearchParams(search).get('episode')
    if (!GIT_COURSE.episodes.some(item => item.number === episode)) return
    document.getElementById('player-' + episode)?.scrollIntoView({ block: 'center' })
  }, [search])
  const [playingEpisode, setPlayingEpisode] = useState(null)
  const [playerKey, setPlayerKey] = useState(0)
  function play(number) {
    setPlayerKey(key => key + 1)
    setPlayingEpisode(number)
  }

  const scrollToEpisodes = () => {
    document.getElementById('episodes')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <section className="git-course-page">
      <PageHeader num="04" title="COURSES" />

      <div className="git-course-shell">
        <motion.header
          className="git-course-hero"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="git-course-hero__copy">
            <h1><span className="git-course-title-text">看得见的</span> <GitCourseTitleMark /></h1>
            <p className="git-course-hero__lede">{GIT_COURSE.description}</p>
            <ul className="git-course-facts" aria-label="课程信息">
              <li>{GIT_COURSE.episodes.length} 集</li>
              <li>{GIT_COURSE.totalDuration}</li>
              <li>4K</li>
              <li>中文讲解</li>
            </ul>
            <button type="button" className="git-course-jump" onClick={scrollToEpisodes}>
              浏览课程 <FaArrowDown aria-hidden="true" />
            </button>
          </div>

          <div className="git-course-hero__visual">
            <GitCourseGraph />
          </div>
        </motion.header>


        <ol id="episodes" className="git-course-episodes">
          {GIT_COURSE.episodes.map((episode) => {
            const isPublished = Boolean(episode.bvid && episode.url)
            const isPlaying = isPublished && playingEpisode === episode.number
            const mediaId = 'player-' + episode.number
            function collapse() {
              setPlayingEpisode(null)
              document.getElementById(mediaId + '-toggle')?.focus({ preventScroll: true })
            }

            return (
              <motion.li
                key={episode.number}
                onKeyDown={event => {
                  if (event.key === 'Escape' && isPlaying) collapse()
                }}
                className={`git-course-episode ${isPlaying ? 'is-playing' : ''} ${isPublished ? '' : 'is-pending'}`}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-64px' }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="git-course-episode__media" id={mediaId}>
                  {isPlaying ? (
                      <iframe
                        key={playerKey}
                        src={getBilibiliPlayerUrl(episode.bvid)}
                        title={`播放：${episode.title}`}
                        loading="lazy"
                        scrolling="no"
                        frameBorder="0"
                        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                  ) : isPublished ? (
                    <button
                      type="button"
                      className="git-course-episode__poster"
                      onClick={() => {
                        play(episode.number)
                        document.getElementById(mediaId + '-toggle')?.focus({ preventScroll: true })
                      }}
                      aria-label={`播放第 ${episode.number} 集：${episode.title}`}
                    >
                      <CourseCover episode={episode} />
                      <span className="git-course-episode__play" aria-hidden="true">
                        <FaPlay />
                      </span>
                      <span className="git-course-episode__duration">{episode.duration}</span>
                    </button>
                  ) : (
                    <div className="git-course-episode__poster git-course-episode__poster--pending">
                      <CourseCover episode={episode} />
                      <span className="git-course-episode__status">待发布</span>
                      <span className="git-course-episode__duration">{episode.duration}</span>
                    </div>
                  )}
                </div>

                <div className="git-course-episode__copy">
                  <div className="git-course-episode__meta">
                    <span>EP.{episode.number}</span>
                    <span>{episode.topic}</span>
                  </div>
                  <h2>{episode.title}</h2>
                  <p>{episode.description}</p>
                  <div className="git-course-episode__actions">
                    {isPublished ? (
                      <>
                        <button type="button" className="player-toggle" id={mediaId + '-toggle'}
                          aria-controls={mediaId} aria-expanded={isPlaying}
                          aria-label={isPlaying ? '收起第 ' + episode.number + ' 集播放器' : '在此播放第 ' + episode.number + ' 集'}
                          onClick={() => isPlaying ? collapse() : play(episode.number)}>
                          {isPlaying ? <LuPanelTopClose aria-hidden /> : <FaPlay aria-hidden />}
                          {isPlaying ? '收起' : '播放'}
                        </button>
                        <a href={episode.url} target="_blank" rel="noopener noreferrer">
                          B 站观看 <FaExternalLinkAlt aria-hidden="true" />
                        </a>
                        {isPlaying && <button type="button" className="player-retry" title="重新加载播放器"
                          aria-label="重新加载播放器" onClick={() => play(episode.number)}><LuRotateCw aria-hidden /></button>}
                      </>
                    ) : (
                      null
                    )}
                  </div>
                </div>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
