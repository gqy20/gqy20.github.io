import { msg } from '../../i18n/study.js'
import { timelineStages } from '../../data/timeline.js'
import { introduction } from '../../data/identity.js'
import { projectPath } from "../../utils/findContent.js"
import { useEffect, useState } from 'react'
import { LuCheck, LuCopy, LuLayers, LuMail } from 'react-icons/lu'
import { SOCIAL_LINKS } from '../../data/social.js'
import { copyText } from '../../utils/clipboard.js'
import { readStudy, sceneAt, scenes } from './ambience.js'
import { featured } from './featured.js'
import StudyLink from './StudyLink.jsx'
import { useProjectsData } from '../../hooks/useProjectsData.js'
import blog from '../../data/blog/index.js'
import { readingNote } from './readingNotes.js'
import './About.css'

const pages = [
  { id: '', label: msg('bio') },
  { id: 'work', label: msg('work') },
  { id: 'research', label: msg('research') },
  { id: 'now', label: msg('now') },
  { id: 'contact', label: msg('contact') },
]
const photos = ['day', 'noon', 'dusk', 'night']
const mail = SOCIAL_LINKS.find(item => item.name === 'Email')

function Recent() {
  const { data, loading, error, retry } = useProjectsData()
  const projects = (data?.allProjects || []).filter(p => !p.isArchived && p.updatedAt)
    .sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,3)
  const releases = (data?.allProjects || []).filter(({url,latestRelease:r}) =>
    url && r?.tagName && r.publishedAt && !r.prerelease && !r.draft
  ).sort((a,b)=>b.latestRelease.publishedAt.localeCompare(a.latestRelease.publishedAt)).slice(0,2)
  const post = blog.posts[0]
  return <div className="note-now">
    {releases.length > 0 && <><h3>{msg('releases')}</h3>
      {releases.map(({name,url,latestRelease:r})=><a key={name} href={url+"/releases/tag/"+encodeURIComponent(r.tagName)} target="_blank" rel="noreferrer">
        <time dateTime={r.publishedAt}>{r.publishedAt.slice(0,10)}</time>
        <span>{name} · {r.tagName}</span>
      </a>)}
    </>}
    <h3>{msg('projectUpdates')}</h3>
    {loading && <small role="status">{msg('loading')}</small>}
    {error && <button onClick={retry}>{msg('tryAgain')}</button>}
    {projects.map(p =>
      <StudyLink key={p.id} to={projectPath(p.name)}>
        <time dateTime={p.updatedAt}>{p.updatedAt.slice(5,10)}</time>
        <span>{p.name}</span>
      </StudyLink>)}
    {post && <>
      <h3>{msg('latestNote')}</h3>
      <StudyLink post={post}><span>{readingNote(post)[0]}</span></StudyLink>
    </>}
  </div>
}

// Flipping a photo is local to the notebook. It never changes the room clock.
function Snapshot({ navigation }) {
  const { desk, put } = navigation
  const mode = desk.photo || readStudy('time')
  const scene = photos.includes(mode) ? mode : sceneAt(new Date().getHours())
  const index = photos.indexOf(scene)
  return <button className="note-photo" onClick={() => put({ ...desk, photo: photos[(index + 1) % photos.length] }, true)}
    aria-label={scenes[scene] + msg('changePhoto')} data-tip={msg('next') + scenes[photos[(index + 1) % photos.length]]}>
    <span className="photo-window" aria-hidden key={scene}
      style={{ backgroundImage: 'url(/study/' + scene + '.webp), url(/study/preview/' + scene + '.webp)' }}>
      <span className="photo-cat" style={{ backgroundImage: 'url(/study/' + (index % 2 ? 'look' : 'cat') + '.webp)' }} />
    </span>
    <span className="photo-caption">Qingyu Ge <small>{scenes[scene]}　0{index + 1} / 04</small></span>
  </button>
}

function Contact() {
  const [result, setResult] = useState('')
  useEffect(() => {
    if (result !== 'copied') return
    const timer = setTimeout(() => setResult(''), 1800)
    return () => clearTimeout(timer)
  }, [result])
  return <>
    <div className="note-email">
      <a href={mail.url}><LuMail aria-hidden />{mail.label}</a>
      <button aria-label={msg('copyEmail')} data-tip={result ? undefined : msg('copyEmail')} data-copied={result === 'copied' || undefined}
        onClick={async () => setResult(await copyText(mail.label) ? 'copied' : 'manual')}>
        {result === 'copied' ? <LuCheck /> : <LuCopy />}
      </button>
    </div>
    <small role="status">{result && (result === 'copied' ? msg('emailCopied') : msg('manualEmailCopy'))}</small>
    <div className="note-socials">
      {SOCIAL_LINKS.filter(item => item !== mail).map(({ name, icon, url }) => {
        const Icon = icon === 'modelscope' ? LuLayers : icon
        return <a key={name} href={url} target="_blank" rel="noreferrer">
          <Icon aria-hidden />{name}
        </a>
      })}
    </div>
  </>
}

export default function About({ navigation }) {
  const { desk, put, open } = navigation
  const section = pages.find(item => item.id === desk.section)?.id || ''
  return <div className="note-spread">
    <div className="note-portrait">
      <Snapshot navigation={navigation} />
      <div>
        <h2 id="sheet-title" tabIndex={-1}>{msg('qingyuGe')}</h2>
        <small>@gqy20</small>
      </div>
    </div>
    <div className="note-text">
      <nav aria-label={msg('notebookSections')}>
        {pages.map(({ id, label }) =>
          <button key={id} aria-pressed={section === id}
            onClick={() => put({ ...desk, section: id }, true)}>{label}</button>
        )}
      </nav>
      <section className="sheet-scroll note-page" key={section}>
        {section === 'now' ? <Recent /> : section === 'research' ? <Research navigation={navigation} /> : section === 'work' ? <>
          {featured.map(({ id, name, topic, Icon }) =>
            <button className="note-work" key={id} onClick={() => open(id)}>
              <Icon aria-hidden /><strong>{name}</strong><small>{topic}</small>
            </button>
          )}
          <div className="note-more">
            <StudyLink to="/projects?view=all">{msg('allProjects')}</StudyLink>
            <StudyLink to="/archive">{msg('engineeringArchive')}</StudyLink>
          </div>
        </> : section === 'contact' ? <Contact /> : <>
          <h3>{msg('onCuriosity')}</h3>
          {introduction.map(line => <p key={line}>{line}</p>)}
          <div className="note-more">
            <button onClick={() => open('issuelab')}>{msg('viewDiscussion')}</button>
            <StudyLink to="/journey" data-tip={timelineStages.map(s=>s.label).join(" · ")}>{msg('journey')}</StudyLink>
          </div>
        </>}
      </section>
    </div>
  </div>
}

function Research({navigation}){
  const questions=[
    ['article-mcp',msg('memoryQuestion'),msg('memoryCaption'),{trail:true}],
    ['issuelab',msg('budgetQuestion'),'BudgetMem · Issue #61',{issue:61}],
    ['trumanworld',msg('townQuestion'),msg('cafSimulation'),{event:'coffee'}],
  ]
  return <div className="note-research">
    <h3>{msg('threeQuestionsAboutMemory')}</h3>
    {questions.map(([id,question,caption,options])=>{
      const {Icon}=featured.find(p=>p.id===id)
      return <button key={id} onClick={()=>navigation.laboratory(id,false,options)}>
        <Icon/><span>{question}<small>{caption}</small></span>
      </button>
    })}
  </div>
}
