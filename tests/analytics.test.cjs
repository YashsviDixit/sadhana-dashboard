const assert=require('node:assert/strict');
const {create}=require('../dist/analytics.js');
let now=0,events=[];const a=create({now:()=>now,send:(event,props)=>events.push({event,...props})});
a.context({view:'overview',axis:'reporting',display:'matrix',has_data:false,source_method:'none'});
a.context({view:'overview',axis:'reporting',display:'matrix',has_data:false,source_method:'none'});
assert.equal(events.filter(e=>e.event==='view_open').length,1);
a.track('not_an_event',{name:'Private person'});
a.track('app_error',{error_code:'javascript_error',message:'Private person',url:'https://private.example',access_token:'secret',count:NaN,build_id:'abc123',sections:'score,reading'});
assert.deepEqual(events.at(-1),{event:'app_error',view:'overview',axis:'reporting',display:'matrix',has_data:false,source_method:'none',error_code:'javascript_error',build_id:'abc123',sections:'score,reading'});
a.surface({surface:'overview',view:'overview'});now=10000;a.flush();assert.equal(events.at(-1).active_ms,10000);
now=20000;a.surface({surface:'student',view:'overview'});assert.equal(events.at(-1).active_ms,10000);
now=25000;a.visibility(false);assert.equal(events.at(-1).active_ms,5000);
now=120000;a.visibility(true);now=125000;a.flush();assert.notEqual(events.at(-1).active_ms,100000);
a.activity();now=130000;a.flush();assert.equal(events.at(-1).active_ms,5000);
now=250000;a.flush();assert.equal(events.at(-1).active_ms,55000);const len=events.length;now=260000;a.flush();assert.equal(events.length,len);
a.activity();now=265000;a.focus(false);assert.equal(events.at(-1).active_ms,5000);now=270000;a.focus(true);now=275000;a.flush();assert.equal(events.at(-1).active_ms,5000);
const flow=a.startFlow({method:'undecided',operation:'initial'});flow.step('method','succeeded',{method:'local'});flow.read({row_count:10});flow.commit({review_required:false});flow.commit({});flow.end('failed');assert.equal(events.filter(e=>e.event==='data_ready').length,1);assert.equal(events.filter(e=>e.event==='source_flow_end').length,1);assert.equal(events.find(e=>e.event==='data_ready').method,'local');
const before=events.length;a.stop();a.track('app_open');assert.equal(events.length,before);
const off=create({enabled:false,send:()=>{throw Error('disabled');}});off.context({view:'overview'});off.startFlow({method:'local'}).commit({});
const broken=create({send:()=>{throw Error('delivery failure');}});assert.doesNotThrow(()=>broken.startFlow({method:'local'}).commit({}));
const clean=a.clean({value:'A student',field:'a person',sections:'score,private',count:-1,duration_ms:Infinity,foo:'bar'});assert.deepEqual(clean,{});
// No data-source change should invent navigation.
let views=[];const v=create({send:(event,p)=>views.push(event)});v.context({view:'overview',axis:'reporting',display:'matrix',has_data:false});v.context({view:'overview',axis:'reporting',display:'matrix',has_data:true});assert.equal(views.filter(e=>e==='view_open').length,1);
let extNow=0,extEvents=[];const ext=create({now:()=>extNow,send:(e,p)=>extEvents.push({e,...p})});ext.surface({surface:'sources'});const ef=ext.startFlow({method:'google'});extNow=1000;ef.step('picker','started');extNow=30000;ext.flush();assert.equal(extEvents.filter(x=>x.e==='view_active_time').reduce((n,x)=>n+x.active_ms,0),1000);ef.step('picker','succeeded');ext.activity();extNow=32000;ext.flush();assert.equal(extEvents.at(-1).active_ms,2000);
// Production guard must reject dev/offline/unrelated pages even with a configured stream.
const vm=require('node:vm'),fs=require('node:fs'),source=fs.readFileSync(require.resolve('../dist/analytics.js'),'utf8');
for(const location of [{protocol:'file:',hostname:'',pathname:'/index.html',search:''},{protocol:'http:',hostname:'localhost',pathname:'/sadhana-dashboard/',search:''},{protocol:'http:',hostname:'127.0.0.1',pathname:'/sadhana-dashboard/',search:''},{protocol:'https:',hostname:'yashsvidixit.github.io',pathname:'/another-project/',search:''},{protocol:'https:',hostname:'example.com',pathname:'/sadhana-dashboard/',search:''}]){
 const window={location,SadhanaAnalyticsConfig:{measurementId:'G-TEST',enhancedMeasurementDisabled:true},localStorage:{getItem:()=>null}};vm.runInNewContext(source,{window,URLSearchParams,performance:{now:()=>0}});assert.ok(window.SadhanaAnalytics);assert.equal(window.dataLayer,undefined);
}
const path=require('node:path'),html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),release=fs.readFileSync(path.join(__dirname,'../scripts/package_release.py'),'utf8');for(const match of html.matchAll(/<script src="([^"]+)"/g))assert.ok(release.includes("'dist/"+match[1]+"'"),'release includes '+match[1]);
console.log('Usage event schema, deduplication, timing, flow outcomes and failure isolation passed.');
