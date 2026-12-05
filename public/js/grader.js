/* Result comparison. Column names are not graded; values and (optionally) row order are. */
(function (root) {
  function norm(v) {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number') {
      const r = Math.round(v * 100) / 100; // tolerate unrounded floats vs 2dp answers
      return 'N:' + (Object.is(r, -0) ? 0 : r).toFixed(2);
    }
    if (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)) && /^-?\d+(\.\d+)?$/.test(v.trim())) {
      // numeric text (e.g. strftime('%Y')) compares equal to the number
      return norm(Number(v));
    }
    if (v instanceof Uint8Array) return 'B:' + Array.from(v).join(',');
    return 'S:' + String(v);
  }

  function rowKey(row) { return row.map(norm).join('␟'); }

  /** Returns { pass, reason } */
  function compare(expected, actual, ordered) {
    const exp = expected || { columns: [], values: [] };
    const act = actual || { columns: [], values: [] };
    if (exp.columns.length !== act.columns.length) {
      return { pass: false, reason: `Expected ${exp.columns.length} column(s) but your query returned ${act.columns.length}.` };
    }
    if (exp.values.length !== act.values.length) {
      return { pass: false, reason: `Expected ${exp.values.length} row(s) but your query returned ${act.values.length}.` };
    }
    const e = exp.values.map(rowKey);
    const a = act.values.map(rowKey);
    if (ordered) {
      for (let i = 0; i < e.length; i++) {
        if (e[i] !== a[i]) {
          const sortedE = [...e].sort(), sortedA = [...a].sort();
          const sameSet = sortedE.every((x, j) => x === sortedA[j]);
          return { pass: false, reason: sameSet
            ? 'Right rows, wrong order. Check your ORDER BY.'
            : `Row ${i + 1} differs from the expected output.` };
        }
      }
      return { pass: true };
    }
    const se = [...e].sort(), sa = [...a].sort();
    for (let i = 0; i < se.length; i++) {
      if (se[i] !== sa[i]) return { pass: false, reason: 'Same number of rows, but some values differ from the expected output.' };
    }
    return { pass: true };
  }

  const api = { compare, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grader = api;
})(this);
