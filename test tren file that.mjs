import * as XLSX from 'xlsx';
/* ============================================================
   TEST NGHIEM THU TREN FILE HTML THAT
   ------------------------------------------------------------
   Muc dich: chan viec test tren ban sao code da tach ra.
   Bo test nay nap dung file HTML se ship, gia lap pdf.js bang
   text item that trich tu src.pdf, roi doc thang bien V ben
   trong file de doi chieu voi bang dap an.

   Chay:  node "test tren file that.mjs" Cong_cu_phan_tich_BCTC.html
   ============================================================ */

import fs from 'fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = process.argv[2] || 'Cong_cu_phan_tich_BCTC.html';
const FIX  = 'pdf fixture.json';

if (!fs.existsSync(HTML)) { console.error('Khong thay file HTML:', HTML); process.exit(1); }
if (!fs.existsSync(FIX))  { console.error('Khong thay', FIX, '- chay dump.mjs truoc'); process.exit(1); }

const pages = JSON.parse(fs.readFileSync(FIX, 'utf8'));

/* ---- Bang dap an: doc thu cong tu src.pdf ---- */
const TRUTH = {
  'B01.100': [1250430221500, 1080115900200], 'B01.110': [180220100000, 160007400000],
  'B01.120': [40000000000, 30000000000],     'B01.130': [420550000000, 340220000000],
  'B01.131': [390100000000, 310400000000],   'B01.140': [560660121500, 480888500200],
      'B01.149': [-15000000000, -9500000000],
  'B01.150': [49000000000, 39000000000],     'B01.200': [980100000000, 900050000000],
  'B01.220': [760000000000, 720000000000],   'B01.240': [60100000000, 38050000000],
  'B01.250': [40000000000, 35000000000],     'B01.270': [2230530221500, 1980165900200],
  'B01.300': [1310000000000, 1140000000000], 'B01.310': [980000000000, 850000000000],
  'B01.311': [340000000000, 310000000000],   'B01.312': [60000000000, 55000000000],
  'B01.320': [480000000000, 400000000000],   'B01.330': [330000000000, 290000000000],
  'B01.338': [300000000000, 265000000000],   'B01.400': [920530221500, 840165900200],
  'B01.411': [600000000000, 600000000000],   'B01.421': [260530221500, 195165900200],
  'B02.10': [2450000000000, 2180000000000],  'B02.11': [1880000000000, 1640000000000],
  'B02.20': [570000000000, 540000000000],    'B02.21': [22000000000, 18000000000],
  'B02.22': [98000000000, 84000000000],      'B02.23': [92000000000, 78000000000],
  'B02.25': [180000000000, 162000000000],    'B02.26': [150000000000, 138000000000],
  'B02.30': [164000000000, 174000000000],    'B02.40': [6000000000, 4000000000],
  'B02.50': [170000000000, 178000000000],    'B02.51': [34000000000, 35600000000],
  'B02.60': [136000000000, 142400000000],
  'B03GT.02': [105000000000, 96000000000],   'B03GT.20': [148000000000, 186000000000],
  'B03GT.30': [-142000000000, -118000000000],'B03GT.40': [22000000000, -40000000000],
};

const errs = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errs.push('jsdomError: ' + e.stack));
vc.on('error', (...a) => errs.push('console.error: ' + a.join(' ')));

/* bo cac the script CDN, se tu gia lap ben duoi */
const html = fs.readFileSync(HTML, 'utf8')
  .replace(/<script src="https:[^"]*"><\/script>/g, '');

const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc });
const win = dom.window;
const doc = win.document;

/* ---- gia lap pdf.js bang text item that ---- */
win.XLSX = XLSX;
win.pdfjsLib = {
  GlobalWorkerOptions: {},
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: pages.length,
      getPage: n => Promise.resolve({
        getTextContent: () => Promise.resolve({ items: pages[n - 1] }),
        getViewport: () => ({ width: 595, height: 842 })
      })
    })
  })
};
/* Chart.js gia lap de khong vo luong render */
win.Chart = class { constructor(){ win.__chartCount = (win.__chartCount||0) + 1; } destroy(){} };

const fakeFile = { name: 'src.pdf', arrayBuffer: async () => new ArrayBuffer(8) };

const read = expr => { try { return win.eval(expr); } catch (e) { return undefined; } };
const line = () => console.log('-'.repeat(62));

(async () => {
  console.log('\nFILE KIEM TRA:', HTML);
  line();

  /* ho tro ca handleFile(file) lan handleFiles(fileList) */
  const entry = win.handleFiles || win.handleFile
    || read('typeof handleFiles === "function" ? handleFiles : undefined')
    || read('typeof handleFile  === "function" ? handleFile  : undefined');
  if (typeof entry !== 'function') {
    console.log('THAT BAI: khong tim thay handleFile/handleFiles tren window.');
    console.log('Ham phai khai bao dang "async function handleFiles(files)" o pham vi goc cua script.');
    process.exit(1);
  }
  const arg = /files/i.test(entry.name) ? [fakeFile] : fakeFile;
  await entry(arg);
  await new Promise(r => setTimeout(r, 400));

  /* ---- A. Neu co man hinh xac nhan (Phase 2) thi bam Ap dung ---- */
  const applyBtn = [...doc.querySelectorAll('button')]
    .find(b => /áp dụng|ap dung/i.test(b.textContent || ''));
  const hadReview = !!applyBtn;
  if (applyBtn) {
    const before = read('Object.keys(V.c).length') || 0;
    console.log('PHASE 2: thay nut "' + applyBtn.textContent.trim() + '".');
    console.log('  So chi tieu trong V truoc khi bam:', before, before === 0 ? '(dung: chua ghi thang)' : '(SAI: da ghi truoc khi user duyet)');
    [...doc.querySelectorAll('input[type=checkbox]')].forEach(c => { c.checked = true; });
    applyBtn.click();
    await new Promise(r => setTimeout(r, 200));
  } else {
    console.log('PHASE 2: chua co man hinh xac nhan (binh thuong neu moi xong Phase 1).');
  }

  /* ---- B. Doi chieu bang dap an ---- */
  const Vc = read('V.c') || {}, Vp = read('V.p') || {};
  let ok = 0; const wrong = [], miss = [];
  for (const [k, [c, p]] of Object.entries(TRUTH)) {
    if (Vc[k] === undefined) { miss.push(k); continue; }
    if (Vc[k] === c && Vp[k] === p) ok++;
    else wrong.push(`${k}  doc=${Vc[k]} / ${Vp[k]}   dung=${c} / ${p}`);
  }
  const total = Object.keys(TRUTH).length;
  line();
  console.log('DOC DUNG :', ok, '/', total, `(${(ok / total * 100).toFixed(0)}%)`);
  console.log('SAI      :', wrong.length, wrong.length ? '  <-- DIEU KIEN CHAN, PHAI BANG 0' : '');
  wrong.forEach(w => console.log('    ', w));
  console.log('THIEU    :', miss.length, miss.length ? '  ' + miss.join(' ') : '');

  /* ---- C. Kiem tra tang render ket qua ---- */
  line();
  doc.querySelector('.tabbar button[data-tab=result]')?.click();
  await new Promise(r => setTimeout(r, 300));
  const res = doc.getElementById('tab-result');
  const nRatioRows = res.querySelectorAll('table.res tbody tr').length;
  const nCanvas = res.querySelectorAll('canvas').length;
  const nChart = win.__chartCount || 0;

  console.log('Bang chi so     :', nRatioRows, 'dong', nRatioRows > 30 ? 'OK' : 'THIEU');
  console.log('The canvas      :', nCanvas);
  console.log('Chart khoi tao  :', nChart, nCanvas > 0 && nChart === 0
    ? '<-- LOI: co canvas nhung khong ham nao goi new Chart. Bieu do se trang.' : 'OK');

  /* don vi tien hien tren the KPI */
  const kpiSub = [...res.querySelectorAll('.kpi-sub')].map(e => e.textContent.trim());
  const unitCard = kpiSub.find(t => /Đơn vị/i.test(t));
  if (unitCard !== undefined)
    console.log('The don vi      :', JSON.stringify(unitCard),
      /Đơn vị:\s*$/.test(unitCard) ? '<-- LOI: bo trong, task 1.6 chua noi vao UI' : 'OK');

  /* tran so trong the KPI */
  const longVal = [...res.querySelectorAll('.kpi-val')].map(e => e.textContent.trim())
    .filter(t => t.replace(/\D/g, '').length >= 13);
  if (longVal.length)
    console.log('Canh bao tran so: the KPI dang chua', JSON.stringify(longVal[0]),
      '- 28px mono trong the rong 220px se bi cat. Rut gon hoac giam co chu theo do dai.');

  /* ---- D. Kiem tra cac phep can doi ---- */
  line();
  const chk = (l, r, name) => {
    const a = Vc[l], b = r.reduce((s, k) => s + (Vc[k] || 0), 0);
    if (a === undefined) return;
    const pass = Math.abs(a - b) <= Math.abs(a) * 0.005;
    console.log(`Can doi ${name}:`, pass ? 'KHOP' : `LECH ${(a - b).toLocaleString('vi-VN')}`);
  };
  chk('B01.270', ['B01.100', 'B01.200'], '270 = 100 + 200');
  chk('B01.270', ['B01.300', 'B01.400'], '270 = 300 + 400');

  /* ---- E. Excel ingest test ---- */
  line();
  const fixFile = '03 tham chieu/fixture chi so.json';
  const xlsxFile = '03 tham chieu/fixture template.xlsx';
  const ansFile = '03 tham chieu/dap an.json';
  if (fs.existsSync(fixFile) && fs.existsSync(xlsxFile) && fs.existsSync(ansFile)) {
    const fixture = JSON.parse(fs.readFileSync(fixFile, 'utf8'));
    const expected = JSON.parse(fs.readFileSync(ansFile, 'utf8'));
    
    // Convert B03. to B03GT. for fixture because the app reads B03GT
    ['c', 'p'].forEach(col => {
      Object.keys(fixture[col]).forEach(k => {
        if (k.startsWith('B03.')) {
          fixture[col][k.replace('B03.', 'B03GT.')] = fixture[col][k];
        }
      });
    });

    // Run Excel ingest
    const buf = fs.readFileSync(xlsxFile);
    const arrayBuf = new dom.window.ArrayBuffer(buf.length);
    const view = new dom.window.Uint8Array(arrayBuf);
    for (let i = 0; i < buf.length; i++) view[i] = buf[i];
    const mockFile = new dom.window.File([arrayBuf], "fixture template.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    // SheetJS type:'array' accepts an array of numbers!
    const numArr = Array.from(view);
    mockFile.arrayBuffer = async () => numArr;
    
    // Check if XLSX is actually loaded!
    if (!dom.window.XLSX) {
      console.log('CRITICAL ERROR: XLSX is not loaded in dom.window!');
    } else {
      console.log('SUCCESS: XLSX is loaded in dom.window.');
    }
    
    // Clear V before applying new ones to prevent pollution from previous PDF test
    dom.window.eval('V.c = {}; V.p = {};');
    
    const origLog = console.log;
    dom.window.console.log = function(...args) { origLog('[BROWSER LOG]', ...args); };
    dom.window.console.error = function(...args) { origLog('[BROWSER ERR]', ...args); };
    
    dom.window.console.log = console.log; dom.window.console.error = console.error; await dom.window.handleFiles([mockFile]);
    
    // Check if the checkboxes are rendered, and click confirm
    dom.window.document.getElementById('btnConfirm').click();
    
    // Compare V.c and V.p with fixture
    let okExcel = 0;
    let totalExcel = 0;
    let failsExcel = [];
    ['c', 'p'].forEach(col => {
      Object.keys(fixture[col]).forEach(k => {
        // Only compare the keys that should be in V (with B03GT)
        if (k.startsWith('B03.') && !k.startsWith('B03GT.')) return;
        totalExcel++;
        const exp = fixture[col][k];
        const val = dom.window.eval('V.' + col + '["' + k + '"]');
        if (exp === val || (typeof exp === 'number' && typeof val === 'number' && Math.abs(exp - val) < 1e-6)) {
          okExcel++;
        } else {
          failsExcel.push(`[${col}][${k}] expected ${exp}, got ${val}`);
        }
      });
    });
    console.log(`Excel ingest: ${okExcel}/${totalExcel} KHOP`);
    if (failsExcel.length > 0) {
      console.log('Cac chi tieu bi lech:');
      failsExcel.forEach(f => console.log('  - ' + f));
      process.exit(1);
    }
    
    /* ---- E. Kiem tra Golden Master (Chi so) ---- */
    const computedStr = dom.window.eval(`
      (function() {
        const results = { ratios: {}, dupont: {}, altman: {}, cashmatrix: "" };
        const g = ctx('c');
        
        RATIOS.forEach(r => {
          try {
            results.ratios[r.n] = r.c ? r.c(g) : null;
          } catch(e) {
            results.ratios[r.n] = null;
          }
        });
        
        results.dupont = typeof computeDupont === 'function' ? computeDupont(g) : {};
        results.altman = typeof computeAltman === 'function' ? computeAltman(g) : {};
        
        const s = k => { const x = Number(g.v(k)); return !isFinite(x) ? null : (x >= 0 ? '+' : '-'); };
        results.cashmatrix = (s('B03.20')||'?') + '/' + (s('B03.30')||'?') + '/' + (s('B03.40')||'?');
        
        return JSON.stringify(results);
      })()
    `);
    
    const computed = JSON.parse(computedStr);
    
    const KEY_MAP = {
      "He so thanh toan hien hanh": "Hệ số thanh toán hiện hành",
      "He so thanh toan nhanh": "Hệ số thanh toán nhanh",
      "He so thanh toan tuc thoi": "Hệ số thanh toán tức thời",
      "Von luu dong rong (NWC)": "Vốn lưu động ròng (NWC)",
      "NWC / DTT": "NWC / Doanh thu thuần",
      "WCR": "Nhu cầu vốn lưu động (WCR)",
      "Vong quay phai thu": "Vòng quay khoản phải thu",
      "DSO": "Kỳ thu tiền bình quân (DSO)",
      "Vong quay HTK": "Vòng quay hàng tồn kho",
      "DIO": "Kỳ tồn kho bình quân (DIO)",
      "Vong quay phai tra": "Vòng quay khoản phải trả",
      "DPO": "Kỳ trả tiền bình quân (DPO)",
      "CCC": "Chu kỳ chuyển đổi tiền mặt (CCC)",
      "Vong quay TSCD": "Vòng quay tài sản cố định",
      "Vong quay tong TS": "Vòng quay tổng tài sản",
      "Vong quay VLD": "Vòng quay vốn lưu động",
      "No/Tong TS": "Hệ số nợ trên tổng tài sản",
      "D/E": "Hệ số nợ trên vốn chủ (D/E)",
      "No vay/VCSH": "Nợ vay có lãi trên VCSH",
      "No vay rong/EBITDA": "Nợ vay ròng / EBITDA",
      "He so nhan VCSH": "Hệ số nhân vốn chủ",
      "ICR": "Khả năng thanh toán lãi vay (ICR)",
      "Tra lai bang tien": "Khả năng trả lãi bằng tiền",
      "Tu tai tro TSDH": "Hệ số tự tài trợ tài sản dài hạn",
      "Nguon DH/TSDH": "Nguồn vốn dài hạn / TSDH",
      "Bien LN gop": "Biên lợi nhuận gộp",
      "Bien LN hoat dong": "Biên lợi nhuận hoạt động",
      "Bien EBITDA": "Biên EBITDA",
      "Bien LN thuan": "Biên lợi nhuận thuần",
      "Ty trong CPBH": "Tỷ trọng chi phí bán hàng",
      "Ty trong CPQL": "Tỷ trọng chi phí quản lý",
      "ROA": "ROA",
      "ROA dieu chinh": "ROA điều chỉnh",
      "ROE": "ROE",
      "ROIC": "ROIC",
      "ROCE": "ROCE",
      "CFO/LNST": "Chất lượng lợi nhuận (CFO / LNST)",
      "CFO/DTT": "CFO / Doanh thu thuần",
      "CFO/No vay": "CFO / Nợ vay có lãi",
      "CFO/No NH": "CFO / Nợ ngắn hạn",
      "FCFE": "Dòng tiền tự do cho chủ sở hữu (FCFE)",
      "FCFF": "Dòng tiền tự do cho doanh nghiệp (FCFF)",
      "CapEx/KH": "Tỷ lệ tái đầu tư"
    };

    let okGM = 0;
    let totalGM = 0;
    let failsGM = [];
    
    // Compare Ratios
    Object.keys(expected.ratios).forEach(k => {
      totalGM++;
      const htmlKey = KEY_MAP[k];
      if (!htmlKey) {
         failsGM.push(`Khong co mapping cho key: ${k}`);
         return;
      }
      const val = computed.ratios[htmlKey];
      const exp = expected.ratios[k];
      
      if (typeof val === 'number' && typeof exp === 'number') {
         if (Math.abs(val - exp) <= 1e-6 || Math.abs((val - exp)/exp) <= 1e-6) {
           okGM++;
         } else {
           failsGM.push(`Ratio [${k}]: expected ${exp}, got ${val}`);
         }
      } else if (val === exp || (val === null && exp === null)) {
         okGM++;
      } else {
         failsGM.push(`Ratio [${k}]: expected ${exp}, got ${val}`);
      }
    });

    // Compare Dupont
    Object.keys(expected.dupont).forEach(k => {
      totalGM++;
      const val = computed.dupont[k];
      const exp = expected.dupont[k];
      if (typeof val === 'number' && typeof exp === 'number' && (Math.abs(val - exp) <= 1e-5 || Math.abs((val - exp)/exp) <= 1e-5)) {
        okGM++;
      } else {
        failsGM.push(`Dupont [${k}]: expected ${exp}, got ${val}`);
      }
    });

    // Compare Altman
    Object.keys(expected.altman).forEach(k => {
      totalGM++;
      const val = computed.altman[k];
      const exp = expected.altman[k];
      if (typeof val === 'number' && typeof exp === 'number' && (Math.abs(val - exp) <= 1e-3 || Math.abs((val - exp)/exp) <= 1e-3)) {
        okGM++;
      } else {
        failsGM.push(`Altman [${k}]: expected ${exp}, got ${val}`);
      }
    });
    
    // Compare cashmatrix
    totalGM++;
    if (computed.cashmatrix === expected.cashmatrix) {
      okGM++;
    } else {
      failsGM.push(`Cashmatrix: expected ${expected.cashmatrix}, got ${computed.cashmatrix}`);
    }
    
    console.log(`Golden master chi so: ${okGM}/${totalGM} KHOP`);
    if (failsGM.length > 0) {
      console.log('Cac chi so bi lech:');
      failsGM.forEach(f => console.log('  - ' + f));
      process.exit(1);
    }
  } else {
    console.log('Khong tim thay file fixture hoac dap an!');
  }





  /* ---- E2. Excel dirty test ---- */
  line();
  const dirtyFixFile = '03 tham chieu/fixture dirty.xlsx';
  const dirtyAnsFile = '03 tham chieu/dap an dirty.json';
  if (fs.existsSync(dirtyFixFile) && fs.existsSync(dirtyAnsFile)) {
    const dirtyExpected = JSON.parse(fs.readFileSync(dirtyAnsFile, 'utf8'));
    
    const bufDirty = fs.readFileSync(dirtyFixFile);
    const arrayBufDirty = new dom.window.ArrayBuffer(bufDirty.length);
    const viewDirty = new dom.window.Uint8Array(arrayBufDirty);
    for (let i = 0; i < bufDirty.length; i++) viewDirty[i] = bufDirty[i];
    const mockFileDirty = new dom.window.File([arrayBufDirty], "fixture dirty.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const numArrDirty = Array.from(viewDirty);
    mockFileDirty.arrayBuffer = async () => numArrDirty;
    
    dom.window.eval('document.querySelectorAll("input.v").forEach(el => el.value = ""); V.c = {}; V.p = {}; pendingRecs = [];');
    const origLog = dom.window.console.log;
    dom.window.console.log = function() {};
    await dom.window.handleFiles([mockFileDirty]);
    dom.window.document.getElementById('btnConfirm').click();
    dom.window.console.log = origLog;
    
    let okDirty = 0;
    let totalDirty = 0;
    let failsDirty = [];
    
    Object.keys(dirtyExpected).forEach(k => {
      const expC = dirtyExpected[k].vals[0];
      const expP = dirtyExpected[k].vals[1];
      
      const valC = dom.window.eval('V.c["' + k + '"]');
      const valP = dom.window.eval('V.p["' + k + '"]');
      
      const valNumC = typeof valC === 'number' ? valC : null;
      const expNumC = typeof expC === 'number' ? expC : null;
      
      totalDirty++;
      if (expNumC === valNumC || (expNumC !== null && valNumC !== null && Math.abs(expNumC - valNumC) < 1e-6)) {
        okDirty++;
      } else {
        failsDirty.push(`[c][${k}] expected ${expNumC}, got ${valNumC}`);
      }
      
      const valNumP = typeof valP === 'number' ? valP : null;
      const expNumP = typeof expP === 'number' ? expP : null;
      
      totalDirty++;
      if (expNumP === valNumP || (expNumP !== null && valNumP !== null && Math.abs(expNumP - valNumP) < 1e-6)) {
        okDirty++;
      } else {
        failsDirty.push(`[p][${k}] expected ${expNumP}, got ${valNumP}`);
      }
    });
    
    const b01240_c = dom.window.eval('V.c["B01.240"]');
    if (typeof b01240_c === 'number') {
      failsDirty.push(`B01.240 c phai la null nhung lai ra ${b01240_c}`);
    }
    
    console.log(`Excel ban: ${okDirty}/${totalDirty} KHOP`);
    if (failsDirty.length > 0) {
      console.log('Cac chi tieu ban bi sai:');
      failsDirty.forEach(f => console.log('  - ' + f));
      process.exit(1);
    }
  } else {
    console.log('Khong tim thay fixture dirty');
  }

  // Khôi phục lại V.c và V.p từ fixture chi so.json cho khối F chạy
  const expectedChiSo = JSON.parse(fs.readFileSync('03 tham chieu/fixture chi so.json', 'utf8'));
  dom.window.eval('V.c = ' + JSON.stringify(expectedChiSo.c) + '; V.p = ' + JSON.stringify(expectedChiSo.p) + ';');


  /* ---- F. Kiem tra req va N/A ---- */
  line();
  const runRatios = () => {
    return JSON.parse(dom.window.eval(`
      (function() {
        const results = {};
        const g = ctx('c');
        const ck = (r, g) => !r.req || r.req.every(k => isFinite(g.v(k)));
        RATIOS.forEach(r => {
          let val = null;
          try { val = ck(r, g) ? r.c(g) : null; } catch(e) {}
          results[r.n] = !isFinite(val) ? null : val;
        });
        return JSON.stringify(results);
      })()
    `));
  };
  
  let naOk = 0;
  
  let r1 = runRatios();
  if (r1['ROE'] !== null && r1['ROA'] !== null) naOk++;
  else console.log('LOI: Fixture day du nhung bi N/A oan cho ROE, ROA');

  let backup_B0260 = dom.window.eval('({ c: V.c["B02.60"], p: V.p["B02.60"] })');
  dom.window.eval('delete V.c["B02.60"]; delete V.p["B02.60"];');
  let r2 = runRatios();
  if (r2['ROE'] === null && r2['ROA'] === null) naOk++;
  else console.log('LOI: Xoa B02.60 ma ROE/ROA khong null');
  dom.window.eval(`V.c["B02.60"] = ${backup_B0260.c}; V.p["B02.60"] = ${backup_B0260.p};`);
  
  let backup_B01140 = dom.window.eval('({ c: V.c["B01.140"], p: V.p["B01.140"] })');
  dom.window.eval('delete V.c["B01.140"]; delete V.p["B01.140"];');
  let r3 = runRatios();
  if (r3['Vòng quay hàng tồn kho'] === null && r3['Hệ số thanh toán nhanh'] !== null && Math.abs(r3['Hệ số thanh toán nhanh'] - r3['Hệ số thanh toán hiện hành']) < 1e-6) naOk++;
  else console.log('LOI: Xoa B01.140 khong dung spec');
  dom.window.eval(`V.c["B01.140"] = ${backup_B01140.c}; V.p["B01.140"] = ${backup_B01140.p};`);
  
  let backup_B0223 = dom.window.eval('({ c: V.c["B02.23"], p: V.p["B02.23"] })');
  dom.window.eval('delete V.c["B02.23"]; delete V.p["B02.23"];');
  let r4 = runRatios();
  if (r4['Biên lợi nhuận hoạt động'] !== null) naOk++;
  else console.log('LOI: Xoa B02.23 bi N/A oan cho Bien LN hoat dong');
  dom.window.eval(`V.c["B02.23"] = ${backup_B0223.c}; V.p["B02.23"] = ${backup_B0223.p};`);
  

  console.log(`Kiem N/A: ${naOk}/4 OK`);
  if (naOk !== 4) process.exit(1);

  /* ---- F2. Kiem Render N/A ---- */
  
  dom.window.eval('V.c = JSON.parse(' + JSON.stringify(JSON.stringify(expectedChiSo.c)) + '); V.p = JSON.parse(' + JSON.stringify(JSON.stringify(expectedChiSo.p)) + ');');
  dom.window.eval(`
    delete V.c["B03GT.20"]; delete V.p["B03GT.20"];
    delete V.c["B03GT.02"]; delete V.p["B03GT.02"];
    delete V.c["B02.60"]; delete V.p["B02.60"];
    
    document.getElementById("tab-result").innerHTML = "";
    render();
  `);

  const htmlLen = dom.window.document.getElementById("tab-result").innerHTML.length;
  // Test xem co sinh ra html hay bi crash giua chung (neu crash se khong co the hoac chieu dai ngan)
  if (htmlLen < 100 || dom.window.errs && dom.window.errs.length > 0) {
      console.log("Render thieu ma: FAILED (crash hoac html = 0)");
      process.exit(1);
  }
  console.log("Render thieu ma: OK");


  /* ---- G. Loi runtime ---- */

  const realErrs = errs.filter(e => !/scrollTo|Not implemented/.test(e));
  line();
  console.log('Loi runtime     :', realErrs.length ? realErrs : 'khong co');

  /* ---- KET LUAN ---- */
  line();
  const pass = wrong.length === 0 && ok / total >= 0.95 && realErrs.length === 0
    && !(nCanvas > 0 && nChart === 0);
  console.log(pass ? 'KET QUA: DAT' : 'KET QUA: CHUA DAT');
  if (!pass) {
    if (wrong.length) console.log('  - Con', wrong.length, 'gia tri sai. Day la dieu kien chan.');
    if (ok / total < 0.95) console.log('  - Ty le dung duoi 95%.');
    if (nCanvas > 0 && nChart === 0) console.log('  - Bieu do khong duoc khoi tao.');
    if (realErrs.length) console.log('  - Co loi runtime.');
  }
  console.log();
  process.exit(pass ? 0 : 1);
})();
