import { lazy, Suspense } from 'react'
import { RecoveryBoundary } from './Recovery.jsx'

const BlogArt = lazy(() => import('./BlogVisual'))
const ProjectArt = lazy(() => import('./ProjectVisual'))

// A missing illustration should never replace the page or its controls.
function Illustration({ className, children }) {
  const paper = <div className={className + ' visual-paper'} aria-hidden />
  return <RecoveryBoundary local={paper}>
    <Suspense fallback={paper}>{children}</Suspense>
  </RecoveryBoundary>
}

export function BlogVisual(props) {
  return <Illustration className="blog-visual"><BlogArt {...props} /></Illustration>
}

export function ProjectVisual(props) {
  return <Illustration className="project-visual"><ProjectArt {...props} /></Illustration>
}
