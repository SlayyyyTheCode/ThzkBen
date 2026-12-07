/* Runs SQL off the main thread so runaway queries can be killed with a timeout. */
importScripts('../vendor/sqljs/sql-wasm.js');

const ready = initSqlJs({ locateFile: (f) => '../vendor/sqljs/' + f });
const MAX_ROWS = 5000;

function lastResultSet(res) {
  for (let i = res.length - 1; i >= 0; i--) if (res[i].columns && res[i].columns.length) return res[i];
  return null;
}

function runOne(SQL, schemaSql, query) {
  const db = new SQL.Database();
  try {
    db.exec(schemaSql);
    const t0 = performance.now();
    const res = db.exec(query);
    const ms = performance.now() - t0;
    const rs = lastResultSet(res);
    if (!rs) return { ok: true, columns: [], values: [], ms, empty: true, changes: db.getRowsModified() };
    const truncated = rs.values.length > MAX_ROWS;
    return { ok: true, columns: rs.columns, values: truncated ? rs.values.slice(0, MAX_ROWS) : rs.values, truncated, ms };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    db.close();
  }
}

function describe(SQL, schemaSql) {
  const db = new SQL.Database();
  try {
    db.exec(schemaSql);
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid")[0].values.map((r) => r[0]);
    return tables.map((t) => {
      const cols = db.exec(`PRAGMA table_info("${t}")`)[0].values.map((r) => ({ name: r[1], type: r[2], pk: !!r[5] }));
      const count = db.exec(`SELECT COUNT(*) FROM "${t}"`)[0].values[0][0];
      const sample = db.exec(`SELECT * FROM "${t}" LIMIT 8`)[0] || { columns: cols.map((c) => c.name), values: [] };
      return { name: t, cols, count, sample };
    });
  } finally {
    db.close();
  }
}

/* Test Lab: one persistent database per session, so INSERT/UPDATE/DELETE effects stay visible until reset. */
let lab = null;
function labExec(SQL, schemaSql, sql, reset) {
  if (reset || !lab || lab.schemaSql !== schemaSql) {
    if (lab) lab.db.close();
    lab = { db: new SQL.Database(), schemaSql };
    lab.db.exec(schemaSql);
  }
  if (!sql || !sql.trim()) return { ok: true, sets: [], changes: 0, fresh: true };
  try {
    const before = lab.db.exec('SELECT total_changes()')[0].values[0][0];
    const t0 = performance.now();
    const res = lab.db.exec(sql);
    const ms = performance.now() - t0;
    const after = lab.db.exec('SELECT total_changes()')[0].values[0][0];
    const sets = res.filter((r) => r.columns.length).slice(-5).map((r) => ({ columns: r.columns, values: r.values.slice(0, 500), total: r.values.length }));
    const tables = lab.db.exec("SELECT name, type FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name")[0];
    return { ok: true, sets, changes: after - before, ms, objects: tables ? tables.values : [] };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

self.onmessage = async (ev) => {
  const SQL = await ready;
  const { id, type, schemaSql, queries } = ev.data;
  try {
    if (type === 'lab') { self.postMessage({ id, lab: labExec(SQL, schemaSql, ev.data.sql, ev.data.reset) }); return; }
    if (type === 'describe') self.postMessage({ id, tables: describe(SQL, schemaSql) });
    else self.postMessage({ id, results: queries.map((q) => runOne(SQL, schemaSql, q)) });
  } catch (e) {
    self.postMessage({ id, error: e.message });
  }
};
