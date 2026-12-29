export const pages = {
  index: {
    title: 'Game AI Portfolio',
    description: 'In Truman World, NPCs change their plans based on what they see and hear. In fakeOS, agents read the screen, follow clues and solve puzzles as a player would.',
    tags: 'Game AI development engineering portfolio',
  },
  town: {
    role: 'Multi-agent social simulation',
    description: 'I built the simulation backend and the UE5 client. Residents change their plans based on their observations, memories and relationships.',
    action: 'Compare three meetings',
    tags: 'game AI NPC UE5 decisions blackout',
  },
  playtest: {
    role: 'Desktop mystery game framework',
    description: 'I built the framework and automated playtesting tools. Two agents used Playwright and only what they could see on screen. They each completed all seven chapters, in about 17 and 20 minutes respectively.',
    action: 'Review the blind playtests',
    tags: 'Playwright blind playtest puzzles replay game development automation',
  },
}

export const recordings = {
  town: {
    title: 'The apartment blackout',
    intro: 'Compare three perspectives. Can you still see Truman’s investigation notes after switching roles?',
    label: 'UE5 gameplay · Offline rules',
    chapters: [
      ['Enter town', 'Create a world and choose the director role.'],
      ['Intervene', 'The director selects the apartment on the map and triggers a blackout.'],
      ['Investigate', 'Switch to Truman. Investigating the scene adds an observation to his notes.'],
      ['Ask a neighbor', 'The second entry is secondhand. Both clues point to the same blackout.'],
      ['Switch roles', 'The observer can see more residents. Private notes stay with their owner.'],
    ],
  },
  fakeos: {
    title: 'An agent plays on its own',
    intro: 'The agent controls windows with Playwright, without reading answers or saves. Pick a moment to compare its reasoning with the screen.',
    label: 'Excerpt · 2× speed · Original Chinese captions',
    chapters: [
      ['Take the job', 'The agent starts with a fresh save and reads the opening assignment.'],
      ['Look around', 'It scans the desktop for files and tools it can open.'],
      ['Read the memo', 'It opens the handover memo and checks the rules for retaining receipts.'],
      ['Find clues', 'It changes its search terms to look for records of the ferry seal.'],
      ['Accept the seal', 'It picks the receipt to keep, confirms the handover and moves to the next chapter.'],
    ],
  },
}

export const venues = { square: 'Town square', cafe: 'Café' }
export const runs = {
  normal: {
    name: 'Available',
    result: 'Both residents follow yesterday’s plan. Neither asks to move the meeting',
    events: ['Both set off as planned', 'They reach the square', 'They meet in the square'],
  },
  brief: {
    name: 'Brief outage',
    result: 'The square reopens before either confirms a change. They meet there as planned',
    events: ['One suggests a change during the blackout', 'The change goes unconfirmed. They meet in the square when power returns'],
  },
  long: {
    name: 'Long outage',
    result: 'Both agree to meet at the café. They meet ten minutes later than in the first run',
    events: ['One suggests a new venue', 'The other agrees', 'Both head for the café', 'They arrive at the café', 'They meet at the café'],
  },
}
