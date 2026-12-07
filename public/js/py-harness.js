/* Python-side test harness, shared by the browser worker and scripts/validate.js. */
(function () {
  const PY_HARNESS = String.raw`
import sys, io, json, math, traceback, linecache

def _dojo_norm(x, unordered=False):
    if isinstance(x, tuple):
        x = list(x)
    if isinstance(x, list):
        x = [_dojo_norm(i) for i in x]
        if unordered:
            try:
                x = sorted(x)
            except TypeError:
                x = sorted(x, key=repr)
        return x
    if isinstance(x, dict):
        return {k: _dojo_norm(v) for k, v in x.items()}
    if isinstance(x, float):
        if math.isnan(x):
            return 'nan'
        return round(x, 6)
    return x

def _dojo_raises(fn, exc=Exception):
    """Test helper: True if calling fn() raises exc."""
    try:
        fn()
    except exc:
        return True
    except BaseException:
        return False
    return False

def _dojo_tb(e):
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename in ('<your code>', '<test>')]
    out = ''
    if frames:
        out = 'Traceback (most recent call last):\n' + ''.join(traceback.format_list(frames))
    return (out + ''.join(traceback.format_exception_only(type(e), e)))[-4000:]

def _dojo_run(user_code, tests, unordered=False, limit=10**6):
    buf = io.StringIO()
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = buf
    res = {'ok': True, 'error': None, 'tests': []}
    ns = {'__name__': '__main__', '_raises': _dojo_raises}
    linecache.cache['<your code>'] = (len(user_code), None, user_code.splitlines(True), '<your code>')
    try:
        try:
            exec(compile(user_code, '<your code>', 'exec'), ns)
        except BaseException as e:
            res['ok'] = False
            res['error'] = _dojo_tb(e)
            return res
        for expr, exp_src in list(tests)[:limit]:
            t = {'expr': expr, 'expected': None, 'got': None, 'passed': False, 'error': None}
            try:
                expected = eval(exp_src, {})
                t['expected'] = repr(expected)[:500]
                linecache.cache['<test>'] = (len(expr), None, [expr + '\n'], '<test>')
                got = eval(compile(expr, '<test>', 'eval'), ns)
                t['got'] = repr(got)[:500]
                t['passed'] = _dojo_norm(got, unordered) == _dojo_norm(expected, unordered)
            except BaseException as e:
                t['error'] = _dojo_tb(e)
            res['tests'].append(t)
    finally:
        sys.stdout, sys.stderr = old
        res['stdout'] = buf.getvalue()[-20000:]
    return res

def _dojo_run_json(user_code, tests, unordered=False, limit=10**6):
    return json.dumps(_dojo_run(user_code, tests, unordered, limit))
def _dojo_lab(user_code, snippet):
    """Test Lab: load the learner's code, run a scratch snippet, show printed output and the last expression's value."""
    import ast
    buf = io.StringIO()
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = buf
    res = {'ok': True, 'error': None, 'value': None, 'stage': 'code'}
    ns = {'__name__': '__main__', '_raises': _dojo_raises}
    linecache.cache['<your code>'] = (len(user_code), None, user_code.splitlines(True), '<your code>')
    linecache.cache['<test>'] = (len(snippet), None, snippet.splitlines(True), '<test>')
    try:
        exec(compile(user_code, '<your code>', 'exec'), ns)
        res['stage'] = 'lab'
        tree = ast.parse(snippet, '<test>', 'exec')
        last = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            last = ast.Expression(tree.body.pop().value)
        exec(compile(tree, '<test>', 'exec'), ns)
        if last is not None:
            val = eval(compile(last, '<test>', 'eval'), ns)
            res['value'] = repr(val)[:4000]
    except BaseException as e:
        res['ok'] = False
        res['error'] = _dojo_tb(e)
    finally:
        sys.stdout, sys.stderr = old
        res['stdout'] = buf.getvalue()[-20000:]
    return res

def _dojo_lab_json(user_code, snippet):
    return json.dumps(_dojo_lab(user_code, snippet))
`;
  if (typeof module !== 'undefined' && module.exports) module.exports = PY_HARNESS;
  else globalThis.PY_HARNESS = PY_HARNESS;
})();
