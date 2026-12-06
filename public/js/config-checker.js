/* Acceptance-criteria checker for config files (Dockerfile, compose, HCL, nginx...). Shared by browser + validator. */
(function (root) {
  // Remove full-line comments (# or //) so criteria can't be met by commenting.
  function strip(text) {
    return String(text).replace(/\r\n/g, '\n').split('\n').filter((l) => !/^\s*(#|\/\/)/.test(l)).join('\n');
  }
  function runChecks(text, checks) {
    const src = strip(text);
    return checks.map((ch) => {
      const hit = ch.re.test(src);
      return { d: ch.d, not: !!ch.not, passed: ch.not ? !hit : hit };
    });
  }
  const api = { strip, runChecks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ConfigChecker = api;
})(this);
