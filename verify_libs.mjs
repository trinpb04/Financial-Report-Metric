
import fs from 'fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync('index.html', 'utf8');
if (html.includes('cdnjs') || html.includes('jsdelivr')) {
  console.log("LOI: index.html van con chua 'cdnjs' hoac 'jsdelivr'");
  process.exit(1);
}

const libs = ['lib/xlsx.full.min.js', 'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/chart.umd.min.js'];
for (const lib of libs) {
  if (!fs.existsSync(lib)) {
    console.log(`LOI: Thieu file ${lib}`);
    process.exit(1);
  }
  const stat = fs.statSync(lib);
  if (stat.size < 50000) {
    console.log(`LOI: File ${lib} dung luong bat thuong (< 50KB)`);
    process.exit(1);
  }
}

const dom = new JSDOM(html, {
  url: "file://" + process.cwd() + "/index.html",
  resources: "usable",
  runScripts: "dangerously"
});

setTimeout(() => {
  let ok = true;
  if (!dom.window.XLSX) { console.log('LOI: XLSX chua nap'); ok = false; }
  if (!dom.window.pdfjsLib) { console.log('LOI: pdfjsLib chua nap'); ok = false; }
  if (!dom.window.Chart) { console.log('LOI: Chart chua nap'); ok = false; }
  
  if (ok) {
    console.log('Local libs: OK');
    process.exit(0);
  } else {
    process.exit(1);
  }
}, 2000);
