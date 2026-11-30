export const reportCss = String.raw`
:root{--bg:#f6f7f9;--fg:#14171c;--muted:#5b6472;--card:#fff;--line:#d9dee6;--accent:#1f5fd1;--crit:#a1111f;--high:#c2410c;--med:#8a5a00;--low:#1d6b3c;--info:#44506a;--ok:#1d6b3c;--chip:#eef1f6}
:root[data-theme=dark]{--bg:#0f1318;--fg:#e8ecf2;--muted:#9aa5b5;--card:#171c24;--line:#2a313c;--accent:#7aa7ff;--crit:#ff8a93;--high:#ffb27a;--med:#f0c869;--low:#7fd6a0;--info:#a7b4cc;--ok:#7fd6a0;--chip:#222a35}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
header.top{position:sticky;top:0;z-index:5;background:var(--card);border-bottom:1px solid var(--line);padding:10px 20px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
header.top h1{font-size:17px;margin:0}nav a{color:var(--accent);margin-right:12px;text-decoration:none;font-size:14px}
main{max-width:1180px;margin:0 auto;padding:20px}section{margin:0 0 28px}h2{font-size:20px;margin:0 0 12px}h3{font-size:16px;margin:12px 0 6px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}.stat b{display:block;font-size:24px}.stat span{color:var(--muted);font-size:13px}
.status{font-size:20px;font-weight:700;padding:10px 14px;border-radius:8px;border:2px solid var(--line)}
.s-crit{color:var(--crit);border-color:var(--crit)}.s-act{color:var(--high);border-color:var(--high)}.s-minor{color:var(--med);border-color:var(--med)}.s-ok{color:var(--ok);border-color:var(--ok)}.s-ins{color:var(--info);border-color:var(--info)}
.chip{display:inline-block;background:var(--chip);border-radius:999px;padding:1px 9px;font-size:12px;margin:0 4px 4px 0}
.sev-critical{color:var(--crit)}.sev-high{color:var(--high)}.sev-medium{color:var(--med)}.sev-low{color:var(--low)}.sev-informational{color:var(--info)}
.bar{height:8px;background:var(--chip);border-radius:6px;overflow:hidden}.bar i{display:block;height:100%;background:var(--accent)}
.controls{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}input,select,button{font:inherit;color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:6px;padding:5px 8px}button{cursor:pointer}
details.f{border:1px solid var(--line);border-radius:8px;margin:8px 0;background:var(--card)}details.f>summary{cursor:pointer;padding:9px 12px;font-weight:600}details.f .body{padding:4px 14px 12px}
dl{display:grid;grid-template-columns:170px 1fr;gap:4px 12px;margin:0}dt{color:var(--muted)}dd{margin:0;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--chip);padding:8px;border-radius:6px;font-size:13px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid var(--line);padding:5px 8px;text-align:left;font-size:13px;vertical-align:top}.muted{color:var(--muted)}.hidden{display:none}
a{color:var(--accent)}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media(max-width:700px){dl{grid-template-columns:1fr}}
@media print{header.top .controls,nav,button,.controls{display:none}body{background:#fff;color:#000}details.f{break-inside:avoid}details.f[open]>summary~*{display:block}}
`;

export const reportJs = String.raw`
(function(){
var data=JSON.parse(document.getElementById('qg-data').textContent);
function el(tag,attrs,kids){var e=document.createElement(tag);if(attrs){for(var k in attrs){if(k==='text')e.textContent=attrs[k];else if(k==='class')e.className=attrs[k];else e.setAttribute(k,attrs[k]);}}
(kids||[]).forEach(function(c){if(c==null)return;e.appendChild(typeof c==='string'?document.createTextNode(c):c);});return e;}
function chip(t,cls){return el('span',{class:'chip '+(cls||''),text:String(t)});}
function loc(f){return f.location?f.location.file+(f.location.line?':'+f.location.line:''):'n/a';}
function list(items){return el('ul',null,(items||[]).map(function(i){return el('li',{text:String(i)});}));}
function copy(text,btn){var done=function(){var o=btn.textContent;btn.textContent='Copied';setTimeout(function(){btn.textContent=o;},1200);};
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done,function(){fallback();});}else{fallback();}
function fallback(){var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy');}catch(e){}document.body.removeChild(t);done();}}
var root=document.documentElement;var saved=null;try{saved=localStorage.getItem('qg-theme');}catch(e){}
root.setAttribute('data-theme',saved||(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
document.getElementById('theme').addEventListener('click',function(){var n=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('qg-theme',n);}catch(e){}});
var s=data.status.overall;var cls=s==='Critical issues detected'?'s-crit':s==='Action required'?'s-act':s==='Minor improvements recommended'?'s-minor':s==='No actionable issues'?'s-ok':'s-ins';
var sum=document.getElementById('summary');
sum.appendChild(el('div',{class:'status '+cls,text:s}));
sum.appendChild(el('p',{text:data.status.message}));
var meta=data.meta;
sum.appendChild(el('p',{class:'muted',text:'Project '+meta.project+' | audit '+meta.auditId+' | '+meta.date+' | QualityGuard '+meta.version+' | scope: '+meta.scope+(meta.profiles.length?' | profiles: '+meta.profiles.join(', '):'')}));
var tech=el('p');meta.technologies.forEach(function(t){tech.appendChild(chip(t));});meta.platforms.forEach(function(t){tech.appendChild(chip('platform: '+t));});sum.appendChild(tech);
var g=el('div',{class:'grid'});
function stat(n,l,c){g.appendChild(el('div',{class:'card stat'},[el('b',{class:c||'',text:String(n)}),el('span',{text:l})]));}
['critical','high','medium','low','informational'].forEach(function(k){stat(data.summary.bySeverity[k]||0,'confirmed '+k,'sev-'+k);});
stat(data.summary.releaseBlockers,'release blockers');stat(data.summary.passed,'passed');stat(data.summary.accepted,'accepted implementations');stat(data.summary.notApplicable,'not applicable');stat(data.summary.unverified,'unverified / pending');
stat(data.coverage.executed+' / '+data.coverage.applicable,'verified coverage');stat(data.summary.score.score+'/100','quality score (confirmed findings only)');
sum.appendChild(g);
if(data.summary.score.ceilingReason)sum.appendChild(el('p',{class:'muted',text:'Score note: '+data.summary.score.ceilingReason+'. Coverage is reported separately; unverified rules are not counted as passed.'}));
if(data.changes){var c=data.changes;sum.appendChild(el('p',{text:'Since previous audit: '+c.newFindings.length+' new, '+c.resolved.length+' resolved, '+c.unchanged.length+' unchanged, '+c.accepted.length+' accepted, '+c.reopened.length+' reopened, '+c.regressions.length+' regressions.'}));}
var fs=document.getElementById('f-list');var fc=document.getElementById('f-controls');
function opts(sel,values){values.forEach(function(v){sel.appendChild(el('option',{value:v,text:v}));});}
function uniq(k){var m={};data.findings.forEach(function(f){var v=f[k];if(Array.isArray(v))v.forEach(function(x){m[x]=1;});else m[v]=1;});return Object.keys(m).sort();}
var q=el('input',{type:'search',placeholder:'Search rule, file, text','aria-label':'Search findings'});
function mk(label,vals){var s=el('select',{'aria-label':label},[el('option',{value:'',text:label+': all'})]);opts(s,vals);return s;}
var fSev=mk('Severity',['critical','high','medium','low','informational']),fCat=mk('Category',uniq('category')),fPlat=mk('Platform',uniq('platforms')),fPri=mk('Priority',['P0','P1','P2','P3']),fConf=mk('Confidence',uniq('confidence')),fRisk=mk('Remediation risk',uniq('remediationRisk')),fBlock=mk('Release blocker',['yes','no']);
var fFile=el('input',{type:'search',placeholder:'File path','aria-label':'File path filter'}),fRule=el('input',{type:'search',placeholder:'Rule ID','aria-label':'Rule ID filter'}),fFeat=el('input',{type:'search',placeholder:'Feature','aria-label':'Feature filter'});
var sort=el('select',{'aria-label':'Sort'},[el('option',{value:'priority',text:'Sort: priority'}),el('option',{value:'severity',text:'Sort: severity'}),el('option',{value:'rule',text:'Sort: rule'}),el('option',{value:'file',text:'Sort: file'})]);
[q,fSev,fCat,fPlat,fPri,fConf,fRisk,fBlock,fFile,fRule,fFeat,sort].forEach(function(x){fc.appendChild(x);});
var count=el('p',{class:'muted'});fs.parentNode.insertBefore(count,fs);
var sevRank={critical:0,high:1,medium:2,low:3,informational:4};
function row(label,node){return [el('dt',{text:label}),el('dd',null,[node])];}
function txt(t){return el('span',{text:String(t)});}
function render(){
var t=q.value.toLowerCase();var list_=data.findings.filter(function(f){
if(fSev.value&&f.severity!==fSev.value)return false;if(fCat.value&&f.category!==fCat.value)return false;if(fPlat.value&&f.platforms.indexOf(fPlat.value)<0)return false;
if(fPri.value&&f.priority!==fPri.value)return false;if(fConf.value&&f.confidence!==fConf.value)return false;if(fRisk.value&&f.remediationRisk!==fRisk.value)return false;
if(fBlock.value&&(fBlock.value==='yes')!==f.releaseBlocker)return false;
if(fFile.value&&loc(f).toLowerCase().indexOf(fFile.value.toLowerCase())<0)return false;if(fRule.value&&f.ruleId.toLowerCase().indexOf(fRule.value.toLowerCase())<0)return false;
if(fFeat.value&&f.feature.toLowerCase().indexOf(fFeat.value.toLowerCase())<0)return false;
if(t&&(f.ruleId+' '+f.title+' '+loc(f)+' '+f.observed+' '+f.evidence).toLowerCase().indexOf(t)<0)return false;return true;});
var key=sort.value;list_.sort(function(a,b){if(key==='severity')return sevRank[a.severity]-sevRank[b.severity];if(key==='rule')return a.ruleId<b.ruleId?-1:1;if(key==='file')return loc(a)<loc(b)?-1:1;return a.priority<b.priority?-1:a.priority>b.priority?1:a.ruleId<b.ruleId?-1:1;});
fs.textContent='';count.textContent=list_.length+' of '+data.findings.length+' actionable findings shown.';
if(data.findings.length===0)fs.appendChild(el('p',{text:data.status.overall==='No actionable issues'?'No actionable issues detected. The verified implementation satisfies the applicable quality requirements. No further changes are recommended within the audited scope.':'No confirmed findings. See verification status above: this is not a verified success while rules remain unverified.'}));
list_.forEach(function(f){
var d=el('details',{class:'f'});d.appendChild(el('summary',null,[el('span',{class:'sev-'+f.severity,text:f.severity.toUpperCase()+' '}),txt(f.ruleId+' '+f.title+' ('+f.priority+(f.releaseBlocker?', release blocker':'')+')')]));
var body=el('div',{class:'body'});var dl=el('dl');
function add(l,n){row(l,n).forEach(function(x){dl.appendChild(x);});}
add('Finding ID',txt(f.fingerprint));add('Rule / category',txt(f.ruleId+' / '+f.category));add('Confidence / risk',txt(f.confidence+' / remediation risk '+f.remediationRisk+(f.aiAssisted?' / AI-assisted, evidence machine-checked':' / deterministic validator')));
add('Platform / feature',txt(f.platforms.join(', ')+' / '+f.feature));add('Location',txt(loc(f)));add('Observed',txt(f.observed));add('Expected',txt(f.expected));add('Evidence',el('pre',{text:f.evidence}));
add('Impact',txt(f.impact));if(f.related&&f.related.length)add('Also covers',txt(f.related.map(function(r){return r.ruleId+(r.location?' '+r.location.file+(r.location.line?':'+r.location.line:''):'');}).join(', ')));if(f.gate)add('Verification',txt(f.gate.status+(f.gate.note?': '+f.gate.note:'')));add('Recommended solution',txt(f.recommendation));add('Steps',el('ol',null,f.steps.map(function(s){return el('li',{text:s});})));
add('Acceptance criteria',list(f.acceptanceCriteria));add('Regression risks',list(f.regressionRisks));add('Verification',list(f.verification));
add('Complexity',txt(f.complexity));add('Approval',txt(f.requiresApproval?'explicit approval required':'not required by rule'));
add('References',f.references.length?el('ul',null,f.references.map(function(r){return el('li',null,[txt(r.title+' '),el('span',{class:'muted',text:r.url+(r.verifiedOn?' ('+r.verifiedOn+')':' (not verified by QualityGuard)')})]);})):txt('none'));
body.appendChild(dl);d.appendChild(body);fs.appendChild(d);});}
[q,fSev,fCat,fPlat,fPri,fConf,fRisk,fBlock,fFile,fRule,fFeat,sort].forEach(function(x){x.addEventListener('input',render);x.addEventListener('change',render);});render();
var pl=document.getElementById('plan');
['P0','P1','P2','P3'].forEach(function(p){var tasks=data.plan.tasks.filter(function(x){return x.priority===p;});if(!tasks.length)return;
pl.appendChild(el('h3',{text:p+' ('+tasks.length+')'}));tasks.forEach(function(task){var d=el('details',{class:'f'});d.appendChild(el('summary',{text:task.id+' '+task.title}));var b=el('div',{class:'body'});var dl=el('dl');
function add(l,n){row(l,n).forEach(function(x){dl.appendChild(x);});}
add('Why',txt(task.why));add('Where',list(task.where.map(function(w){return w.file+(w.line?':'+w.line:'');})));add('Smallest solution',txt(task.smallestSolution));add('Steps',el('ol',null,task.steps.map(function(s){return el('li',{text:s});})));
add('Must remain unchanged',list(task.mustRemainUnchanged));add('Verification',list(task.verification));add('Completion criteria',list(task.completionCriteria));add('Regression risks',list(task.regressionRisks));
add('Depends on',txt(task.dependsOn.join(', ')||'none'));add('Approval',txt(task.requiresApproval?'explicit approval required':'not required by rule'));add('Complexity',txt(task.complexity));
b.appendChild(dl);var btn=el('button',{type:'button',text:'Copy agent instruction'});btn.addEventListener('click',function(){copy(task.agentInstruction,btn);});b.appendChild(btn);d.appendChild(b);pl.appendChild(d);});});
if(!data.plan.tasks.length)pl.appendChild(el('p',{text:'No remediation tasks. Optional enhancements are excluded from the plan.'}));
if(data.plan.deferred.length){pl.appendChild(el('h3',{text:'Deferred (cost-benefit and change budget)'}));data.plan.deferred.forEach(function(d){pl.appendChild(el('p',{class:'muted',text:d.task.id+' '+d.task.title+': '+d.reason}));});}
if(data.plan.coordination.length){pl.appendChild(el('h3',{text:'Coordination notes'}));pl.appendChild(list(data.plan.coordination));}
var dn=document.getElementById('done');dn.appendChild(el('p',{class:'status '+(data.completion.done?'s-ok':'s-act'),text:data.completion.done?'Definition of done met: no further changes are recommended within the audited scope.':'Definition of done not met'}));
data.completion.criteria.forEach(function(c){dn.appendChild(el('p',{text:(c.met?'Met: ':'Open: ')+c.name+' ('+c.detail+')'}));});
if(data.context){dn.appendChild(el('p',{class:'muted',text:'Audit depth: '+data.depth+'. Project context: '+data.context.criticalJourneys+' critical journeys, '+data.context.intentionalDecisions+' intentional decisions. Unknown context: '+(data.context.unknown.join('; ')||'none')+'.'}));data.context.rejected.forEach(function(r){dn.appendChild(el('p',{text:'Decision not honored: '+r}));});}else{dn.appendChild(el('p',{class:'muted',text:'Audit depth: '+data.depth+'. No project context manifest was supplied.'}));}
var mt=document.getElementById('manual');if(!data.plan.manual.length)mt.appendChild(el('p',{text:'No manual verification tasks.'}));
data.plan.manual.forEach(function(m){mt.appendChild(el('details',{class:'f'},[el('summary',{text:m.ruleId+' '+m.title+' ('+m.category+')'}),el('div',{class:'body'},[el('p',{text:'Evidence a human must supply: '+m.evidenceNeeded})])]));});
var cats=document.getElementById('categories');var cg=el('div',{class:'grid'});
data.categories.forEach(function(c){var pct=c.applicable?Math.round(100*c.verified/c.applicable):0;cg.appendChild(el('div',{class:'card'},[el('b',{text:c.name}),el('p',{class:'muted',text:c.verified+' of '+c.applicable+' applicable rules verified; '+c.confirmedFindings+' confirmed findings; '+c.pending+' pending verification'}),el('div',{class:'bar'},[el('i',{style:'width:'+pct+'%'})])]));});
cats.appendChild(cg);if(data.hiddenCategories.length)cats.appendChild(el('p',{class:'muted',text:'Not applicable (hidden): '+data.hiddenCategories.join(', ')}));
function comp(id,c,name){var n=document.getElementById(id);var rows=[['Confirmed policy or technical violations',c.violations],['Verified requirements',c.verified],['Conditional requirements pending evaluation',c.conditional],['Non-applicable policies',c.notApplicable],['Manual console and metadata verification tasks',c.manual],['Unsupported verification capabilities',c.unsupported]];
rows.forEach(function(r){var d=el('details',{class:'f'},[el('summary',{text:r[0]+' ('+r[1].length+')'}),el('div',{class:'body'},[list(r[1])])]);if(r[0].indexOf('Confirmed')===0&&r[1].length)d.setAttribute('open','');n.appendChild(d);});
n.appendChild(el('h3',{text:'Policy sources'}));n.appendChild(el('table',null,[el('tr',null,[el('th',{text:'Source'}),el('th',{text:'Status'}),el('th',{text:'Detail'})])].concat(c.policySources.map(function(p){return el('tr',null,[el('td',null,[el('a',{href:p.url,rel:'noopener noreferrer',text:p.title})]),el('td',{text:p.state}),el('td',{text:p.detail})]);}))));
n.appendChild(el('p',{class:'muted',text:'Store approval is never guaranteed. Items verified by QualityGuard cover application code only; console, metadata and account state need human evidence. Sources not reviewed by a human are treated as unverified.'}));}
comp('apple',data.compliance.apple);comp('google',data.compliance.google);
var tq=document.getElementById('tests');if(data.testQuality){var inv=data.testQuality.inventory;if(inv){tq.appendChild(el('p',{text:'Measured by static counting: frameworks '+(inv.frameworks.join(', ')||'none detected')+'.'}));var tb=el('table',null,Object.keys(inv.totals).map(function(k){return el('tr',null,[el('td',{text:k}),el('td',{text:String(inv.totals[k])})]);}));tq.appendChild(tb);}
var mu=data.testQuality.mutation;if(mu)tq.appendChild(el('p',{text:'Mutation run (measured, isolated copy): '+(mu.baselinePassed?mu.killed+' of '+mu.total+' mutants detected'+(mu.score!==null?' ('+mu.score+'%)':''):'baseline failed, no mutants run')+'. '+mu.note}));
tq.appendChild(el('p',{class:'muted',text:data.testQuality.assessment}));}else tq.appendChild(el('p',{class:'muted',text:'No test inventory was collected for this audit.'}));
var ef=document.getElementById('efficiency');var m=data.efficiency.measured;
var et=el('table',null,[['Total execution time (ms)',m.totalMs],['Project discovery (ms)',m.discoveryMs],['Static analysis (ms)',m.staticMs],['Files indexed',m.filesIndexed],['Unique files read',m.uniqueFilesRead],['File read requests',m.readCalls],['Duplicate reads avoided',m.duplicateReadsAvoided],['Applicable rules',m.applicableRules],['Rules executed by validators',m.executedRules],['Cached validator results',m.cachedResults],['Cache hit rate',m.cacheHitRate===null?'n/a':Math.round(m.cacheHitRate*100)+'%'],['Rules not run (budget exhausted)',m.budgetExhaustedRules],['Parallelism',m.parallelism],['Full audit (cache bypassed)',data.efficiency.fullAudit?'yes':'no']].map(function(r){return el('tr',null,[el('td',{text:r[0]}),el('td',{text:String(r[1])})]);}));
ef.appendChild(et);var env=data.efficiency.reportedByEnvironment;var ek=Object.keys(env);
ef.appendChild(el('p',{text:ek.length?'Reported by the execution environment: '+ek.map(function(k){return k+'='+env[k];}).join(', '):'No AI time, token or cost data was supplied by the environment.'}));
ef.appendChild(el('p',{class:'muted',text:'Unavailable metrics: '+(data.efficiency.unavailable.join(', ')||'none')+'. '+data.efficiency.note}));
var rs=document.getElementById('resources');if(data.resources){var r=data.resources;var mb=function(b){return (b/1048576).toFixed(1)+' MiB';};var sc=r.scan;var rr=[['Discovery mode',sc.mode],['Discovery time (ms)',sc.discoveryMs],['Planning time (ms)',r.planningMs===undefined?'not measured in this run':r.planningMs],['Directories visited',sc.directoriesVisited],['Directories excluded (pruned, never entered)',sc.directoriesExcluded],['Files included',sc.filesIncluded],['Files excluded by pattern',sc.filesExcluded],['Included bytes (metadata)',mb(sc.includedBytes)],['Bytes read: discovery',mb(r.io.discoveryBytesRead)],['Bytes read: validators',mb(r.io.bytesRead)],['Bytes read: planning',r.io.planningBytesRead===undefined?'not measured in this run':mb(r.io.planningBytesRead)],['File content cache limit',mb(r.io.cacheLimitBytes)],['File content cache peak',mb(r.io.cachePeakBytes)],['Cache evictions',r.io.cacheEvictions],['Peak process memory (RSS)',mb(r.memory.peakRssBytes)],['Symbolic links skipped',sc.symlinksSkipped.length],['Max file size read',mb(sc.limits.maxFileBytes)]];rs.appendChild(el('table',null,rr.map(function(x){return el('tr',null,[el('td',{text:x[0]}),el('td',{text:String(x[1])})]);})));if(sc.excludedDirectories.length){var ed=el('details',{class:'f'},[el('summary',{text:'Excluded directories ('+sc.directoriesExcluded+')'}),el('div',{class:'body'},[el('ul',null,sc.excludedDirectories.slice(0,100).map(function(d){return el('li',{text:d.path+' - '+d.reason});}))])]);rs.appendChild(ed);}if(sc.largestFiles.length){rs.appendChild(el('details',{class:'f'},[el('summary',{text:'Largest included files'}),el('div',{class:'body'},[el('ul',null,sc.largestFiles.map(function(f){return el('li',{text:f.path+' - '+mb(f.bytes)});}))])]));}if(r.io.unverified.length){rs.appendChild(el('p',{text:'Files not analyzed within resource limits (affected checks are reported as unverified): '+r.io.unverified.length}));rs.appendChild(el('ul',null,r.io.unverified.slice(0,50).map(function(u){return el('li',{text:u.file+' - '+u.reason});})));}if(sc.directoriesBeyondDepth.length)rs.appendChild(el('p',{text:'Directories deeper than the depth limit (not scanned): '+sc.directoriesBeyondDepth.slice(0,20).join(', ')}));rs.appendChild(el('p',{class:'muted',text:'Not measured: '+r.unavailable.join('; ')}));}else rs.appendChild(el('p',{class:'muted',text:'No resource diagnostics were collected for this audit.'}));
var cov=document.getElementById('coverage');
if(data.gate){cov.appendChild(el('p',{text:'Finding quality gate: '+data.gate.actionable+' actionable, '+data.gate.suppressed+' suppressed as low value, refuted or duplicate (use --show-suppressed for diagnostics), '+data.gate.awaitingVerification+' actionable but not independently verified, '+data.gate.disputed+' disputed.'}));}
if(data.topicCoverage){var tc=data.topicCoverage;cov.appendChild(el('h3',{text:'Audit coverage by topic'}));cov.appendChild(el('p',{text:tc.totals.complete+' of '+tc.totals.applicableTopics+' applicable topics complete; '+tc.totals.partial+' partial, '+tc.totals.notInspected+' not inspected, '+tc.totals.runtimeOrManualOnly+' need runtime or manual verification, '+tc.totals.followUpTopics+' with unresolved project signals.'}));
var tt=el('table',null,[el('tr',null,[el('th',{text:'Topic'}),el('th',{text:'Status'}),el('th',{text:'Completed'}),el('th',{text:'Unverified'}),el('th',{text:'Runtime or manual'}),el('th',{text:'Follow-up'})])]);
tc.topics.filter(function(t){return t.status!=='COMPLETE';}).forEach(function(t){tt.appendChild(el('tr',null,[el('td',{text:t.topic}),el('td',{text:t.status+(t.declared&&t.declared.reason?' ('+t.declared.reason+')':'')}),el('td',{text:t.completed+'/'+t.applicable}),el('td',{text:String(t.unverified)}),el('td',{text:String(t.runtimeOrManual)}),el('td',{text:t.needsFollowUp?'required':'no'})]));});
cov.appendChild(tt);}
var tbl=el('table',null,[el('tr',null,[el('th',{text:'Rule'}),el('th',{text:'Category'}),el('th',{text:'State'}),el('th',{text:'Source'}),el('th',{text:'Reason'})])]);
data.rules.forEach(function(r){tbl.appendChild(el('tr',null,[el('td',{text:r.ruleId+' '+r.title}),el('td',{text:r.category}),el('td',{text:r.state}),el('td',{text:r.source}),el('td',{text:r.reason})]));});
cov.appendChild(tbl);
var ex=document.getElementById('exceptions');if(data.config.exceptions.length){data.config.exceptions.forEach(function(e){ex.appendChild(el('p',{text:e.ruleId+': '+e.justification+' (owner '+e.owner+', expires '+e.expires+', '+e.findings+' finding(s) excepted)'}));});}else ex.appendChild(el('p',{class:'muted',text:'No active exceptions.'}));
if(data.optional.length){var op=document.getElementById('optional');data.optional.forEach(function(o){op.appendChild(el('p',{text:o.ruleId+' '+o.title+': '+o.observed}));});}else{var o2=document.getElementById('optional-section');if(o2)o2.className='hidden';}
})();
`;
