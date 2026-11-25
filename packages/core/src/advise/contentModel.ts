/**
 * Content models (registry predicates.yaml#content_model): a small regular expression over role
 * slugs — `,` sequence, `&` interleave, `|` choice, `? * + {m,n}` cardinality. Matched against
 * the multiset of child roles; advisory only. A port of the parser in tools/validate.py.
 */

export type CM =
  | { t: 'role'; slug: string }
  | { t: 'rep'; of: CM; lo: number; hi: number | null }
  | { t: 'seq' | 'inter' | 'alt'; of: CM[] };

const TOKEN = /\s*(\{\s*\d+\s*(?:,\s*\d*\s*)?\}|[(),|&?*+]|[a-z_][a-z0-9_]*)/y;

function tokenize(s: string): string[] {
  const out: string[] = [];
  const src = s.trim();
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(src);
    if (!m) throw new Error(`bad token at ${at}: ${src.slice(at, at + 15)}`);
    out.push(m[1] as string);
  }
  return out;
}

export function parseContentModel(s: string): CM {
  const t = tokenize(s);
  let i = 0;
  const peek = () => t[i];
  const eat = (x?: string) => {
    const tok = t[i];
    if (x !== undefined && tok !== x) throw new Error(`expected ${x}, got ${tok}`);
    i++;
    return tok as string;
  };
  const alt = (): CM => {
    const of = [seq()];
    while (peek() === '|') {
      eat('|');
      of.push(seq());
    }
    return of.length === 1 ? (of[0] as CM) : { t: 'alt', of };
  };
  const seq = (): CM => {
    const of = [inter()];
    while (peek() === ',') {
      eat(',');
      of.push(inter());
    }
    return of.length === 1 ? (of[0] as CM) : { t: 'seq', of };
  };
  const inter = (): CM => {
    const of = [unary()];
    while (peek() === '&') {
      eat('&');
      of.push(unary());
    }
    return of.length === 1 ? (of[0] as CM) : { t: 'inter', of };
  };
  const unary = (): CM => {
    const a = atom();
    const tok = peek();
    if (tok === '?' || tok === '*' || tok === '+') {
      eat();
      const [lo, hi] = ({ '?': [0, 1], '*': [0, null], '+': [1, null] } as const)[tok];
      return { t: 'rep', of: a, lo, hi };
    }
    if (tok?.startsWith('{')) {
      eat();
      const nums = tok.replace(/[{}\s]/g, '').split(',');
      const lo = Number(nums[0]);
      const hi = nums.length > 1 ? (nums[1] ? Number(nums[1]) : null) : lo;
      return { t: 'rep', of: a, lo, hi };
    }
    return a;
  };
  const atom = (): CM => {
    const tok = peek();
    if (tok === '(') {
      eat('(');
      const n = alt();
      eat(')');
      return n;
    }
    if (tok && /^[a-z_]/.test(tok)) {
      eat();
      return { t: 'role', slug: tok };
    }
    throw new Error(`unexpected ${tok}`);
  };
  const n = alt();
  if (peek() !== undefined) throw new Error(`trailing tokens from ${peek()}`);
  return n;
}

/** Every role slug the model mentions. */
export function cmRoles(n: CM, acc = new Set<string>()): Set<string> {
  if (n.t === 'role') acc.add(n.slug);
  else if (n.t === 'rep') cmRoles(n.of, acc);
  else for (const c of n.of) cmRoles(c, acc);
  return acc;
}

/** Slugs that must appear at least once. */
export function cmRequired(n: CM): Set<string> {
  if (n.t === 'role') return new Set([n.slug]);
  if (n.t === 'rep') return n.lo >= 1 ? cmRequired(n.of) : new Set();
  if (n.t === 'alt') {
    const sets = n.of.map(cmRequired);
    return new Set([...(sets[0] ?? [])].filter((x) => sets.every((s) => s.has(x))));
  }
  const out = new Set<string>();
  for (const c of n.of) for (const x of cmRequired(c)) out.add(x);
  return out;
}

/** Maximum count per slug (Infinity when unbounded). */
export function cmMax(n: CM): Map<string, number> {
  if (n.t === 'role') return new Map([[n.slug, 1]]);
  if (n.t === 'rep') {
    const mult = n.hi === null ? Number.POSITIVE_INFINITY : n.hi;
    return new Map([...cmMax(n.of)].map(([k, v]) => [k, v * mult]));
  }
  const out = new Map<string, number>();
  for (const c of n.of) {
    for (const [k, v] of cmMax(c)) {
      out.set(k, n.t === 'alt' ? Math.max(out.get(k) ?? 0, v) : (out.get(k) ?? 0) + v);
    }
  }
  return out;
}

/** Slugs in canonical order (first mention), for ordering menus and suggesting مقدم/مؤخر. */
export function cmOrder(n: CM, acc: string[] = []): string[] {
  if (n.t === 'role') {
    if (!acc.includes(n.slug)) acc.push(n.slug);
  } else if (n.t === 'rep') cmOrder(n.of, acc);
  else for (const c of n.of) cmOrder(c, acc);
  return acc;
}

const cache = new Map<string, CM | null>();
/** Parsed content model, memoised; null when it does not parse. */
export function contentModel(s: string | undefined): CM | null {
  if (!s) return null;
  if (!cache.has(s)) {
    try {
      cache.set(s, parseContentModel(s));
    } catch {
      cache.set(s, null);
    }
  }
  return cache.get(s) ?? null;
}
