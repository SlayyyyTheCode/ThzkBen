/* Module worker: runs learner Python in Pyodide so infinite loops can be killed with a timeout. */
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';
import './py-harness.js';

const ready = (async () => {
  const py = await loadPyodide({ indexURL: new URL('../vendor/pyodide/', import.meta.url).href });
  py.runPython(globalThis.PY_HARNESS);
  self.postMessage({ type: 'ready' });
  return py;
})();
ready.catch((e) => self.postMessage({ type: 'fatal', error: String(e) }));

self.onmessage = async (ev) => {
  const { id, code, tests, unordered, limit, lab } = ev.data;
  try {
    const py = await ready;
    if (lab != null) {
      const fn = py.globals.get('_dojo_lab_json');
      const out = fn(code, lab);
      fn.destroy();
      self.postMessage({ id, result: JSON.parse(out) });
      return;
    }
    const fn = py.globals.get('_dojo_run_json');
    const pyTests = py.toPy(tests);
    const out = fn(code, pyTests, !!unordered, limit == null ? 1e6 : limit);
    pyTests.destroy(); fn.destroy();
    self.postMessage({ id, result: JSON.parse(out) });
  } catch (e) {
    self.postMessage({ id, error: String(e && e.message || e) });
  }
};
