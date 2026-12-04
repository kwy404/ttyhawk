// A deliberately small minifier for this package's own source: it strips
// comments and collapses whitespace outside strings, regex literals and
// template literals. It is used for the size report and for inlining the
// library into the website. It is not a general purpose minifier.
export function minify(code) {
  let out = '';
  let i = 0;
  const n = code.length;
  const prevSignificant = () => {
    for (let j = out.length - 1; j >= 0; j--) if (out[j] !== ' ' && out[j] !== '\n') return out[j];
    return '';
  };
  const lastWord = () => /([A-Za-z_$][\w$]*)\s*$/.exec(out)?.[1] || '';
  while (i < n) {
    const c = code[i];
    const d = code[i + 1];
    if (c === '/' && d === '/') {
      while (i < n && code[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && d === '*') {
      i = code.indexOf('*/', i + 2) + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && code[j] !== c) j += code[j] === '\\' ? 2 : 1;
      out += code.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === '/') {
      const p = prevSignificant();
      const word = lastWord();
      const regexStart = p === '' || '(,=:[!&|?{};+-*%<>~^'.includes(p) || ['return', 'typeof', 'case', 'in', 'of'].includes(word);
      if (regexStart) {
        let j = i + 1;
        let inClass = false;
        while (j < n) {
          const ch = code[j];
          if (ch === '\\') { j += 2; continue; }
          if (ch === '[') inClass = true;
          else if (ch === ']') inClass = false;
          else if (ch === '/' && !inClass) break;
          j++;
        }
        j++;
        while (/[a-z]/.test(code[j])) j++;
        out += code.slice(i, j);
        i = j;
        continue;
      }
    }
    if (/\s/.test(c)) {
      let j = i;
      let newline = false;
      while (j < n && /\s/.test(code[j])) { if (code[j] === '\n') newline = true; j++; }
      const a = out[out.length - 1] || '';
      const b = code[j] || '';
      const word = /[\w$]/;
      if (word.test(a) && word.test(b)) out += ' ';
      else if (newline && (a === ')' || a === ']' || a === '}' || word.test(a)) && /[\w$([`'"+-]/.test(b) && !/[.,;:)\]}?=&|]/.test(b)) out += '\n';
      else if ((a === '+' && b === '+') || (a === '-' && b === '-')) out += ' ';
      i = j;
      continue;
    }
    out += c;
    i++;
  }
  return out.trim();
}
