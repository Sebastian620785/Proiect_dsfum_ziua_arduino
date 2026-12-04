const QR = (() => {
  const BLOCKS = [
    null,
    [10, 1, 16, 0, 0],
    [16, 1, 28, 0, 0],
    [26, 1, 44, 0, 0],
    [18, 2, 32, 0, 0],
    [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0],
    [18, 4, 31, 0, 0],
    [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37],
    [26, 4, 43, 1, 44]
  ];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  const EXP = new Array(512);
  const LOG = new Array(256);
  let v = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = v;
    LOG[v] = i;
    v <<= 1;
    if (v & 256) v ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

  function generator(n) {
    let g = [1];
    for (let i = 0; i < n; i++) {
      const next = new Array(g.length + 1).fill(0);
      for (let j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= mul(g[j], EXP[i]);
      }
      g = next;
    }
    return g;
  }

  function ecc(data, n) {
    const g = generator(n);
    const r = data.concat(new Array(n).fill(0));
    for (let i = 0; i < data.length; i++) {
      const c = r[i];
      if (!c) continue;
      for (let j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], c);
    }
    return r.slice(data.length);
  }

  function capacity(ver) {
    const b = BLOCKS[ver];
    return b[1] * b[2] + b[3] * b[4];
  }

  function codewords(bytes, ver) {
    const cap = capacity(ver);
    const bits = [];
    const push = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    push(4, 4);
    push(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(b => push(b, 8));
    push(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let pad = 0xec; data.length < cap; pad ^= 0xec ^ 0x11) data.push(pad);

    const [n, g1, d1, g2, d2] = BLOCKS[ver];
    const blocks = [];
    let k = 0;
    for (let i = 0; i < g1 + g2; i++) {
      const len = i < g1 ? d1 : d2;
      const d = data.slice(k, k + len);
      k += len;
      blocks.push({ d, e: ecc(d, n) });
    }
    const out = [];
    const maxD = Math.max(d1, d2);
    for (let i = 0; i < maxD; i++) blocks.forEach(b => { if (i < b.d.length) out.push(b.d[i]); });
    for (let i = 0; i < n; i++) blocks.forEach(b => out.push(b.e[i]));
    return out;
  }

  function bch(value, poly, shift) {
    let r = value << shift;
    const top = Math.floor(Math.log2(poly));
    for (let i = Math.floor(Math.log2(r || 1)); i >= top; i--) {
      if (r & (1 << i)) r ^= poly << (i - top);
    }
    return (value << shift) | r;
  }

  function build(ver, cw, mask) {
    const size = ver * 4 + 17;
    const m = [];
    const fixed = [];
    for (let i = 0; i < size; i++) {
      m.push(new Array(size).fill(0));
      fixed.push(new Array(size).fill(false));
    }
    const set = (r, c, dark) => {
      m[r][c] = dark ? 1 : 0;
      fixed[r][c] = true;
    };

    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
          const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
          set(rr, cc, ring !== 2 && ring !== 4);
        }
      }
    };
    finder(0, 0);
    finder(0, size - 7);
    finder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }

    const al = ALIGN[ver];
    const last = al.length - 1;
    for (let i = 0; i <= last; i++) {
      for (let j = 0; j <= last; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
        const r = al[i];
        const c = al[j];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    set(size - 8, 8, true);

    const format = bch((0 << 3) | mask, 0x537, 10) ^ 0x5412;
    const fbit = i => ((format >> i) & 1) === 1;
    for (let i = 0; i < 15; i++) {
      if (i < 6) set(i, 8, fbit(i));
      else if (i < 8) set(i + 1, 8, fbit(i));
      else set(size - 15 + i, 8, fbit(i));
      if (i < 8) set(8, size - 1 - i, fbit(i));
      else if (i < 9) set(8, 15 - i, fbit(i));
      else set(8, 14 - i, fbit(i));
    }

    if (ver >= 7) {
      const vb = bch(ver, 0x1f25, 12);
      for (let i = 0; i < 18; i++) {
        const dark = ((vb >> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = (i % 3) + size - 11;
        set(a, b, dark);
        set(b, a, dark);
      }
    }

    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      r => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ][mask];

    let bit = 0;
    const total = cw.length * 8;
    let up = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < size; i++) {
        const r = up ? size - 1 - i : i;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (fixed[r][c]) continue;
          let dark = false;
          if (bit < total) dark = ((cw[bit >> 3] >> (7 - (bit & 7))) & 1) === 1;
          bit++;
          if (maskFn(r, c)) dark = !dark;
          m[r][c] = dark ? 1 : 0;
        }
      }
      up = !up;
    }
    return m;
  }

  function penalty(m) {
    const size = m.length;
    let p = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < size; i++) {
        let run = 1;
        for (let j = 1; j <= size; j++) {
          const a = j < size ? (pass ? m[j][i] : m[i][j]) : -1;
          const b = pass ? m[j - 1][i] : m[i][j - 1];
          if (a === b) run++;
          else {
            if (run >= 5) p += run - 2;
            run = 1;
          }
        }
      }
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const s = m[r][c] + m[r + 1][c] + m[r][c + 1] + m[r + 1][c + 1];
        if (s === 0 || s === 4) p += 3;
      }
    }
    const pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const rev = pat.slice().reverse();
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < size; i++) {
        for (let j = 0; j + 11 <= size; j++) {
          let a = true;
          let b = true;
          for (let k = 0; k < 11; k++) {
            const x = pass ? m[j + k][i] : m[i][j + k];
            if (x !== pat[k]) a = false;
            if (x !== rev[k]) b = false;
          }
          if (a) p += 40;
          if (b) p += 40;
        }
      }
    }
    let dark = 0;
    m.forEach(row => row.forEach(x => { dark += x; }));
    p += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
    return p;
  }

  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 1;
    while (ver <= 10 && capacity(ver) < bytes.length + 2 + (ver < 10 ? 0 : 1)) ver++;
    if (ver > 10) throw new Error('Textul e prea lung pentru codul QR');
    const cw = codewords(bytes, ver);
    let best = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const m = build(ver, cw, mask);
      const s = penalty(m);
      if (s < bestScore) {
        bestScore = s;
        best = m;
      }
    }
    return best;
  }

  function draw(canvas, text, dark = '#1d2b53', light = '#ffffff') {
    const m = encode(text);
    const quiet = 4;
    const n = m.length + quiet * 2;
    const scale = Math.max(1, Math.floor(canvas.width / n));
    const off = Math.floor((canvas.width - scale * n) / 2);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = dark;
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m.length; c++) {
        if (m[r][c]) ctx.fillRect(off + (c + quiet) * scale, off + (r + quiet) * scale, scale, scale);
      }
    }
  }

  return { encode, draw };
})();
