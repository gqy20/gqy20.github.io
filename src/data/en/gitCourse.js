export const title = 'Git, Visualized'
export const description = 'See how Git works by watching what changes. Videos are in Mandarin.'

// The episode number is stable across imports from the video project.
export const lessons = {
  '01': ['What does Git actually store?', 'Git objects', 'Open a commit, follow the directory tree and find the blob that holds the file contents.'],
  '02': ['What does git add do? Three layers of Git', 'Staging changes', 'One file can have two sets of changes. Which one goes into the next commit?'],
  '03': ['What’s inside a commit?', 'Commit snapshots', 'Open a commit object and follow its root tree, parent and message to see a snapshot.'],
  '04': ['Why is creating a Git branch so fast?', 'Branch pointers', 'Creating a branch adds a reference. Switch branches and see what moves with your next commit.'],
  '05': ['Where does HEAD point?', 'HEAD', 'Follow HEAD through a branch to a commit, then see what happens when HEAD detaches.'],
  '06': ['Merging in Git: fast-forwards, three-way merges and conflicts', 'Merging', 'Start with a common ancestor and compare three possible outcomes.'],
  '07': ['How rebasing changes commit IDs', 'Rebase', 'Replay changes one at a time on a new base and see why commit IDs change.'],
  '08': ['Undoing changes with reset, revert and restore', 'Undo changes', 'Start from the same repository state and watch the branch, index and working tree.'],
  '09': ['What does git diff compare?', 'Diffs', 'Compare the working tree, index and HEAD with git diff and git diff --staged.'],
  '10': ['Selecting commits with HEAD~2, short hashes and ranges', 'Select commits', 'Find a point in history by following ancestry or specifying a range of commits.'],
  '11': ['Tags and branches: which one moves?', 'Tags vs. branches', 'Create a tag and a branch at the same commit. Which name moves when you commit again?'],
  '12': ['Where is origin/main?', 'Remote tracking', 'Tell the server branch, the remote-tracking branch and your local branch apart.'],
  '13': ['What do fetch, pull and push change?', 'Sync with remotes', 'Trace the objects and references that change during fetch, pull and push.'],
  '14': ['How does Git count ahead and behind?', 'Ahead and behind', 'Trace the shared history of two branches and count the commits unique to each.'],
  '15': ['Where does Git keep a merge conflict?', 'Conflict stages', 'Check the common ancestor, our version and their version in stages 1, 2 and 3 of the index.'],
  '16': ['Find a lost commit after a reset with reflog', 'Reflog recovery', 'Find an earlier position in the local reference log and create a rescue branch there.'],
  '17': ['Split one file into two commits with git add -p', 'Stage hunks', 'Use interactive staging to separate two independent changes in the same file.'],
}
