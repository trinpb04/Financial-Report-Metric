import fs from 'fs';
const { createRequire } = await import('module');
const req = createRequire(import.meta.url);
const pdfjs = req('pdfjs-dist/legacy/build/pdf.js');
const data = new Uint8Array(fs.readFileSync('src.pdf'));
const pdf = await pdfjs.getDocument({data, useSystemFonts:true}).promise;
const pages = [];
for(let p=1;p<=pdf.numPages;p++){
  const tc = await (await pdf.getPage(p)).getTextContent();
  pages.push(tc.items.map(i=>({str:i.str, transform:i.transform, width:i.width, height:i.height})));
}
fs.writeFileSync('pdf fixture.json', JSON.stringify(pages));
console.log('Da luu', pages.length, 'trang,', pages.reduce((a,b)=>a+b.length,0), 'text item');
