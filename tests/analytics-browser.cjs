const {chromium,executable}=require('./browser-setup.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),base='https://yashsvidixit.github.io/sadhana-dashboard/';
(async()=>{
 const browser=await chromium.launch({executablePath:executable,headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1400,height:1000}}),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='www.googletagmanager.com'){external.push(u.href);return route.fulfill({contentType:'application/javascript',body:'/* mock collection; never contacts Google */'});}
  if(u.hostname!=='yashsvidixit.github.io'){external.push(u.href);return route.abort();}
  const name=u.pathname.slice('/sadhana-dashboard/'.length)||'index.html';
  if(name==='analytics-config.js')return route.fulfill({contentType:'application/javascript',body:"window.SadhanaAnalyticsConfig={measurementId:'G-FICTIONAL123',enhancedMeasurementDisabled:true,buildId:'test-revision'};"});
  const file=path.resolve(root,name);if(!file.startsWith(root+path.sep))return route.abort();
  return route.fulfill({contentType:name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html',body:fs.readFileSync(file)});
 });
 const events=()=>page.evaluate(()=>dataLayer.filter(x=>x[0]==='event').map(x=>({event:x[1],...x[2]})));
 await page.goto(base+'?private=person@example.com');
 assert.equal((await events()).filter(x=>x.event==='page_view').length,1);
 assert.equal((await events()).filter(x=>x.event==='view_open').length,1);
 assert.equal(external.length,1);assert.equal(await page.evaluate(()=>dataLayer[0][0]),'set');assert.equal(await page.evaluate(()=>dataLayer[0][1].send_page_view),false);assert.equal(await page.evaluate(()=>dataLayer[0][1].page_location),base);
 const response={name:'sensitive-file.csv',mimeType:'text/csv',buffer:Buffer.from('Timestamp,DATE,NAME,Today chanted round,Today total reading time,Today total hearing time,Sleeping Time,Today\'s Wake-Up Time\n2026-10-02,2026-10-01,Private Fictional Person,16,00:30:00,01:00:00,2100,0500\n')};
 await require('./load-files.cjs')(page,response);
 let ev=await events();assert.equal(ev.filter(x=>x.event==='data_ready').length,1);assert.equal(ev.find(x=>x.event==='source_flow_end').outcome,'committed');
 assert.equal(ev.find(x=>x.event==='data_ready').method,'local');
 await page.locator('#startDate').fill('2026-10-01');await page.locator('#startDate').dispatchEvent('change');await page.locator('#endDate').fill('2026-10-01');await page.locator('#endDate').dispatchEvent('change');
 const beforeViews=(await events()).filter(x=>x.event==='view_open').length;
 await page.locator('#search').fill('Private');await page.waitForTimeout(650);assert.equal((await events()).filter(x=>x.event==='view_open').length,beforeViews);
 await page.locator('[data-person]').first().click();await page.waitForFunction(()=>dataLayer.some(x=>x[1]==='panel_open'&&x[2].surface==='student'));
 assert.equal((await events()).filter(x=>x.event==='history_select').length,1);
 await page.locator('#targetForm button[type=submit]').click();assert.equal((await events()).filter(x=>x.event==='history_select').length,1);
 assert.equal((await events()).filter(x=>x.event==='panel_open'&&x.surface==='student').length,1);
 await page.keyboard.press('Escape');
 await page.locator('#exportSummary').click();await page.locator('#exportForm button[type=submit]').click();
 ev=await events();assert.equal(ev.filter(x=>x.event==='report_preview').length,1);assert.match(ev.find(x=>x.event==='report_preview').sections,/score/);
 await page.locator('[data-close=exportDialog]').click();
 await page.locator('#importResponses').click();await page.locator('[data-close=sourcesDialog]').click();
 await page.waitForFunction(()=>dataLayer.some(x=>x[1]==='source_flow_end'&&x[2].outcome==='cancelled'));ev=await events();assert.equal(ev.filter(x=>x.event==='source_flow_end'&&x.outcome==='cancelled').length,1);
 const payload=JSON.stringify(ev);for(const privateText of ['Private Fictional Person','person@example.com','sensitive-file','fictional-targets','access_token'])assert.equal(payload.includes(privateText),false,privateText);
 await page.evaluate(()=>{for(let i=0;i<550;i++)SadhanaAnalytics.track('control_change',{control:'sort',value:'name'});});assert.ok((await events()).filter(x=>x.event==='control_change'&&x.control==='sort').length>=550);
 assert.deepEqual(errors,[]);
 await page.goto(base+'?analytics=off');assert.equal(await page.evaluate(()=>typeof dataLayer),'undefined');
 const count=external.length;await page.reload();assert.equal(external.length,count);assert.equal(await page.evaluate(()=>typeof dataLayer),'undefined');
 // Local and unrelated paths cannot initialize telemetry even with a configured ID.
 await page.goto(base+'?analytics=on');assert.equal(external.length,count+1);
 // An unavailable collection script must not prevent imports or navigation.
 await page.route('https://www.googletagmanager.com/**',route=>route.abort());
 await page.goto(base);await page.waitForTimeout(100);await require('./load-files.cjs')(page,response);
 assert.equal(await page.evaluate(()=>data.rows.length),1);await page.locator('[data-view=quality]').click();assert.equal(await page.locator('#pageTitle').innerText(),'Make the data trustworthy.');
 await page.close();
 console.log('Hosted usage events, accepted loads, view/history deduplication, export stages, payload boundaries and browser opt-out passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
