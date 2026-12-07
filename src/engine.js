// English → katakana engine.
// Words are looked up in the CMU Pronouncing Dictionary (ARPAbet phonemes),
// then the phonemes are turned into katakana using loanword conventions.
// Unknown words go through a rough spelling→phoneme guesser first.
(function (root) {
  'use strict';

  const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);

  // Must match scripts/build_dict.py
  const CODE = {
    B: 'b', CH: 'c', D: 'd', DH: 'D', F: 'f', G: 'g', HH: 'h', JH: 'j', K: 'k', L: 'l', M: 'm', N: 'n',
    NG: 'N', P: 'p', R: 'r', S: 's', SH: 'S', T: 't', TH: 'T', V: 'v', W: 'w', Y: 'y', Z: 'z', ZH: 'Z',
    AA: 'A', AE: '@', AH: '^', AO: 'O', AW: 'W', AY: 'Y', EH: 'E', ER: 'R', EY: 'e', IH: 'I', IY: 'i',
    OW: 'o', OY: 'Q', UH: 'U', UW: 'u',
  };
  const DECODE = {};
  for (const k in CODE) DECODE[CODE[k]] = k;

  function decodePhones(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const p = DECODE[str[i]];
      if (VOWELS.has(p)) out.push({ p, s: +str[++i] });
      else out.push({ p, s: -1 });
    }
    return out;
  }

  // ---------------------------------------------------------------- kana tables
  // Vowel columns: 0=a 1=i 2=u 3=e 4=o
  const ROWS = {
    '': ['ア', 'イ', 'ウ', 'エ', 'オ'],
    K: ['カ', 'キ', 'ク', 'ケ', 'コ'],
    G: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'],
    S: ['サ', 'シ', 'ス', 'セ', 'ソ'],
    Z: ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ'],
    SH: ['シャ', 'シ', 'シュ', 'シェ', 'ショ'],
    ZH: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'],
    JH: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'],
    CH: ['チャ', 'チ', 'チュ', 'チェ', 'チョ'],
    T: ['タ', 'ティ', 'トゥ', 'テ', 'ト'],
    D: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'],
    TH: ['サ', 'シ', 'ス', 'セ', 'ソ'],
    DH: ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ'],
    N: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'],
    HH: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'],
    F: ['ファ', 'フィ', 'フ', 'フェ', 'フォ'],
    B: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'],
    V: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'],
    VU: ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'],
    P: ['パ', 'ピ', 'プ', 'ペ', 'ポ'],
    M: ['マ', 'ミ', 'ム', 'メ', 'モ'],
    Y: ['ヤ', 'イ', 'ユ', 'イェ', 'ヨ'],
    R: ['ラ', 'リ', 'ル', 'レ', 'ロ'],
    L: ['ラ', 'リ', 'ル', 'レ', 'ロ'],
    W: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ'],
  };
  // Consonant with no vowel after it
  const LONE = {
    B: 'ブ', CH: 'チ', D: 'ド', DH: 'ズ', F: 'フ', G: 'グ', HH: 'フ', JH: 'ジ', K: 'ク', L: 'ル', M: 'ム',
    N: 'ン', NG: 'ング', P: 'プ', R: 'ル', S: 'ス', SH: 'シュ', T: 'ト', TH: 'ス', V: 'ブ', W: 'ウ', Y: 'イ',
    Z: 'ズ', ZH: 'ジュ',
  };
  // Consonant + Y glide (キャ, ミュ, ...)
  const PAL_I = {
    K: 'キ', G: 'ギ', S: 'シ', Z: 'ジ', TH: 'シ', DH: 'ジ', T: 'チ', D: 'デ', N: 'ニ', HH: 'ヒ', F: 'フ',
    B: 'ビ', V: 'ビ', P: 'ピ', M: 'ミ', R: 'リ', L: 'リ',
  };
  const SMALL = ['ャ', '', 'ュ', 'ェ', 'ョ'];

  // [column, suffix]
  const VINFO = {
    AA: [0, ''], AE: [0, ''], AH: [0, ''], AO: [4, 'ー'], AW: [0, 'ウ'], AY: [0, 'イ'], EH: [3, ''],
    EY: [3, 'イ'], IH: [1, ''], IY: [1, 'ー'], OW: [4, 'ー'], OY: [4, 'イ'], UH: [2, ''], UW: [2, 'ー'],
  };
  const SHORT = new Set(['AA', 'AE', 'AH', 'EH', 'IH', 'UH']);
  const SOKUON_FINAL = new Set(['P', 'T', 'K', 'D', 'G', 'CH', 'JH', 'SH']);

  // --------------------------------------------------------- spelling hints
  // Vowel letter groups in the spelling, used to colour unstressed vowels
  // (problem → プロブレム rather than プロブラム, nation → ネイション).
  function vowelGroups(word) {
    let w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length > 3 && /[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w)) w = w.slice(0, -1);
    const groups = [];
    let cur = '';
    for (let i = 0; i < w.length; i++) {
      const ch = w[i];
      const glide = (ch === 'y' && i > 0) || (ch === 'w' && 'aeiou'.includes(w[i - 1] || '#'));
      const isV = 'aeiou'.includes(ch) || (glide && !'aeiou'.includes(w[i + 1] || '#'));
      if (isV) cur += ch;
      else if (cur) { groups.push(cur); cur = ''; }
    }
    if (cur) groups.push(cur);
    return groups;
  }

  function hintColumn(group) {
    if (group === 'io') return 4;
    if (group === 'ou' || group === 'ea' || group === 'ia') return 0;
    const ch = group[group.length - 1];
    return { a: 0, e: 3, i: 1, o: 4, u: 0, y: 1 }[ch];
  }

  function preprocess(word, phonesIn) {
    let ph = phonesIn.map((x) => ({ p: x.p, s: x.s, hint: null }));
    const lw = word.toLowerCase();

    const groups = vowelGroups(lw);
    const vIdx = [];
    ph.forEach((x, i) => { if (VOWELS.has(x.p)) vIdx.push(i); });
    if (groups.length === vIdx.length) vIdx.forEach((pi, gi) => { ph[pi].hint = groups[gi]; });

    // table → テイブル, people → ピープル (drop the schwa in final "-le")
    const n = ph.length;
    if (n >= 3 && /[^aeiouy]le$/.test(lw) && ph[n - 1].p === 'L' && ph[n - 2].p === 'AH' && ph[n - 2].s === 0) {
      ph.splice(n - 2, 1);
    }

    // ER → AH + R, so that R logic handles length (teacher → ティーチャー, every → エバリー)
    const out = [];
    for (const x of ph) {
      if (x.p === 'ER') {
        out.push({ p: 'AH', s: x.s, hint: null, er: true });
        out.push({ p: 'R', s: -1, hint: null, er: true });
      } else out.push(x);
    }
    return out;
  }

  // ------------------------------------------------------------ main rules
  function phonesToKana(word, phonesIn, opts) {
    const ph = preprocess(word, phonesIn);
    const lw = word.toLowerCase();
    const n = ph.length;
    const isV = (i) => i >= 0 && i < n && VOWELS.has(ph[i].p);
    const P = (i) => (i >= 0 && i < n ? ph[i].p : null);
    const out = [];
    const last = () => (out.length ? out[out.length - 1] : '');
    const lastChar = () => { const l = last(); return l ? l[l.length - 1] : ''; };

    function vowelSpec(i) {
      const v = ph[i];
      let [col, suf] = VINFO[v.p];
      if (v.p === 'AA' && v.hint && v.hint.includes('o')) col = 4; // hot → ホット
      // Spelling hints for unstressed vowels; an unstressed first "e" is usually イ/ア
      // in loanwords (because → ビコーズ, hello → ハロー), and so is "-en" after チ/ジ/シ.
      const first = !ph.slice(0, i).some((x) => VOWELS.has(x.p));
      // ...except "de-" (design → デザイン, develop → デベロップ)
      const eHintOk = (!first || P(i - 1) === 'D') && !['CH', 'JH', 'SH'].includes(P(i - 1));
      if (v.p === 'AH' && v.s === 0 && v.hint) {
        const hc = hintColumn(v.hint);
        if (hc !== 3 || eHintOk) col = hc;
        else if (hc === 3 && !first) col = 1; // kitchen → キッチン
        if (v.hint === 'u' && P(i + 1) === 'L') col = 2; // beautiful → ビューティフル
      }
      if (v.p === 'IH' && v.s === 0 && v.hint && v.hint.endsWith('e') && eHintOk) col = 3;
      // message → メッセージ, village → ビレージ
      if ((v.p === 'AH' || v.p === 'IH') && v.s === 0 && P(i + 1) === 'JH' && i + 2 === n && lw.endsWith('age')) {
        col = 3; suf = 'ー';
      }
      if (v.p === 'OW' && v.s !== 1 && i === n - 1) suf = ''; // video → ビディオ, photo → フォート
      if (v.p === 'AO' && ['G', 'NG', 'S', 'F', 'TH', 'SH'].includes(P(i + 1))) suf = ''; // dog, song, boss, off
      if (v.p === 'OW' && (P(i + 1) === 'N' || P(i + 1) === 'M') && i + 2 < n && !isV(i + 2)) suf = ''; // don't, only
      if (v.p === 'IY' && isV(i + 1)) suf = ''; // area, video
      return [col, suf];
    }

    function isShortVowel(i) {
      if (!isV(i) || ph[i].er) return false;
      if (vowelSpec(i)[1] !== '') return false;
      return SHORT.has(ph[i].p) || ph[i].p === 'AO';
    }

    function needsSokuon(i) {
      const c = ph[i].p;
      if (!isShortVowel(i - 1)) return false;
      const lc = lastChar();
      if (!lc || lc === 'ッ' || lc === 'ン' || lc === 'ー') return false;
      // Word-final stop: cat → キャット, cats → キャッツ, big → ビッグ
      if (SOKUON_FINAL.has(c)) {
        const rest = ph.slice(i + 1);
        if (rest.length === 0 || (rest.length === 1 && (rest[0].p === 'S' || rest[0].p === 'Z'))) return true;
      }
      // Mid-word, when the spelling doubles the consonant: happy, lesson, kitchen, bigger
      if (ph[i - 1].s >= 1 && (isV(i + 1) || P(i + 1) === 'L' || P(i + 1) === 'R')) {
        if (c === 'P' && lw.includes('pp')) return true;
        if ((c === 'S' || c === 'SH') && lw.includes('ss')) return true;
        if (c === 'CH' && lw.includes('tch')) return true;
        if (c === 'G' && lw.includes('gg')) return true;
      }
      // network → ネットワーク
      if (ph[i - 1].s >= 1 && ['P', 'T', 'K'].includes(c) && P(i + 1) === 'W' && isV(i + 2)) return true;
      return false;
    }

    function cv(c, vi) {
      const [col, suf] = vowelSpec(vi);
      const v = ph[vi];
      if (c === 'K' && v.p === 'AE') return 'キャ' + suf; // cat, camp
      // new → ニュー, due → デュー, tune → チューン
      if (v.p === 'UW' && (c === 'N' || c === 'D' || c === 'T') && ['u', 'ew', 'ue'].includes(v.hint)) {
        return { N: 'ニュ', D: 'デュ', T: 'チュ' }[c] + suf;
      }
      const row = c === 'V' && opts.vStyle === 'v' ? ROWS.VU : ROWS[c];
      return row[col] + suf;
    }

    function pal(c, vi) {
      const [col, suf] = vowelSpec(vi);
      if (c === 'SH' || c === 'ZH' || c === 'JH' || c === 'CH') return ROWS[c][col] + suf;
      if (c === 'V' && opts.vStyle === 'v') return (col === 1 ? 'ヴィ' : 'ヴ' + SMALL[col]) + suf;
      const base = PAL_I[c];
      if (!base) return LONE[c] + ROWS.Y[col] + suf;
      return (col === 1 ? base : base + SMALL[col]) + suf;
    }

    let i = 0;
    while (i < n) {
      if (isV(i)) {
        const [col, suf] = vowelSpec(i);
        out.push(ROWS[''][col] + suf);
        i++;
        continue;
      }
      const c = ph[i].p;
      if (needsSokuon(i)) out.push('ッ');

      if (c === 'NG') {
        if (isV(i + 1)) { out.push('ン' + cv('G', i + 1)); i += 2; continue; } // singer
        if (P(i + 1) === 'K' || P(i + 1) === 'G') { out.push('ン'); i++; continue; } // think, English
        out.push('ング'); i++; continue;
      }
      // cute → キュート, music → ミュージック
      if (c !== 'Y' && c !== 'W' && P(i + 1) === 'Y' && isV(i + 2)) {
        out.push(pal(c, i + 2)); i += 3; continue;
      }
      // Word-initial clusters: quick → クイック, sweet → スイート, twenty → トゥエンティー.
      // Mid-word the consonant closes the previous syllable instead and W keeps
      // its own row: hardware → ハードウェア, network → ネットワーク.
      const initialCluster = !ph.slice(0, i).some((x) => VOWELS.has(x.p));
      if (initialCluster && c !== 'W' && c !== 'Y' && P(i + 1) === 'W' && isV(i + 2)) {
        out.push(c === 'T' ? 'トゥ' : c === 'D' ? 'ドゥ' : LONE[c]);
        i += 2; // skip the W; the vowel is emitted on its own next round
        continue;
      }
      if (isV(i + 1)) { out.push(cv(c, i + 1)); i += 2; continue; }

      // ---- consonant with no vowel after it
      if (c === 'T' && P(i + 1) === 'S' && !isV(i + 2)) { out.push('ツ'); i += 2; continue; } // cats
      if (c === 'D' && P(i + 1) === 'Z' && !isV(i + 2)) { out.push('ズ'); i += 2; continue; } // kids
      if (c === 'M' && ['P', 'B', 'M'].includes(P(i + 1))) { out.push('ン'); i++; continue; } // number
      if (c === 'R') {
        if (isV(i - 1)) {
          const pv = ph[i - 1].p;
          if (!ph[i].er && (pv === 'EH' || pv === 'IH' || pv === 'UH')) out.push('ア'); // care → ケア, here → ヒア
          else if (pv === 'IY' && lastChar() === 'ー') out[out.length - 1] = last().slice(0, -1) + 'ア'; // near
          else if (lastChar() !== 'ー') out.push('ー'); // car → カー, teacher → ティーチャー
        } else if (i > 0 || n > 1) {
          out.push('ル');
        }
        i++;
        continue;
      }
      if (c === 'V' && opts.vStyle === 'v') { out.push('ヴ'); i++; continue; }
      out.push(LONE[c]);
      i++;
    }
    return out.join('');
  }

  // ---------------------------------------------- fallback for unknown words
  const LETTER_NAMES = {
    a: 'エー', b: 'ビー', c: 'シー', d: 'ディー', e: 'イー', f: 'エフ', g: 'ジー', h: 'エイチ', i: 'アイ',
    j: 'ジェー', k: 'ケー', l: 'エル', m: 'エム', n: 'エヌ', o: 'オー', p: 'ピー', q: 'キュー', r: 'アール',
    s: 'エス', t: 'ティー', u: 'ユー', v: 'ブイ', w: 'ダブリュー', x: 'エックス', y: 'ワイ', z: 'ゼット',
  };

  const SIMPLE_CONS = {
    b: 'B', d: 'D', f: 'F', h: 'HH', j: 'JH', k: 'K', l: 'L', m: 'M', n: 'N', p: 'P', r: 'R', s: 'S',
    t: 'T', v: 'V', w: 'W', z: 'Z',
  };
  const isVL = (ch) => !!ch && 'aeiou'.includes(ch);

  // Very rough letter-to-sound rules, good enough for names and new words.
  function guessPhones(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    const out = [];
    const L = w.length;
    const push = (s) => { for (const p of s.split(' ')) if (p) out.push(p); };
    const at = (i, s) => w.startsWith(s, i);
    // vowel + one consonant + final e → long vowel (make, time, home)
    const magic = (i) => i + 2 === L - 1 && w[L - 1] === 'e' && !isVL(w[i + 1]) && w[i + 1] !== 'r';

    let i = 0;
    while (i < L) {
      const ch = w[i];
      const end = L - i;
      if (at(i, 'tion')) { push('SH AH N'); i += 4; continue; }
      if (at(i, 'sion')) { push('ZH AH N'); i += 4; continue; }
      if (at(i, 'ture')) { push('CH ER'); i += 4; continue; }
      if (at(i, 'ough') || at(i, 'augh')) { push('AO'); i += 4; continue; }
      if (at(i, 'eigh')) { push('EY'); i += 4; continue; }
      if (at(i, 'igh')) { push('AY'); i += 3; continue; }
      if (at(i, 'tch')) { push('CH'); i += 3; continue; }
      if (at(i, 'sch')) { push('SH'); i += 3; continue; }
      if (end === 3 && at(i, 'que')) { push('K'); i += 3; continue; }
      if (i > 0 && end === 2 && ch === 'l' && w[i + 1] === 'e' && !isVL(w[i - 1])) { push('AH L'); i += 2; continue; }
      const two = w.substr(i, 2);
      const DIG = {
        ck: 'K', ch: 'CH', sh: 'SH', th: 'TH', ph: 'F', wh: 'W', qu: 'K W', ng: 'NG', gh: '',
        ee: 'IY', ea: 'IY', oo: 'UW', oi: 'OY', oy: 'OY', ai: 'EY', ay: 'EY', au: 'AO', aw: 'AO',
        ie: 'IY', ei: 'EY', ue: 'UW', ew: 'UW', oa: 'OW', ou: 'AW',
        ar: 'AA R', or: 'AO R', er: 'ER', ir: 'ER', ur: 'ER',
      };
      if (i === 0 && (two === 'kn' || two === 'gn')) { push('N'); i += 2; continue; }
      if (i === 0 && two === 'wr') { push('R'); i += 2; continue; }
      if (two === 'ow') { push(end === 2 ? 'OW' : 'AW'); i += 2; continue; }
      if (two === 'ey') { push(end === 2 ? 'IY' : 'EY'); i += 2; continue; }
      // "ar"/"er"... followed by a vowel is really vowel + R + vowel (very, area)
      const vowelR = isVL(two[0]) && two[1] === 'r' && isVL(w[i + 2]);
      if (two in DIG && !vowelR) { push(DIG[two]); i += 2; continue; }
      if (isVL(ch)) {
        if (ch === 'e' && i === L - 1 && L > 2) { i++; continue; } // silent final e
        if (magic(i)) push({ a: 'EY', e: 'IY', i: 'AY', o: 'OW', u: 'UW' }[ch]);
        else push({ a: 'AE', e: 'EH', i: 'IH', o: 'AA', u: 'AH' }[ch]);
        i++;
        continue;
      }
      if (ch === w[i - 1] && !isVL(ch)) { i++; continue; } // doubled consonant
      if (ch === 'y') {
        if (i === 0 && isVL(w[1])) push('Y');
        else push(i === L - 1 ? 'IY' : 'IH');
        i++;
        continue;
      }
      if (ch === 'c') { push('eiy'.includes(w[i + 1] || '#') ? 'S' : 'K'); i++; continue; }
      if (ch === 'g') {
        if ((w[i + 1] === 'e' && i + 2 === L) || w[i + 1] === 'i' && i > 0 || w[i + 1] === 'y') push('JH');
        else push('G');
        i++;
        continue;
      }
      if (ch === 'x') { push(i === 0 ? 'Z' : 'K S'); i++; continue; }
      if (ch === 'q') { push('K'); i++; continue; }
      if (SIMPLE_CONS[ch]) push(SIMPLE_CONS[ch]);
      i++;
    }
    let stressed = false;
    return out.map((p) => {
      if (!VOWELS.has(p)) return { p, s: -1 };
      const s = stressed ? 0 : 1;
      stressed = true;
      return { p, s };
    });
  }

  // ------------------------------------------------------------ public API
  function parseDict(text) {
    const map = new Map();
    let start = 0;
    while (start < text.length) {
      let end = text.indexOf('\n', start);
      if (end === -1) end = text.length;
      const sp = text.indexOf(' ', start);
      if (sp > start && sp < end) map.set(text.slice(start, sp), text.slice(sp + 1, end));
      start = end + 1;
    }
    return map;
  }

  class Converter {
    constructor(dictText, opts) {
      this.dict = parseDict(dictText || '');
      this.opts = Object.assign({ vStyle: 'b' }, opts || {});
      this.cache = new Map();
    }

    setOptions(opts) {
      Object.assign(this.opts, opts);
      this.cache.clear();
    }

    lookup(lower) {
      const enc = this.dict.get(lower);
      return enc ? decodePhones(enc) : null;
    }

    // Returns { kana, guessed } for a single English word.
    convert(word) {
      const norm = word.replace(/[’‘]/g, "'");
      const hit = this.cache.get(norm);
      if (hit) return hit;
      const res = this._convert(norm);
      if (this.cache.size > 20000) this.cache.clear();
      this.cache.set(norm, res);
      return res;
    }

    _convert(word) {
      const lower = word.toLowerCase();
      // Acronyms: HTML → エイチティーエムエル (also when the dictionary has an odd entry)
      const spell = (w) => [...w.toLowerCase()].map((c) => LETTER_NAMES[c]).join('');
      const enc = this.dict.get(lower);
      const phoneCount = enc ? enc.replace(/[0-9]/g, '').length : 0;
      // Letter-by-letter dictionary entries are long for their spelling (USA = Y UW EH S EY)
      if (/^[A-Z]{2,5}s?$/.test(word) && (!/[AEIOU]/.test(word) || !enc || phoneCount > word.length)) {
        const plural = /[A-Z]s$/.test(word);
        return { kana: spell(plural ? word.slice(0, -1) : word) + (plural ? 'ズ' : ''), guessed: false };
      }
      let phones = this.lookup(lower);
      if (phones) return { kana: phonesToKana(lower, phones, this.opts), guessed: false };

      // CamelCase / mixed: ChatGPT → Chat + GPT, iPhone → i + Phone
      const parts = word.match(/[A-Z]{2,}(?![a-z])|[A-Z]?[a-z']+|[A-Z]/g);
      if (parts && parts.length > 1 && parts.join('') === word) {
        const rs = parts.map((p) => this.convert(p));
        return { kana: rs.map((r) => r.kana).join(''), guessed: rs.some((r) => r.guessed) };
      }
      // Possessives / contractions of known words: Tokyo's, Anna'll
      const ap = lower.indexOf("'");
      if (ap > 0) {
        const base = this.lookup(lower.slice(0, ap));
        if (base) {
          const tail = lower.slice(ap + 1);
          const suffix = { s: 'ズ', ll: 'ル', d: 'ド', re: 'ー', ve: 'ブ', t: 'ト' }[tail] || '';
          return { kana: phonesToKana(lower.slice(0, ap), base, this.opts) + suffix, guessed: false };
        }
      }
      if (lower.length === 1) return { kana: LETTER_NAMES[lower], guessed: false };
      phones = guessPhones(lower);
      if (!phones.length) return { kana: word, guessed: true };
      return { kana: phonesToKana(lower, phones, this.opts), guessed: true };
    }
  }

  // ------------------------------------------------- katakana → romaji
  const ROMAJI = {
    ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o', カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko',
    ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go', サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so',
    ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo', タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to',
    ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do', ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
    ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho', バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
    パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po', マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo',
    ヤ: 'ya', ユ: 'yu', ヨ: 'yo', ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro', ワ: 'wa', ヲ: 'wo',
    ン: 'n', ヴ: 'vu',
    シャ: 'sha', シュ: 'shu', シェ: 'she', ショ: 'sho', ジャ: 'ja', ジュ: 'ju', ジェ: 'je', ジョ: 'jo',
    チャ: 'cha', チュ: 'chu', チェ: 'che', チョ: 'cho', ティ: 'ti', ディ: 'di', トゥ: 'tu', ドゥ: 'du',
    テュ: 'tyu', デュ: 'dyu', ファ: 'fa', フィ: 'fi', フェ: 'fe', フォ: 'fo', フュ: 'fyu', ウィ: 'wi',
    ウェ: 'we', ウォ: 'wo', イェ: 'ye', ヴァ: 'va', ヴィ: 'vi', ヴェ: 've', ヴォ: 'vo', ヴュ: 'vyu',
  };
  const MACRON = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };
  const SMALL_Y = { ャ: 'a', ュ: 'u', ョ: 'o', ェ: 'e' };

  function toRomaji(kana) {
    let out = '';
    let gem = false;
    for (let i = 0; i < kana.length; i++) {
      const two = kana.substr(i, 2);
      let r;
      if (ROMAJI[two]) { r = ROMAJI[two]; i++; }
      else if (kana[i + 1] in SMALL_Y && ROMAJI[kana[i]] && ROMAJI[kana[i]].endsWith('i')) {
        r = ROMAJI[kana[i]].slice(0, -1) + 'y' + SMALL_Y[kana[i + 1]]; i++; // キャ → kya
      } else if (kana[i] === 'ッ') { gem = true; continue; }
      else if (kana[i] === 'ー') {
        const lv = out[out.length - 1];
        if (MACRON[lv]) out = out.slice(0, -1) + MACRON[lv];
        else out += '-';
        continue;
      } else r = ROMAJI[kana[i]] || kana[i];
      if (gem) { out += r.startsWith('ch') ? 't' : r[0]; gem = false; }
      out += r;
    }
    return out;
  }

  root.KatakanaEngine = { Converter, phonesToKana, guessPhones, decodePhones, toRomaji, parseDict };
})(typeof globalThis !== 'undefined' ? globalThis : this);
