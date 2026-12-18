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
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.PLAYLISTS = P;
})(this);
