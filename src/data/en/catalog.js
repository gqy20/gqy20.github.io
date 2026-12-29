export const tracks = {
  all: ['All projects', 'All'],
  featured: ['Featured projects', 'Featured'],
  'agent-systems': ['Agent systems', 'Agents'],
  'tool-interfaces': ['Tool interfaces', 'Interfaces'],
  'knowledge-work': ['Knowledge work', 'Knowledge'],
  automation: ['Automated workflows', 'Automation'],
  'ai-devtools': ['AI developer tools', 'Dev tools'],
  'domain-tools': ['Domain applications', 'Applications'],
}

export const narratives = {
  TrumanWorld: {
    title: 'An AI town with a memory',
    summary: 'Residents form memories, make plans and build relationships. Observers can change the environment, but each resident decides how to react.',
    problem: 'It takes more than one conversation to see how memories, relationships and the world change over time.',
    built: ['Memory loop', 'Planning', 'Social interactions', 'Observer controls', 'Web UI'],
    aiRole: 'Residents choose actions based on what they remember and what they see around them.',
  },
  zotero_cli: {
    title: 'Give agents a working research library',
    summary: 'Claude Code and Codex can search Zotero, read PDFs, manage annotations and generate citations.',
    problem: 'To work with a researcher’s sources, agents need access to the library itself.',
    built: ['Go CLI', 'Zotero interface', 'PDF reader', 'Citations'],
    aiRole: 'The agent uses the command line to read, organize and reuse material from the library.',
  },
  TrendPluse: {
    title: 'Spot trends in AI development',
    summary: 'Track AI coding and agent projects on GitHub and use a model to organize the findings.',
    problem: 'New developments appear quickly. Following them takes continuous collection, filtering and synthesis.',
    built: ['Data collection', 'Model analysis', 'Trend reports', 'Automatic updates'],
    aiRole: 'The model identifies trends across project updates and summarizes what changed.',
  },
  IssueLab: {
    title: 'Host a multi-agent discussion in an issue',
    summary: 'Follow a debate between research personas as they respond to one another asynchronously in GitHub Issues.',
    problem: 'A final answer can hide the questions and disagreements that shaped it.',
    built: ['Discussion workflow', 'Personas', 'Review history', 'GitHub Issues API'],
    aiRole: 'Agents take on different roles. The thread records how their views change.',
  },
  biotools_agent: {
    title: 'Analyze bioinformatics repositories with the Claude Agent SDK',
    summary: 'A GitHub repository analyst that supports security checks, architecture reviews and reports in several formats.',
    problem: 'Assessing the quality, safety and reusability of many different tools by hand is expensive.',
    built: ['Claude Agent SDK', 'Repository analysis', 'Security checks', 'Structured reports'],
    aiRole: 'The agent plans the review, calls tools and records the evidence behind each finding.',
  },
  'article-mcp': {
    title: 'Let agents search the literature',
    summary: 'MCP tools give agents a consistent way to find papers, read abstracts and access full text.',
    problem: 'Agents need repeatable access to a research library across multiple searches.',
    built: ['MCP server', 'Literature search', 'Abstract retrieval', 'PyPI package'],
    aiRole: 'Agents retrieve relevant literature through tools and bring it back into the research workflow.',
  },
}
