import { chromium } from 'playwright';
const [url, prefix, widths='1440,390,360', wait='3000'] = process.argv.slice(2);
const b = await chromium.launch();
for (const w of widths.split(',')) {
  const p = await b.newPage({ viewport: { width: +w, height: w>800?900:844 }, deviceScaleFactor: 1 });
  const errs=[]; p.on('pageerror', e=>errs.push('PAGEERR '+e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text())});
  p.on('response', r=>{ if(r.status()>=400) errs.push(r.status()+' '+r.url())});
  await p.goto(url, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(+wait);
  await p.screenshot({ path: `${prefix}-${w}-full.png`, fullPage: true });
  await p.screenshot({ path: `${prefix}-${w}.png` });
  console.log(w, await p.title(), errs.slice(0,10).join(' | '));
  await p.close();
}
await b.close();
