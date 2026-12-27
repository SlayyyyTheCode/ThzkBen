/*
 * Curated playlists — hand-picked question sets surfaced as a "playlist" in the app.
 * Shape: PLAYLISTS[key] = { title, blurb, track, ids: [questionId, …] }
 * The order is a suggested progression; the UI groups by the live difficulty of each question.
 */
(function (root) {
  const P = {
    faangSql: {
      title: 'FAANG SQL Interview Pack',
      blurb: 'Hand-picked analytics questions pitched at Meta / Netflix / MongoDB interview level — window functions, ranking, cohorts, funnels, retention, churn, market-basket, sessionization and graph queries. Work top-to-bottom or cherry-pick a topic.',
      track: 'sql',
      ids: [
        // warm-ups — classic interview staples
        46, 47, 67, 57, 65,
        // core analytics (Hard)
        72, 73, 74, 75, 76, 82, 84, 85, 121, 123, 124, 125,
        // advanced (Extreme)
        91, 93, 94, 95, 97, 100, 122, 126, 98, 99,
      ],
    },
    faangPython: {
      title: 'FAANG Coding Pack (Python)',
      blurb: 'The canonical algorithm questions a Meta / Amazon / Google coding round draws from — arrays & hashing, two pointers, sliding window, stacks, intervals, trees/tries, graphs (BFS/DFS, topo sort, Dijkstra), heaps, backtracking and dynamic programming. Drill them top-to-bottom; then push to full volume on LeetCode (Blind 75 / NeetCode 150).',
      track: 'python',
      ids: [
        // warm-ups — classic mediums
        36, 37, 38, 44, 60, 68,
        // core patterns (Hard)
        71, 72, 73, 74, 75, 76, 77, 78, 81, 82, 83, 84, 85, 87, 88, 89,
        // advanced (Extreme)
        91, 92, 93, 94, 95, 96, 98, 99, 100,
      ],
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PLAYLISTS = P;
})(this);
