import fs from 'fs';
const { createRequire } = await import('module');
const req = createRequire(import.meta.url);
const pdfjs = req('pdfjs-dist/legacy/build/pdf.js');
const E = req('./extractor2.js');

const B01 = new Set(['100','110','120','130','131','137','140','149','150','200','210','220','240','250','270','300','310','311','312','320','330','338','400','411','421']);
const B02 = new Set(['01','02','10','11','20','21','22','23','25','26','30','40','50','51','52','60']);
const B03 = new Set(['01','02','06','08','20','21','30','40','50']);
const deacc = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toUpperCase().replace(/[^A-Z0-9]/g,'');

const data = new Uint8Array(fs.readFileSync('src.pdf'));
const pdf = await pdfjs.getDocument({data, useSystemFonts:true}).promise;
const V = {c:{},p:{}};
let curSt = null;

for(let p=1;p<=pdf.numPages;p++){
  const page = await pdf.getPage(p);
  const tc = await page.getTextContent();
  const tokens = tc.items.map(i=>({s:i.str, x:i.transform[4], y:i.transform[5], w:i.width, h:i.height||Math.abs(i.transform[3])||10}));
  const {rows} = E.buildRows(tokens);

  // xac dinh loai bao cao tu text trang
  const txt = deacc(tokens.map(t=>t.s).join(' '));
  if(/BANGCANDOIKETOAN/.test(txt)) curSt='B01';
  else if(/KETQUAHOATDONGKINHDOANH/.test(txt)) curSt='B02';
  else if(/LUUCHUYENTIENTE/.test(txt)) curSt='B03GT';
  const set = curSt==='B01'?B01 : curSt==='B02'?B02 : B03;

  const cols = E.detectColumns(rows, set);
  if(!cols){ console.log(`trang ${p}: khong xac dinh duoc cot`); continue; }
  console.log(`trang ${p}: ${curSt} | cot ma x=${cols.codeX.toFixed(0)} | ${cols.columns.length} cot gia tri tai x=${cols.columns.map(c=>c.toFixed(0)).join(', ')}`);
  const recs = E.extractPage(rows, cols, set, curSt);
  recs.forEach(r=>{
    const k = curSt+'.'+r.code;
    if(V.c[k]===undefined && r.vals[0]!=null) V.c[k]=r.vals[0];
    if(V.p[k]===undefined && r.vals[1]!=null) V.p[k]=r.vals[1];
  });
}

const TRUTH = {
 'B01.100':[1250430221500,1080115900200],'B01.110':[180220100000,160007400000],
 'B01.120':[40000000000,30000000000],'B01.130':[420550000000,340220000000],
 'B01.131':[390100000000,310400000000],'B01.140':[560660121500,480888500200],
 'B01.150':[49000000000,39000000000],'B01.200':[980100000000,900050000000],
 'B01.220':[760000000000,720000000000],'B01.240':[60100000000,38050000000],
 'B01.250':[40000000000,35000000000],'B01.270':[2230530221500,1980165900200],
 'B01.300':[1310000000000,1140000000000],'B01.310':[980000000000,850000000000],
 'B01.311':[340000000000,310000000000],'B01.312':[60000000000,55000000000],
 'B01.320':[480000000000,400000000000],'B01.330':[330000000000,290000000000],
 'B01.338':[300000000000,265000000000],'B01.400':[920530221500,840165900200],
 'B01.411':[600000000000,600000000000],'B01.421':[260530221500,195165900200],
 'B01.137':[-12400000000,-8100000000],'B01.149':[-15000000000,-9500000000],
 'B02.10':[2450000000000,2180000000000],'B02.11':[1880000000000,1640000000000],
 'B02.20':[570000000000,540000000000],'B02.21':[22000000000,18000000000],
 'B02.22':[98000000000,84000000000],'B02.23':[92000000000,78000000000],
 'B02.25':[180000000000,162000000000],'B02.26':[150000000000,138000000000],
 'B02.30':[164000000000,174000000000],'B02.40':[6000000000,4000000000],
 'B02.50':[170000000000,178000000000],'B02.51':[34000000000,35600000000],
 'B02.60':[136000000000,142400000000],
 'B03GT.02':[105000000000,96000000000],'B03GT.20':[148000000000,186000000000],
 'B03GT.30':[-142000000000,-118000000000],'B03GT.40':[22000000000,-40000000000],
};
let ok=0,wrong=[],miss=[];
for(const [k,[c,pp]] of Object.entries(TRUTH)){
  if(V.c[k]===undefined){miss.push(k);continue;}
  if(V.c[k]===c && V.p[k]===pp) ok++; else wrong.push(`${k} doc=${V.c[k]}/${V.p[k]} dung=${c}/${pp}`);
}
console.log('\n================ KET QUA v2 ================');
console.log('DUNG :', ok, '/', Object.keys(TRUTH).length, `(${(ok/Object.keys(TRUTH).length*100).toFixed(0)}%)`);
console.log('SAI  :', wrong.length); wrong.forEach(w=>console.log('   ',w));
console.log('THIEU:', miss.length, miss.join(' '));
