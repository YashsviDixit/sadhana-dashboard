'use strict';
(function(root){
  // One small boundary keeps usage events independent from imported records.
  function create(options){
    const o=options||{},clock=o.now||(()=>performance.now()),send=o.send||(()=>{});
    const eventNames=new Set(['app_open','source_flow_start','source_step','source_read_complete','source_review','source_flow_end','data_ready','view_open','control_change','panel_open','panel_close','view_active_time','review_change','report_preview','report_action','support_action','app_error','clear_tab','history_select','help_topic']);
    const enums={
      view:['overview','reporting','quality','concerns','help'],axis:['reporting','rounds','reading','hearing','wake','sleep','score'],display:['matrix','table'],
      method:['local','google','undecided'],source_method:['local','google','none'],operation:['initial','replace','refresh','inspect','initial_load','replacement','review_existing'],
      status:['started','succeeded','failed','cancelled','aborted','opened','accepted'],outcome:['committed','cancelled','failed','superseded','incomplete'],
      surface:['overview','reporting','quality','concerns','help','sources','values','value','student','settings','method','export','support'],
      commit_mode:['auto_ready','auto_refresh','review_confirmed'],format:['pdf','text','clipboard'],
      control:['axis','display','filter','sort','date_range','date_preset','search','concern_minimum','concern_scope'],
      field:['rounds','reading','hearing','wake','sleep','targets','names','guide-start','guide-explore','guide-reporting','guide-practice','guide-quality','guide-sharing','guide-scores','guide-load','guide-read','guide-followup','guide-calendar','guide-controls','guide-dates','guide-score','guide-questions','guide-reference'],
      result_state:['empty','nonempty','outside_range','no_data'],scope:['any','ongoing'],
      stage:['method','dependencies','auth','picker','read','review','commit','responses','prescriptions','inspect','unresolved','google_init','picker_init','auth_init'],step:['method','dependencies','auth','picker','read','review','commit','responses','prescriptions','google_init','picker_init','auth_init'],
      action:['opened','accepted','cancelled','assign','remove','undo','applied','reset','target_confirmed','target_reset','clipboard_succeeded','clipboard_fallback','download_initiated','tab_opened','popup_blocked','print_requested','email_prepared','mail_app_requested','corrected','cleared','selected','changed','edited','confirmed','copied','copy_failed','previewed','match_commit','target_commit','value_apply','value_remove','disconnect','clear'],
      value:['active','empty','problem','improvement','question','all','steady','middle','low','gap','never','practice','quality','name','meets','trend','coverage','matrix','table','reporting','rounds','reading','hearing','wake','sleep','score','any','ongoing'],
      entry_point:['header','empty_state','refresh','review','local','google','name','calendar','quality','sidebar','guide','card','button','setup','start','load','inspect','values','existing','history','roster','report','summary_card','overview','reporting','quality','concerns','help','retry','import'],
      error_code:['unknown','javascript_error','promise_rejection','invalid_date_range','invalid_range','export_validation','roster_too_large','roster_import','roster_invalid','local_read','file_missing','file_too_large','file_invalid','read_failed','network','timeout','access_denied','not_found','authorization_expired','authorization_incomplete','popup_incomplete','scope_rejected','not_ready','identity_load','picker_load','unsupported_protocol','picker_failed','invalid_selection','same_sheet','wrong_approval_pair','target_invalid','value_invalid','clipboard_failed','popup_blocked','aborted','http_401','http_403','http_404','http_429','http_error','server_error','missing_file','empty_source','file_parse','picker_init','auth_init','auth_popup','auth_incomplete','scope_mismatch','auth_request','picker_selection','picker_duplicate','google_read','local_read_failed','picker_error','roster_import_failed','report_invalid_range','report_no_sections','report_no_data','file_read','popup_closed','auth_response','sheet_config','auth_popup','auth_request','auth_init','picker_init','scope_mismatch','value_invalid']
    };
    const numbers=new Set(['duration_ms','active_ms','visible_ms','range_days','count','row_count','name_count','pending_names','pending_targets','changed_matches','changed_targets','minimum','selected_count','attempt','line','column']);
    const bools=new Set(['has_data','review_required','apply_identical','retained_existing_data','same_response_source','same_prescription_source']);
    let context={},lastView='',surface=null,last=clock(),lastInput=last,visible=true,focused=true,pending=0,externalOwner=null,enabled=o.enabled!==false;
    function clean(input){const out={};for(const [key,v]of Object.entries(input||{})){
      if(enums[key]?.includes(v))out[key]=v;
      else if(numbers.has(key)&&Number.isFinite(v)&&v>=0)out[key]=Math.min(Math.round(v),key==='duration_ms'?86400000:100000000);
      else if(bools.has(key)&&typeof v==='boolean')out[key]=v;
      else if(key==='build_id'&&typeof v==='string'&&/^[a-zA-Z0-9._-]{1,64}$/.test(v))out[key]=v;
      else if(key==='sections'&&typeof v==='string'){const a=v.split(',');if(a.length<=7&&a.every(x=>enums.axis.includes(x)))out[key]=a.join(',');}
    }return out;}
    function track(event,props){if(!enabled||!eventNames.has(event))return;try{send(event,clean({...context,...props}));}catch(_){} }
    function advance(){const now=clock();if(surface&&visible&&focused&&!externalOwner)pending+=Math.max(0,Math.min(now,lastInput+60000)-last);last=now;}
    function flush(){advance();if(pending>=1&&surface){track('view_active_time',{...surface,active_ms:pending});pending=0;}}
    function setSurface(next){const nextClean=next?clean(next):null;if(JSON.stringify(nextClean)===JSON.stringify(surface))return;flush();surface=nextClean;last=clock();}
    function setContext(next){const c=clean(next);const key=JSON.stringify([c.view,c.axis,c.display]);context={...context,...c};if(c.view&&lastView!==key){lastView=key;track('view_open');} }
    function startFlow(props){const started=clock();let ended=false,current=clean(props);track('source_flow_start',current);
      function merge(p){current={...current,...clean(p)};return {...current,duration_ms:Math.max(0,clock()-started)};}
      const handle={step(step,status,p){if(ended)return;if(['auth','picker'].includes(step)){flush();if(status==='started')externalOwner=handle;else if(externalOwner===handle)externalOwner=null;last=clock();}track('source_step',{...merge(p),step,status});},read(p){if(!ended)track('source_read_complete',merge(p));},commit(p){if(ended)return;track('data_ready',merge(p));handle.end('committed',p);},end(outcome,p){if(ended)return;if(externalOwner===handle){flush();externalOwner=null;last=clock();}ended=true;track('source_flow_end',{...merge(p),outcome});}};return handle;
    }
    return {track,context:setContext,startFlow,surface:setSurface,flush,
      activity(){advance();lastInput=clock();},visibility(v){flush();visible=!!v;last=clock();},focus(v){flush();focused=!!v;last=clock();},stop(){flush();enabled=false;},clean};
  }
  if(typeof module==='object'&&module.exports){module.exports={create};return;}
  const config=root.SadhanaAnalyticsConfig||{},loc=root.location;
  let disabled=false;try{const p=new URLSearchParams(loc.search);if(p.get('analytics')==='off')root.localStorage.setItem('sadhana_usage_disabled','1');else if(p.get('analytics')==='on')root.localStorage.removeItem('sadhana_usage_disabled');disabled=root.localStorage.getItem('sadhana_usage_disabled')==='1';}catch(_){disabled=new URLSearchParams(loc.search).get('analytics')==='off';}
  const enabled=config.enhancedMeasurementDisabled===true&&!disabled&&loc.protocol==='https:'&&loc.hostname==='yashsvidixit.github.io'&&/^\/sadhana-dashboard\/(?:index\.html)?$/.test(loc.pathname)&&/^G-[A-Z0-9]+$/.test(config.measurementId||'');
  const tracker=create({enabled,send:(event,props)=>root.gtag('event',event,{...props,send_to:config.measurementId,...(debug?{debug_mode:true}:{})})});root.SadhanaAnalytics=tracker;
  if(!enabled)return;
  let loaded=false;root.dataLayer=root.dataLayer||[];root.gtag=function(){if(loaded||root.dataLayer.length<500)root.dataLayer.push(arguments);};
  const build=typeof config.buildId==='string'?config.buildId:'development';
  // Use a constant page address: query strings, source links and report content are not analytics inputs.
  const page='https://yashsvidixit.github.io/sadhana-dashboard/';
  const debug=new URLSearchParams(loc.search).get('analytics')==='debug';
  // Set global parameters before initialization; unified Google tags may initialize their destination before config commands.
  root.gtag('set',{...(debug?{debug_mode:true}:{}),send_page_view:false,page_location:page,page_title:'Sadhana dashboard',page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false});
  root.gtag('js',new Date());root.gtag('config',config.measurementId);
  root.gtag('event','page_view',{send_to:config.measurementId,...(debug?{debug_mode:true}:{}),page_location:page,page_title:'Sadhana dashboard',page_referrer:''});
  tracker.context({build_id:build});tracker.track('app_open');
  const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+config.measurementId;script.onload=()=>{loaded=true;};script.onerror=()=>{tracker.stop();root.dataLayer.length=0;};document.head.append(script);
  let base={},openPanel=null,panelStack=[];
  const originalContext=tracker.context;tracker.context=function(c){originalContext({...c,build_id:build});base={view:c.view,axis:c.axis,display:c.display,has_data:c.has_data,source_method:c.source_method};updateSurface();};
  const dialogs={sourcesDialog:'sources',valuesDialog:'values',valueDialog:'value',studentDialog:'student',settingsDialog:'settings',methodDialog:'method',exportDialog:'export',supportDialog:'support'};
  function updateSurface(records=[]){panelStack=panelStack.filter(d=>d.isConnected&&d.open);for(const record of records){const d=record.target;if(d.open&&dialogs[d.id]){panelStack=panelStack.filter(x=>x!==d);panelStack.push(d);}}for(const d of document.querySelectorAll('dialog[open]'))if(dialogs[d.id]&&!panelStack.includes(d))panelStack.push(d);const open=panelStack.at(-1),panel=open?dialogs[open.id]:null;
    if(panel!==openPanel){if(openPanel)tracker.track('panel_close',{surface:openPanel});if(panel)tracker.track('panel_open',{surface:panel});openPanel=panel;}
    tracker.surface({...base,surface:panel||base.view||'overview'});
  }
  new MutationObserver(updateSurface).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  for(const name of ['pointerdown','pointermove','keydown','touchstart','scroll'])document.addEventListener(name,()=>tracker.activity(),{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>tracker.visibility(!document.hidden));root.addEventListener('focus',()=>tracker.focus(true));root.addEventListener('blur',()=>tracker.focus(false));
  tracker.visibility(!document.hidden);tracker.focus(document.hasFocus());
  root.setInterval(()=>tracker.flush(),30000);root.addEventListener('pagehide',()=>tracker.visibility(false));root.addEventListener('pageshow',()=>{tracker.visibility(!document.hidden);tracker.focus(document.hasFocus());});
  root.addEventListener('error',()=>tracker.track('app_error',{error_code:'javascript_error'}));root.addEventListener('unhandledrejection',()=>tracker.track('app_error',{error_code:'promise_rejection'}));
})(typeof window==='object'?window:globalThis);
