export const identity = {
  tagline: 'I build AI agents and explore how they remember, use tools and work together.',
  interests: 'Sometimes I build things just for the fun of it.',
  introduction: [
    'I like finding out what it takes to turn an idea into something that runs.',
    'I started with a few scripts. Then came tools that could work on their own, and eventually agents that remember and collaborate.',
    'Sometimes I have a problem to solve. Other times I just want to see what happens if I try.',
    'This study holds a few of those experiments.',
  ],
}

export const features = {
  trumanworld: { caption: 'Social simulation', action: 'Run simulation', topic: 'Agent societies', question: 'How does a town remember?', text: 'Make coffee free and watch the news spread among ten residents.' },
  issuelab: { caption: 'Peer review', action: 'Join discussion', topic: 'Research teams', question: 'One paper, four perspectives', text: 'Follow reviewers as they challenge a paper and add evidence in a single GitHub issue.' },
  'article-mcp': { caption: 'Citation graph', action: 'Explore graph', topic: 'Literature search', question: 'How does a question become a reading list?', text: 'Start with a question and follow citations to related work.' },
}

export const covers = {
  trumanworld: 'Residents walking between the library, café and park',
  issuelab: 'Two groups of reviewers disagree on the same paper',
  'article-mcp': 'A citation graph connecting memory, retrieval and evaluation',
}

export const subjects = {
  'ai-agents': {
    short: 'Agents', title: 'AI agents and multi-agent collaboration',
    intro: 'When should a model decide what to do, and when should code set the sequence? Start with an assistant with limited permissions, then see how different roles share evidence and keep disagreements visible.',
  },
  'ai-research': {
    short: 'Research', title: 'AI research tools and MCP',
    intro: 'Follow citations to a primary source, organize notes in Zotero and ask several reviewers to check the evidence behind a claim.',
  },
  'claude-code': {
    short: 'Dev tools', title: 'Claude Code and developer tools',
    intro: 'Did a command fail because of the tool, the environment or its permissions? Start with the output captured by a hook, then look at where the coding session spent its time.',
  },
  'agent-memory': {
    short: 'Memory', title: 'Agent memory and retrieval',
    intro: 'Will the residents remember who they met yesterday? Explore how past records influence the next decision through relationships, continuing conversations and task reviews.',
  },
}

export const stages = {
  consumer: ['Start', 'Listening to a paper', 'I had more papers than I could read. I wanted to listen to their abstracts instead. My first tool connected text extraction, translation and speech synthesis.'],
  'mcp-builder': ['Tools', 'Letting AI find its own sources', 'After listening to one paper, I wanted to know who it cited. I connected search, abstracts and full text so I could follow a question from one paper to the next.'],
  'agent-builder': ['Agents', 'Handing off a whole task', 'A search turned into screening records, organizing files and keeping a log. I wanted to know how a task gets finished, where it goes wrong and where to resume.'],
  collaboration: ['Teams', 'Making room for disagreement', 'What if several roles brought evidence to a public GitHub issue and questioned each other? I kept that discussion in IssueLab.'],
  'agent-society': ['Worlds', 'When agents move into town', 'Give each resident a memory, a schedule and a few neighbors. Then let it rain. Who changes their plans? Who still meets on the corner?'],
  making: ['Making', 'Drawing what changes', 'A moving branch can explain Git. A diagram can retrace a research project. Between courses, experiments and charts, I’m learning to make complex ideas easier to see.'],
}

export const notes = {
  '261214_agent_sandbox': ['Agent permissions and sandboxes', 'Two real failures show where code needs to enforce permissions.'],
  '261214_langgraph_runtime': ['Who picks the next step?', 'A LangGraph diagram shows which decisions you can leave to a model.'],
  '260721_manim_agent': ['Animating math with Manim', 'How scripting, drawing and error correction turn a sentence into a narrated animation.'],
  '260629_agent_sdk_patterns': ['9 patterns for the Claude Agent SDK', 'By my fourteenth project, which pieces was I still writing over and over?'],
  '260628_git_claude_hooks': ['Hooks in Git and Claude Code', 'What should run before a commit, and what should run on every agent action?'],
  '260627_rag_kb_survey': ['8 open-source RAG platforms', 'Compare retrieval quality, deployment and licensing, and see how to reduce errors in answers.'],
}
