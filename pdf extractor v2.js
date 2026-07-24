/* ============================================================
   PDF EXTRACTOR v2 - thuat toan cum cot (column clustering)
   ============================================================ */

/* ---- 1. parseNum lam chat: tu choi chuoi mo ho thay vi doan bua ---- */
function parseNum2(s){
  if (typeof s === 'number') return isFinite(s) ? s : null;
  if (s == null) return null;
  let t = String(s).trim();
  if (!t || /^[-–—x]+$/.test(t)) return null;
  let neg = false;
  if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1,-1); }
  if (/^-/.test(t)) { neg = true; t = t.slice(1); }
  t = t.replace(/[\s\u00A0'’]/g,'');
  if (!/^[\d.,]+$/.test(t)) return null;

  const hasDot = t.includes('.'), hasCom = t.includes(',');
  let out = null;
  if (hasDot && hasCom){
    out = (t.lastIndexOf(',') > t.lastIndexOf('.'))
      ? t.replace(/\./g,'').replace(',', '.')
      : t.replace(/,/g,'');
  } else if (hasDot){
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) out = t.replace(/\./g,'');       // 1.234.567
    else if (/^\d+\.\d{1,2}$/.test(t)) out = t;                          // 12.5
    else return null;                                                    // MO HO -> tu choi
  } else if (hasCom){
    if (/^\d{1,3}(,\d{3})+$/.test(t)) out = t.replace(/,/g,'');
    else if (/^\d+,\d{1,2}$/.test(t)) out = t.replace(',', '.');
    else return null;
  } else out = t;

  const n = parseFloat(out);
  if (!isFinite(n)) return null;
  return neg ? -n : n;
}

/* ---- 2. Dung lai dong tu token, dung chieu cao that de dat nguong ---- */
function buildRows(tokens){
  const toks = tokens.filter(t => t.s && t.s.trim());
  if (!toks.length) return { rows: [], medH: 10 };
  const hs = toks.map(t => t.h).sort((a,b) => a-b);
  const medH = hs[Math.floor(hs.length/2)] || 10;
  const yTol = medH * 0.55;

  const sorted = [...toks].sort((a,b) => (b.y - a.y) || (a.x - b.x));
  const rows = []; let cur = null;
  for (const t of sorted){
    if (!cur || Math.abs(cur.y - t.y) > yTol){ cur = { y: t.y, items: [] }; rows.push(cur); }
    cur.items.push(t);
  }
  // gop token thanh o, dung WIDTH THAT thay vi doan theo so ky tu
  const gapTol = medH * 0.45;
  rows.forEach(r => {
    r.items.sort((a,b) => a.x - b.x);
    const cells = []; let c = null;
    for (const t of r.items){
      if (c && (t.x - (c.x + c.w)) < gapTol){
        c.s += t.s; c.w = (t.x + t.w) - c.x;
      } else {
        c = { s: t.s, x: t.x, w: t.w }; cells.push(c);
      }
    }
    r.cells = cells.map(c => ({ s: c.s.trim(), x: c.x, w: c.w, r: c.x + c.w, cx: c.x + c.w/2 }));
  });
  return { rows, medH };
}

/* ---- 3. Tim cot ma so + cac cot gia tri bang gom cum toa do ---- */
function detectColumns(rows, codeSet){
  // 3a. cot ma so: gom cum x cua cac o khop mau ma
  const codeXs = [];
  rows.forEach(r => r.cells.forEach(c => {
    if (/^\d{1,3}$/.test(c.s) && (codeSet.has(c.s) || codeSet.has(c.s.padStart(2,'0')))) codeXs.push(c.cx);
  }));
  if (codeXs.length < 3) return null;
  const codeX = median(codeXs);
  const codeTol = 40;

  // 3b. cac o so nam ben phai cot ma -> gom cum theo MEP PHAI (so can phai)
  const numRs = [];
  rows.forEach(r => r.cells.forEach(c => {
    if (c.cx <= codeX + codeTol) return;
    const v = parseNum2(c.s);
    if (v !== null) numRs.push({ r: c.r, v });
  }));
  if (numRs.length < 4) return null;

  numRs.sort((a,b) => a.r - b.r);
  const clusters = []; let cl = null;
  for (const n of numRs){
    if (!cl || n.r - cl.r > 25){ cl = { r: n.r, vals: [] }; clusters.push(cl); }
    cl.vals.push(n.v); cl.r = n.r;
  }
  // 3c. loai cot "Thuyet minh": toan so nguyen nho
  const value = clusters.filter(c => {
    const mag = median(c.vals.map(Math.abs));
    const allSmallInt = c.vals.every(v => Number.isInteger(v) && Math.abs(v) < 100);
    return !(allSmallInt && mag < 100) && c.vals.length >= 3;
  });
  return { codeX, codeTol, columns: value.map(c => c.r) };
}
const median = a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };

/* ---- 4. Trich xuat: moi dong lay gia tri theo cot da xac dinh ---- */
function extractPage(rows, cols, codeSet, stOf){
  const out = [];
  rows.forEach((r, ri) => {
    const codeCell = r.cells.find(c =>
      Math.abs(c.cx - cols.codeX) < cols.codeTol &&
      /^\d{1,3}$/.test(c.s) && (codeSet.has(c.s) || codeSet.has(c.s.padStart(2,'0'))));
    if (!codeCell) return;
    const code = codeSet.has(codeCell.s) ? codeCell.s : codeCell.s.padStart(2,'0');

    // nhan: o ben trai cot ma, gop them dong tren/duoi neu nhan bi xuong dong
    let label = r.cells.filter(c => c.r < cols.codeX - 5).map(c => c.s).join(' ').trim();
    if (!label && ri > 0){
      const prev = rows[ri-1];
      if (prev && !prev.cells.some(c => Math.abs(c.cx - cols.codeX) < cols.codeTol))
        label = prev.cells.filter(c => c.r < cols.codeX - 5).map(c => c.s).join(' ').trim();
    }

    const vals = cols.columns.map(colR => {
      let bestC = null, bestD = 1e9;
      for (const c of r.cells){
        if (c.cx <= cols.codeX + cols.codeTol) continue;
        const d = Math.abs(c.r - colR);
        if (d < bestD && d < 30){ bestD = d; bestC = c; }
      }
      return bestC ? parseNum2(bestC.s) : null;
    });
    out.push({ code, label, vals, st: stOf });
  });
  return out;
}

module.exports = { parseNum2, buildRows, detectColumns, extractPage, median };
