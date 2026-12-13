'use strict';
(function(){
  const usage=window.SadhanaAnalytics||{track(){}};
  const nav=document.createElement('button');nav.className='nav';nav.dataset.view='concerns';nav.setAttribute('aria-label','Consecutive concerns');nav.innerHTML='⚑ <span>Consecutive concerns</span>';document.querySelector('.nav[data-view="quality"]').before(nav);
  const controls=document.createElement('div');controls.id='concernControls';controls.className='concern-controls';
  controls.innerHTML='<label>At least <input id="concernDays" type="number" min="1" max="366" value="3" aria-label="Minimum consecutive concern days"> consecutive concern days</label><select id="concernScope" aria-label="Concern streak timing"><option value="any">Anywhere in selected period</option><option value="ongoing">Still ongoing at period end</option></select><p id="concernExplanation"></p>';
  document.querySelector('.toolbar').after(controls);
  for(const id of ['concernDays','concernScope'])$(id).addEventListener('change',()=>{if(!$(id).checkValidity())return;render();usage.track('control_change',id==='concernDays'?{control:'concern_minimum',minimum:+$(id).value}:{control:'concern_scope',scope:$(id).value});});
  const button=document.createElement('button');button.id='exportSummary';button.className='import-button secondary';button.textContent='Export report';$('importResponses').after(button);
  let printReport='';
  const dialog=document.createElement('dialog');dialog.id='exportDialog';dialog.setAttribute('aria-labelledby','exportTitle');
  dialog.innerHTML='<div class="dialog-top"><h2 id="exportTitle">Export report</h2><button class="close-button" data-close="exportDialog" aria-label="Close export">×</button></div><div class="method-content"><p>All listed devotees, lowest first in each ranking. Dashboard search and filters do not limit this report.</p><form id="exportForm"><div class="export-dates"><label>Start date<input id="exportStart" type="date" required></label><label>End date<input id="exportEnd" type="date" required></label></div><p>Default sections: Overall score, Chanting, Reading and Reporting.</p><details id="exportSections"><summary>Choose report sections</summary><fieldset><legend>Rankings to include</legend>'+Object.entries({score:'Overall score',rounds:'Chanting',reading:'Reading',reporting:'Reporting',hearing:'Hearing',wake:'Waking',sleep:'Sleeping'}).map(([key,label])=>'<label><input type="checkbox" name="ranking" value="'+key+'" '+(['score','reporting','rounds','reading'].includes(key)?'checked':'')+'> '+label+'</label>').join('')+'</fieldset></details><p>Scores follow the scoring methodology. Every selected day counts; missing or unreadable components earn zero credit. Readable components still earn their normal marks.</p><button class="import-button" type="submit">Preview report</button></form><p id="exportError" role="alert"></p><div id="exportResult" hidden><label for="exportText">Preview · you can select and copy this text</label><textarea id="exportText" readonly rows="16"></textarea><div class="setup-actions"><button id="copySummary" class="import-button">Copy for WhatsApp</button><button id="downloadSummary" class="text-button">Download text</button></div></div></div>';
  document.body.append(dialog);
  button.onclick=()=>{$('exportStart').value=$('startDate').value;$('exportEnd').value=$('endDate').value;$('exportResult').hidden=true;$('exportError').textContent='';dialog.showModal();};
  $('exportForm').addEventListener('input',()=>{$('exportResult').hidden=true;$('exportError').textContent='';});
  $('exportForm').onsubmit=event=>{
    event.preventDefault();const start=$('exportStart').value,end=$('exportEnd').value,selected=Array.from(dialog.querySelectorAll('[name="ranking"]:checked'),el=>el.value);
    const error=!E.date(start)||!E.date(end)||start>end?'Choose a valid start and end date.':!selected.length?'Choose at least one ranking.':!prepared.names.size?'Load your data first.':'';
    $('exportError').textContent=error;if(error){$('exportResult').hidden=true;usage.track('app_error',{entry_point:'report',error_code:!E.date(start)||!E.date(end)||start>end?'report_invalid_range':!selected.length?'report_no_sections':'report_no_data'});return;}
    const length=E.distance(end,start)+1;
    const lines=['SADHANA SUMMARY',fmtDate(start)+' – '+fmtDate(end)+' · '+length+' days','Lowest first. Average daily methodology marks across every selected date.','Duplicate submissions invalidate the entire practice date. Missing or unreadable components earn zero credit; readable components retain their marks. This is an export policy, not a claim that no practice occurred.',(workspace.prescriptions?'Matched personal targets apply across this period. Unresolved targets are shown as unavailable and are not ranked.':'Default targets: 16 rounds, 60 min reading/hearing; personal targets used where confirmed.')+' Waking and sleeping marks follow the methodology time bands.',''];
    const sections=[];
    for(const key of selected){
      const a=key;
      const label=dialog.querySelector('[value="'+key+'"]').parentElement.textContent.trim();
      const rows=E.exportRanking(prepared,end,length,targets,a);
      lines.push(label.toUpperCase()+(a==='reporting'?' · dates covered':' · average daily marks out of '+(a==='score'?100:20)));
      let rank=0;const tableRows=[];
      const groups=[{key:'own',title:'On their own',range:'Below 40',rows:[]},{key:'bhrose',title:'Prabhupada Bhrose',range:'40 to below 60',rows:[]},{key:'mercy',title:'Need mercy',range:'60 to below 80',rows:[]},{key:'good',title:'Good sadhaka',range:'80 and above',rows:[]},{key:'unranked',title:'Awaiting targets',range:'Not ranked',rows:[]}];
      for(const s of rows){
        const prefix=s.metric===null?'—':String(++rank);
        let displayed=s.metric===null?null:Math.round(s.metric*10)/10;
        // Keep a rounded value from appearing to cross its labeled score band.
        if(a==='score'&&s.metric!==null&&[40,60,80].some(boundary=>s.metric<boundary&&displayed>=boundary))displayed=s.metric;
        const metric=s.metric===null?'Target unavailable':a==='reporting'?percent(s.coverage):displayed+'/'+(a==='score'?100:20);
        const target=a==='rounds'||a==='reading'||a==='hearing'?(s.target[a]===null?'Unavailable':s.target[a]+(a==='rounds'?' rounds':' min')):'—';
        lines.push(prefix+'. '+s.name+' — '+metric+' · reported '+s.observed+'/'+length+(target!=='—'?' · target '+target:''));
        if(a==='score'){
          const group=groups.find(g=>g.key===(s.metric===null?'unranked':s.metric>=80?'good':s.metric>=60?'mercy':s.metric>=40?'bhrose':'own'));
          group.rows.push('<tr><td>'+prefix+'</td><td>'+esc(s.name)+'</td><td class="result">'+esc(metric)+'</td><td>'+s.observed+'/'+length+'</td></tr>');
        }else tableRows.push('<tr><td>'+prefix+'</td><td>'+esc(s.name)+'</td><td class="result">'+esc(metric)+'</td><td>'+s.observed+'/'+length+'</td><td>'+target+'</td></tr>');
      }
      const headings='<thead><tr><th>#</th><th>Devotee</th><th>'+(a==='score'?'Score / 100':a==='reporting'?'Dates covered':'Marks / 20')+'</th><th>Reported days</th>'+(a==='score'?'':'<th>Target</th>')+'</tr></thead>';
      const description=a==='reporting'?'Showing up, one day at a time.':a==='score'?'Every day is a fresh opportunity to deepen our practice.':({rounds:'Making time for the holy name.',reading:'Growing through daily reading.',hearing:'Making space to hear and reflect.',wake:'Welcoming the day with intention.',sleep:'A restful rhythm for steady practice.'})[a];
      const body=a==='score'?groups.filter(g=>g.rows.length).map(g=>'<div class="score-group score-'+g.key+'"><div class="group-heading"><h3>'+g.title+'</h3><span>'+g.range+' · '+g.rows.length+' '+(g.rows.length===1?'devotee':'devotees')+'</span></div><table class="overall-table">'+headings+'<tbody>'+g.rows.join('')+'</tbody></table></div>').join(''):'<table>'+headings+'<tbody>'+tableRows.join('')+'</tbody></table>';
      sections.push('<section><div class="section-heading"><span class="eyebrow">'+(a==='score'?'Our shared journey':'Daily rhythms')+'</span><h2>'+esc(label)+'</h2><p>'+description+'</p></div>'+body+'</section>');
      lines.push('');
    }
    printReport=window.SadhanaReportDocument({start,end,length,sections});
    $('exportText').value=lines.join('\n');$('exportResult').hidden=false;usage.track('report_preview',{sections:selected.join(','),range_days:length});
  };
  $('copySummary').onclick=async()=>{try{await navigator.clipboard.writeText($('exportText').value);usage.track('report_action',{action:'clipboard_succeeded',format:'text'});toast('Summary copied. Paste it into WhatsApp.');}catch(_){usage.track('report_action',{action:'clipboard_fallback',format:'text'});$('exportText').focus();$('exportText').select();toast('Select and copy the preview text to share it.');}};
  $('downloadSummary').onclick=()=>{const url=URL.createObjectURL(new Blob([$('exportText').value],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='sadhana-summary-'+$('exportStart').value+'-to-'+$('exportEnd').value+'.txt';a.click();usage.track('report_action',{action:'download_initiated',format:'text'});setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const pdfButton=document.createElement('button');pdfButton.id='exportPdf';pdfButton.className='import-button';pdfButton.textContent='PDF / Print report';$('copySummary').before(pdfButton);
  const exportActions=$('copySummary').parentElement;$('exportResult').prepend(exportActions);
  const pdfHint=document.createElement('p');pdfHint.textContent='PDF opens a formatted report in a new tab. Choose Print / Save as PDF there, then select Save as PDF in your browser’s print window.';exportActions.after(pdfHint);
  pdfButton.onclick=()=>{const report=window.open('','_blank');if(!report){usage.track('report_action',{action:'popup_blocked',format:'pdf'});toast('Allow pop-ups for this site to open the PDF report.');return;}report.opener=null;report.document.open();report.document.write(printReport);report.document.close();usage.track('report_action',{action:'tab_opened',format:'pdf'});report.document.getElementById('printReport').onclick=()=>{usage.track('report_action',{action:'print_requested',format:'pdf'});report.print();};};
  render();
})();
