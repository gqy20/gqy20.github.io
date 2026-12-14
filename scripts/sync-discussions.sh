#!/usr/bin/env bash
# Refresh public metadata only. Comment bodies stay in the temporary directory.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for number in 61 188; do
  gh api --paginate --slurp "repos/gqy20/IssueLab/issues/$number/comments?per_page=100" > "$tmp/$number.json"
  jq -e --arg issue "$number" '
    add | unique_by(.id) | sort_by(.created_at,.id)
    | if length==0 then error("empty thread") else . end
    | {($issue): {
      count:length,
      last:.[-1].created_at,
      days:(group_by(.created_at[0:10])|map({day:.[0].created_at[0:10],count:length})),
      comments: (map(select(.id as $id | [3863729111,3863731335,3863855231,3863995225,4642240772,4701168292,4701174382,4701177834]|index($id)) |
        {key:(.id|tostring),value:{date:.created_at,mentions:([.body|scan("@[A-Za-z0-9_-]+")]|unique)}})|from_entries)
    }} | if (.[$issue].comments|length)!=4 then error("missing source comments") else . end
  ' "$tmp/$number.json" > "$tmp/stats-$number.json"
done
jq -s 'add' "$tmp"/stats-*.json > "$tmp/threads.json"
mv "$tmp/threads.json" src/components/lab/threads.json
