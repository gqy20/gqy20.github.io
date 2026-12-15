import { useParams } from 'react-router-dom'
import PageHeader from './PageHeader.jsx'
import { MissingPage } from './Recovery.jsx'
import TopicBody from './TopicBody.js'
import { topics } from '../data/topics.js'
import blog from '../data/blog/index.json'

export default function TopicPage() {
  const { slug } = useParams()
  const topic = topics.find((t) => t.slug === slug)
  if (!topic) return <MissingPage />
  return (
    <section className="topic-page">
      <PageHeader />
      <TopicBody topic={topic} posts={blog.posts} />
    </section>
  )
}
