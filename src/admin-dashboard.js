export default String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#101827">
<title>JOES TECHNOLOGIES | Admin</title>
<style>
:root{color-scheme:dark;--bg:#0b1220;--panel:#121d2e;--panel2:#18263a;--line:#29384d;--text:#edf3fb;--muted:#9aabc0;--accent:#42c99a;--blue:#79aefc;--danger:#ff7777}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.5 Inter,Segoe UI,Arial,sans-serif}
header{padding:22px max(20px,calc((100vw - 1400px)/2));border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:16px;background:#101a2a}
.brand{font-weight:800;letter-spacing:.08em}.brand small{display:block;color:var(--muted);font-size:11px;font-weight:500;letter-spacing:.14em}
main{max-width:1400px;margin:26px auto;padding:0 20px}.toolbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
button,input,select,textarea{font:inherit}button{border:1px solid var(--line);background:var(--panel2);color:var(--text);padding:9px 13px;border-radius:8px;cursor:pointer}button.primary{background:var(--accent);border-color:var(--accent);color:#06251b;font-weight:700}button.danger{border-color:#74444a;color:#ffaaaa}button:disabled{opacity:.5;cursor:not-allowed}
input,select,textarea{background:#0d1726;border:1px solid var(--line);color:var(--text);padding:10px;border-radius:8px;min-width:0}input:focus,select:focus,textarea:focus{outline:2px solid #477fba}
.login{max-width:480px;margin:9vh auto;background:var(--panel);border:1px solid var(--line);padding:26px;border-radius:14px}.login input{width:100%;margin:12px 0}
.muted{color:var(--muted)}.error{color:#ff9696;min-height:22px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:22px 0}
.stat,.panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px}.stat strong{display:block;font-size:28px;margin-top:5px}.stat span{color:var(--muted)}
.layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(320px,1fr);gap:16px}.panel{margin-bottom:16px;min-width:0}.panel h2{font-size:16px;margin:0 0 14px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap}th,td{text-align:left;padding:10px 9px;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}td small{display:block;color:var(--muted);white-space:normal;max-width:330px}
.status{font-size:11px;padding:3px 8px;border-radius:20px;background:#26384e;color:#c8d8ea}.status.new{color:#ffd58c}.status.won{color:#80e2b6}.status.lost{color:#ff9c9c}
.row-actions{display:flex;gap:6px;align-items:center}.row-actions select{padding:6px;font-size:12px}.conversation-list{max-height:260px;overflow:auto}.conversation{display:block;width:100%;text-align:left;margin:5px 0}.conversation.active{border-color:var(--accent);background:#18352f}
.messages{height:300px;overflow:auto;display:flex;flex-direction:column;gap:9px;padding:8px;background:#0d1726;border-radius:8px}.bubble{max-width:88%;padding:9px 11px;border-radius:10px;background:#26364c;white-space:pre-wrap;overflow-wrap:anywhere}.bubble.out{align-self:flex-end;background:#174b3d}.bubble small{display:block;color:#b4c5d6;font-size:10px;margin-top:4px}
.reply{display:flex;gap:8px;margin-top:10px}.reply textarea{flex:1;resize:vertical;min-height:44px}.handoff{padding:10px 0;border-bottom:1px solid var(--line)}.hidden{display:none!important}
@media(max-width:850px){.layout{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:480px){header{align-items:flex-start;flex-direction:column}.stats{gap:8px}.stat{padding:12px}.stat strong{font-size:23px}.reply{flex-direction:column}}
</style>
</head>
<body>
<header><div class="brand">JOES TECHNOLOGIES<small>WHATSAPP SALES & CUSTOMER OPERATIONS</small></div><div class="toolbar"><span id="connection" class="muted">Not connected</span><button id="refresh" class="hidden">Refresh data</button><button id="logout" class="hidden">Lock dashboard</button></div></header>
<main>
<section id="login" class="login"><h1>Admin access</h1><p class="muted">Enter the Worker admin key. It stays in this page's memory and is not saved in browser storage.</p><form id="loginForm"><input id="adminKey" type="password" autocomplete="off" placeholder="Admin API key" required><button class="primary" type="submit">Connect securely</button></form><p id="loginError" class="error"></p></section>
<section id="app" class="hidden">
<div class="toolbar"><div><h1 style="margin:0">Operations overview</h1><span class="muted">Live data from the WhatsApp Catalog database</span></div></div>
<div class="stats"><div class="stat"><span>Total enquiries</span><strong id="totalEnquiries">—</strong></div><div class="stat"><span>New enquiries</span><strong id="newEnquiries">—</strong></div><div class="stat"><span>Open handoffs</span><strong id="openHandoffs">—</strong></div><div class="stat"><span>Conversations</span><strong id="totalConversations">—</strong></div></div>
<div class="layout">
<div>
<section class="panel"><h2>Follow-up reminders <span class="muted" style="font-size:11px">24 hours · 3 days · 7 days</span></h2><div id="followUpsList" class="muted">Loading…</div></section>
<section class="panel"><h2>Sales enquiries</h2><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Service & requirements</th><th>Budget</th><th>Status</th></tr></thead><tbody id="enquiriesBody"><tr><td colspan="4" class="muted">Loading…</td></tr></tbody></table></div></section>
<section class="panel"><h2>Customer conversations</h2><div id="conversationList" class="conversation-list muted">Loading…</div></section>
</div>
<div>
<section class="panel"><h2>Human handoffs</h2><div id="handoffsList" class="muted">Loading…</div></section>
<section class="panel"><h2 id="chatTitle">Conversation details</h2><div id="messages" class="messages"><span class="muted">Select a conversation to view messages.</span></div><form id="replyForm" class="reply"><textarea id="replyText" maxlength="4096" placeholder="Write a WhatsApp reply…" required></textarea><button class="primary" type="submit">Send reply</button></form><p id="chatError" class="error"></p></section>
</div>
</div>

<section class="panel"><h2>Quotation builder</h2><p class="muted">Create a draft from a saved enquiry. Enter one line per item: description | quantity | unit price (UGX). Approve a draft before sending it to the customer.</p>
<form id="quoteForm">
<label>Customer enquiry</label><select id="quoteEnquiry" required><option value="">Select an enquiry</option></select>
<label>Quotation title</label><input id="quoteTitle" maxlength="180" placeholder="Website and WhatsApp automation project">
<label>Line items</label><textarea id="quoteItems" rows="5" required placeholder="Website design and development | 1 | 1500000&#10;WhatsApp automation setup | 1 | 800000"></textarea>
<div class="row-actions"><label>Discount (UGX) <input id="quoteDiscount" type="number" min="0" step="1" value="0"></label><label>Tax (%) <input id="quoteTax" type="number" min="0" max="30" step="0.01" value="0"></label><label>Valid until <input id="quoteValid" type="date"></label></div>
<label>Terms and conditions</label><textarea id="quoteTerms" rows="2" maxlength="3000">Third-party fees and recurring services are excluded unless expressly listed. Work begins after written approval and agreed initial payment.</textarea>
<button class="primary" type="submit">Create draft quotation</button></form>
<div id="quotesList" class="muted">Loading quotations…</div></section>
<section class="panel"><h2>Sales analytics</h2><div class="row-actions"><label>Period <select id="analyticsDays"><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option></select></label><button id="loadAnalytics">Refresh analytics</button></div><div id="analyticsSummary" class="muted">Loading analytics…</div></section>
<section class="panel"><h2>Projects and payments</h2><p class="muted">Projects can be created from won enquiries or accepted quotations.</p>
<form id="projectForm">
<label>Won enquiry (when not linking an accepted quote)</label><select id="projectEnquiry"><option value="">Select an eligible enquiry</option></select>
<label>Accepted quotation (optional)</label><select id="projectQuote"><option value="">No quotation linked</option></select>
<label>Project name</label><input id="projectName" maxlength="180" placeholder="Website development and WhatsApp automation">
<label>Agreed amount (UGX) <small class="muted">Used when no accepted quotation is linked.</small></label><input id="projectAmount" type="number" min="0" step="1" value="0">
<label>Description / scope</label><textarea id="projectDescription" rows="2" maxlength="5000"></textarea>
<div class="row-actions"><label>Start date <input id="projectStart" type="date"></label><label>Target date <input id="projectTarget" type="date"></label></div>
<button class="primary" type="submit">Create project</button></form>
<div id="projectsList" class="muted">Loading projects…</div></section>
<p id="appError" class="error" role="alert"></p><p id="actionFeedback" class="muted" role="status" aria-live="polite"></p>
</section>
</main>
<script>
(function(){
'use strict';
var key='',activePhone='';
var $=function(id){return document.getElementById(id)};
var esc=function(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var api=async function(path,options){options=options||{};options.headers=Object.assign({},options.headers||{}, {'x-admin-api-key':key});if(options.body)options.headers['content-type']='application/json';var response=await fetch(path,options);var data=await response.json().catch(function(){return {error:'Invalid server response'}});if(!response.ok)throw new Error(data.error||('HTTP '+response.status));return data};
var showApp=function(connected){$('login').classList.toggle('hidden',connected);$('app').classList.toggle('hidden',!connected);$('refresh').classList.toggle('hidden',!connected);$('logout').classList.toggle('hidden',!connected);$('connection').textContent=connected?'Connected securely':'Not connected'};
var statusOptions=['new','contacted','negotiating','won','lost'];
var feedback=function(message,isError){$('actionFeedback').textContent=message||'';$('actionFeedback').style.color=isError?'#ff9696':'#80e2b6'};
var perform=async function(button,busyText,successText,action){if(button.disabled)return;var original=button.textContent;button.disabled=true;button.textContent=busyText;feedback('Working…');try{await action();feedback(successText);return true}catch(err){feedback(err.message||'The action failed.',true);return false}finally{button.disabled=false;button.textContent=original}};
var refresh=async function(){
$('appError').textContent='';
try{
var results=await Promise.all([api('/admin/overview'),api('/admin/enquiries'),api('/admin/handoffs'),api('/admin/conversations')]);
var overview=results[0],enquiries=results[1].enquiries||[],handoffs=results[2].handoffs||[],conversations=results[3].conversations||[];
$('totalEnquiries').textContent=enquiries.length;
$('newEnquiries').textContent=enquiries.filter(function(x){return x.status==='new'}).length;
$('openHandoffs').textContent=handoffs.length;
$('totalConversations').textContent=overview.conversations||conversations.length;
$('enquiriesBody').innerHTML=enquiries.length?enquiries.map(function(e){var opts=statusOptions.map(function(s){return '<option value="'+s+'" '+(e.status===s?'selected':'')+'>'+s+'</option>'}).join('');return '<tr><td><strong>'+esc(e.customer_name||'Customer')+'</strong><small>'+esc(e.whatsapp_number)+'</small><small>#'+esc(e.id)+' · '+esc(e.created_at||'')+'</small></td><td>'+esc(e.service_interest)+'<small>'+esc(e.organisation_size)+'</small><small>'+esc(e.required_features)+'</small><small>Timeline: '+esc(e.target_timeline)+'</small></td><td>'+esc(e.budget_range)+'</td><td><select aria-label="Update enquiry status" data-enquiry="'+esc(e.id)+'">'+opts+'</select></td></tr>'}).join(''):'<tr><td colspan="4" class="muted">No enquiries recorded yet.</td></tr>';
$('enquiriesBody').querySelectorAll('select[data-enquiry]').forEach(function(select){select.addEventListener('change',async function(){var selected=select.value;select.disabled=true;try{await api('/admin/enquiries/status',{method:'POST',body:JSON.stringify({id:Number(select.dataset.enquiry),status:selected})});feedback('Enquiry status updated.');await refresh()}catch(err){feedback(err.message,true);await refresh()}finally{select.disabled=false}})});
$('handoffsList').innerHTML=handoffs.length?handoffs.map(function(h){var claim=h.status==='open'?'<button data-claim="'+esc(h.whatsapp_number)+'">Claim</button>':'<span class="status">Claimed by '+esc(h.claimed_by||'Admin')+'</span>';return '<div class="handoff"><strong>'+esc(h.customer_name||'Customer')+'</strong><small class="muted">'+esc(h.whatsapp_number)+' · '+esc(h.status)+'</small><p>'+esc(h.reason||'Human assistance requested')+'</p><div class="row-actions">'+claim+'<button data-openchat="'+esc(h.whatsapp_number)+'">Open chat</button><button data-resolve="'+esc(h.whatsapp_number)+'">Resolve</button></div></div>'}).join(''):'No open handoffs.';
$('handoffsList').querySelectorAll('button[data-claim]').forEach(function(button){button.addEventListener('click',async function(){await perform(button,'Claiming…','Handoff claimed.',async function(){await api('/admin/handoff/claim',{method:'POST',body:JSON.stringify({phone:button.dataset.claim,agent:'Admin'})});await refresh()})})});
$('handoffsList').querySelectorAll('button[data-openchat]').forEach(function(button){button.addEventListener('click',function(){loadConversation(button.dataset.openchat)})});
$('handoffsList').querySelectorAll('button[data-resolve]').forEach(function(button){button.addEventListener('click',async function(){if(!confirm('Resolve this handoff and resume automated replies for this customer?'))return;await perform(button,'Resolving…','Handoff resolved.',async function(){await api('/admin/handoff/resolve',{method:'POST',body:JSON.stringify({phone:button.dataset.resolve})});await refresh()})})});
var followUps=await api('/admin/follow-ups');
var due=followUps.follow_ups||[];
$('followUpsList').innerHTML=due.length?due.map(function(f){var when=new Date(f.next_follow_up_at);var overdue=when.getTime()<Date.now();return '<div class="handoff"><strong>'+esc(f.customer_name||'Customer')+'</strong><small class="muted">'+esc(f.whatsapp_number)+' · '+esc(f.reminder_stage)+' follow-up · '+(overdue?'OVERDUE':'Due '+esc(when.toLocaleString()))+'</small><p>'+esc(f.service_interest||'Enquiry')+' · '+esc(f.budget_range||'Budget not supplied')+'</p><div class="row-actions"><button data-followchat="'+esc(f.whatsapp_number)+'">Open chat</button><button data-followcomplete="'+esc(f.id)+'">Mark followed up</button></div></div>'}).join(''):'No follow-ups are currently scheduled.';
$('followUpsList').querySelectorAll('button[data-followchat]').forEach(function(button){button.addEventListener('click',function(){loadConversation(button.dataset.followchat)})});
$('followUpsList').querySelectorAll('button[data-followcomplete]').forEach(function(button){button.addEventListener('click',async function(){await perform(button,'Saving…','Follow-up recorded and next reminder scheduled.',async function(){await api('/admin/follow-ups/complete',{method:'POST',body:JSON.stringify({id:Number(button.dataset.followcomplete)})});await refresh()})})});
$('conversationList').innerHTML=conversations.length?conversations.map(function(c){return '<button class="conversation '+(activePhone===c.whatsapp_number?'active':'')+'" data-phone="'+esc(c.whatsapp_number)+'"><strong>'+esc(c.customer_name||'Customer')+'</strong><small>'+esc(c.whatsapp_number)+' · '+esc(c.updated_at||'')+'</small><small>'+esc(c.last_message||'No messages')+'</small></button>'}).join(''):'No conversations yet.';
$('conversationList').querySelectorAll('button[data-phone]').forEach(function(button){button.addEventListener('click',function(){loadConversation(button.dataset.phone)})});
if(activePhone)await loadConversation(activePhone);
await loadSalesModules(enquiries);
}catch(err){$('appError').textContent=err.message;if(/unauthorized/i.test(err.message)){key='';showApp(false);$('loginError').textContent='The key was rejected. Enter the current admin key.'}}
};

var cachedEnquiries=[];var cachedQuotes=[];var editingQuoteId=null;
var money=function(value){return 'UGX '+Number(value||0).toLocaleString('en-UG',{maximumFractionDigits:2})};
var loadSalesModules=async function(enquiries){
cachedEnquiries=enquiries||[];
var options=cachedEnquiries.map(function(e){return '<option value="'+esc(e.id)+'">'+esc('#'+e.id+' · '+(e.customer_name||'Customer')+' · '+(e.service_interest||'Enquiry')+' · '+e.status)+'</option>'}).join('');
$('quoteEnquiry').innerHTML='<option value="">Select an enquiry</option>'+options;
var eligible=cachedEnquiries.filter(function(e){return e.status==='won'});
$('projectEnquiry').innerHTML='<option value="">Select a won enquiry</option>'+eligible.map(function(e){return '<option value="'+esc(e.id)+'">'+esc('#'+e.id+' · '+(e.customer_name||'Customer')+' · '+(e.service_interest||'Project'))+'</option>'}).join('');
await Promise.all([loadQuotes(),loadAnalytics(),loadProjects()]);
var acceptedQuotes=cachedQuotes.filter(function(q){return q.status==='accepted'});$('projectQuote').innerHTML='<option value="">No quotation linked</option>'+acceptedQuotes.map(function(q){return '<option value="'+esc(q.id)+'">'+esc(q.quote_number+' · '+q.title+' · '+money(q.total_amount))+'</option>'}).join('');
};
var loadQuotes=async function(){
var data=await api('/admin/quotes');var quotes=data.quotes||[];cachedQuotes=quotes;
$('quotesList').innerHTML=quotes.length?quotes.map(function(q){
var actions='';
if(q.status==='draft')actions='<button data-quote-edit="'+esc(q.id)+'">Edit draft</button><button data-quote-approve="'+esc(q.id)+'">Approve</button>';
if(q.status==='approved')actions='<button data-quote-send="'+esc(q.id)+'">Send on WhatsApp</button>';
if(q.status==='sent')actions='<button data-quote-accept="'+esc(q.id)+'">Mark accepted</button><button data-quote-reject="'+esc(q.id)+'">Mark rejected</button>';
var items=Array.isArray(q.items)?q.items:[];
return '<div class="handoff"><strong>'+esc(q.quote_number||('Draft #'+q.id))+' · '+esc(q.title)+'</strong><small class="muted">'+esc(q.customer_name||'Customer')+' · '+esc(q.whatsapp_number)+' · '+esc(q.status)+' · '+esc(q.created_at||'')+'</small><p>'+items.map(function(it){return esc(it.description)+' ('+esc(it.quantity)+' × '+money(it.unit_price)+')'}).join('<br>')+'</p><strong>'+money(q.total_amount)+'</strong> '+(q.valid_until?'<small>Valid until '+esc(q.valid_until)+'</small>':'')+'<div class="row-actions">'+actions+'</div></div>';
}).join(''):'<p class="muted">No quotations created yet.</p>';
$('quotesList').querySelectorAll('[data-quote-edit]').forEach(function(b){b.addEventListener('click',function(){var q=cachedQuotes.find(function(x){return Number(x.id)===Number(b.dataset.quoteEdit)});if(!q)return;editingQuoteId=Number(q.id);$('quoteEnquiry').value=String(q.enquiry_id);$('quoteTitle').value=q.title||'';$('quoteItems').value=(Array.isArray(q.items)?q.items:[]).map(function(it){return it.description+' | '+it.quantity+' | '+it.unit_price}).join('\n');$('quoteDiscount').value=Number(q.discount_amount||0);var taxable=Number(q.subtotal||0)-Number(q.discount_amount||0);$('quoteTax').value=taxable>0?(Number(q.tax_amount||0)/taxable*100).toFixed(2):0;$('quoteValid').value=q.valid_until?String(q.valid_until).slice(0,10):'';$('quoteTerms').value=q.terms||'';$('quoteForm').querySelector('button[type="submit"]').textContent='Update draft quotation';$('quoteForm').scrollIntoView({behavior:'smooth',block:'start'});feedback('Editing '+(q.quote_number||'draft quotation')+'.')})});
$('quotesList').querySelectorAll('[data-quote-approve]').forEach(function(b){b.addEventListener('click',async function(){await perform(b,'Approving…','Quotation approved. It is not sent yet.',async function(){await api('/admin/quotes/status',{method:'POST',body:JSON.stringify({id:Number(b.dataset.quoteApprove),status:'approved'})});await loadQuotes()})})});
$('quotesList').querySelectorAll('[data-quote-send]').forEach(function(b){b.addEventListener('click',async function(){if(!confirm('Send this approved quotation to the customer on WhatsApp?'))return;await perform(b,'Sending…','Quotation sent on WhatsApp.',async function(){await api('/admin/quotes/send',{method:'POST',body:JSON.stringify({id:Number(b.dataset.quoteSend)})});await loadQuotes()})})});
$('quotesList').querySelectorAll('[data-quote-accept]').forEach(function(b){b.addEventListener('click',async function(){if(!confirm('Record this quotation as accepted and mark its enquiry won?'))return;await perform(b,'Saving…','Quotation acceptance recorded.',async function(){await api('/admin/quotes/status',{method:'POST',body:JSON.stringify({id:Number(b.dataset.quoteAccept),status:'accepted'})});await refresh()})})});
$('quotesList').querySelectorAll('[data-quote-reject]').forEach(function(b){b.addEventListener('click',async function(){if(!confirm('Record this quotation as rejected?'))return;await perform(b,'Saving…','Quotation rejection recorded.',async function(){await api('/admin/quotes/status',{method:'POST',body:JSON.stringify({id:Number(b.dataset.quoteReject),status:'rejected'})});await refresh()})})});
};
var loadAnalytics=async function(){
var days=Number($('analyticsDays').value||30);var data=await api('/admin/analytics?days='+days);
var total=(data.enquiries||[]).reduce(function(n,x){return n+Number(x.count)},0);
var won=(data.enquiries||[]).find(function(x){return x.status==='won'});var lost=(data.enquiries||[]).find(function(x){return x.status==='lost'});
var quoteCount=(data.quotes||[]).reduce(function(n,x){return n+Number(x.count)},0);
var quoteValue=(data.quotes||[]).reduce(function(n,x){return n+Number(x.value||0)},0);
var projectCount=(data.projects||[]).reduce(function(n,x){return n+Number(x.count)},0);
$('analyticsSummary').innerHTML='<div class="stats"><div class="stat"><span>Enquiries</span><strong>'+total+'</strong></div><div class="stat"><span>Won</span><strong>'+Number(won?.count||0)+'</strong></div><div class="stat"><span>Lost</span><strong>'+Number(lost?.count||0)+'</strong></div><div class="stat"><span>Projects</span><strong>'+projectCount+'</strong></div></div><p><strong>Quote pipeline:</strong> '+quoteCount+' quotations · '+money(quoteValue)+'</p><p><strong>Confirmed payments collected:</strong> '+money(data.payments)+'</p><p><strong>Follow-ups:</strong> '+esc(data.followups?.followed_up||0)+' recorded · '+esc(data.followups?.overdue||0)+' overdue</p><h3>Enquiry status</h3><p>'+((data.enquiries||[]).map(function(x){return esc(x.status)+': '+esc(x.count)}).join(' · ')||'No enquiries in this period.')+'</p><h3>Quotation status</h3><p>'+((data.quotes||[]).map(function(x){return esc(x.status)+': '+esc(x.count)+' ('+money(x.value)+')'}).join(' · ')||'No quotations in this period.')+'</p><h3>Services requested</h3><p>'+((data.services||[]).map(function(x){return esc(x.service)+': '+esc(x.count)}).join(' · ')||'No service data.')+'</p>';
};
var loadProjects=async function(){
var data=await api('/admin/projects');var projects=data.projects||[];
$('projectsList').innerHTML=projects.length?projects.map(function(p){
var paid=Number(p.paid_amount||0),pending=Number(p.pending_amount||0),balance=Math.max(0,Number(p.agreed_amount||0)-paid);
var milestones=Array.isArray(p.milestones)?p.milestones:[];
var payments=Array.isArray(p.payments)?p.payments:[];
return '<div class="handoff"><strong>'+esc(p.project_code||('Project #'+p.id))+' · '+esc(p.name)+'</strong><small class="muted">'+esc(p.customer_name||'Customer')+' · '+esc(p.whatsapp_number)+'</small><p>'+esc(p.description||'')+'</p><p><strong>Contract:</strong> '+money(p.agreed_amount)+' · <strong>Paid:</strong> '+money(paid)+' · <strong>Pending:</strong> '+money(pending)+' · <strong>Balance:</strong> '+money(balance)+'</p><div class="row-actions"><label>Status <select data-project-status="'+esc(p.id)+'">'+['planned','active','on_hold','completed','cancelled'].map(function(st){return '<option value="'+st+'" '+(p.status===st?'selected':'')+'>'+st+'</option>'}).join('')+'</select></label><button data-project-milestone="'+esc(p.id)+'">Add milestone</button><button data-project-payment="'+esc(p.id)+'">Record payment</button></div><h4>Milestones</h4>'+ (milestones.length?milestones.map(function(m){return '<div class="row-actions"><span>'+esc(m.title)+' · '+esc(m.due_date||'No due date')+'</span><select data-milestone-status="'+esc(m.id)+'">'+['pending','in_progress','completed','blocked'].map(function(st){return '<option value="'+st+'" '+(m.status===st?'selected':'')+'>'+st+'</option>'}).join('')+'</select></div>'}).join(''):'<small class="muted">No milestones recorded.</small>')+'<h4>Payments</h4>'+ (payments.length?payments.map(function(pay){return '<small class="muted">'+esc(pay.payment_date)+' · '+money(pay.amount)+' · '+esc(pay.payment_method||'Method not specified')+' · '+esc(pay.status)+'</small>'}).join('<br>'):'<small class="muted">No payments recorded.</small>')+'</div>';
}).join(''):'<p class="muted">No projects yet. Mark an enquiry won or accept a quotation to create one.</p>';
$('projectsList').querySelectorAll('[data-project-status]').forEach(function(sel){sel.addEventListener('change',async function(){var status=sel.value;sel.disabled=true;try{await api('/admin/projects/update',{method:'POST',body:JSON.stringify({id:Number(sel.dataset.projectStatus),status:status})});feedback('Project status updated.');await loadProjects()}catch(err){feedback(err.message,true)}finally{sel.disabled=false}})});
$('projectsList').querySelectorAll('[data-project-milestone]').forEach(function(b){b.addEventListener('click',async function(){var title=prompt('Milestone title:');if(!title||!title.trim())return;var due=prompt('Due date (YYYY-MM-DD), or leave blank:')||'';await perform(b,'Saving…','Milestone added.',async function(){await api('/admin/projects/milestones',{method:'POST',body:JSON.stringify({project_id:Number(b.dataset.projectMilestone),title:title.trim(),due_date:due||null})});await loadProjects()})})});
$('projectsList').querySelectorAll('[data-project-payment]').forEach(function(b){b.addEventListener('click',async function(){var amount=Number(prompt('Payment amount in UGX:'));if(!Number.isFinite(amount)||amount<=0)return;var method=prompt('Payment method (Mobile Money, bank, cash, etc.):')||'';var reference=prompt('Payment reference (optional):')||'';await perform(b,'Saving…','Payment recorded.',async function(){await api('/admin/projects/payments',{method:'POST',body:JSON.stringify({project_id:Number(b.dataset.projectPayment),amount:amount,payment_method:method,reference:reference,status:'confirmed'})});await loadProjects();await loadAnalytics()})})});
$('projectsList').querySelectorAll('[data-milestone-status]').forEach(function(sel){sel.addEventListener('change',async function(){sel.disabled=true;try{await api('/admin/projects/milestones/update',{method:'POST',body:JSON.stringify({id:Number(sel.dataset.milestoneStatus),status:sel.value})});feedback('Milestone updated.')}catch(err){feedback(err.message,true)}finally{sel.disabled=false}})});
};
var loadConversation=async function(phone){activePhone=phone;$('chatTitle').textContent='Conversation · '+phone;$('chatError').textContent='';try{var data=await api('/admin/conversations?phone='+encodeURIComponent(phone));var messages=data.conversations||[];$('messages').innerHTML=messages.length?messages.slice().reverse().map(function(m){return '<div class="bubble '+(m.direction==='outgoing'?'out':'in')+'">'+esc(m.message_text)+'<small>'+esc(m.direction)+' · '+esc(m.created_at||'')+'</small></div>'}).join(''):'<span class="muted">No messages found.</span>';$('messages').scrollTop=$('messages').scrollHeight;$('conversationList').querySelectorAll('button[data-phone]').forEach(function(b){b.classList.toggle('active',b.dataset.phone===phone)})}catch(err){$('chatError').textContent=err.message}};

$('quoteForm').addEventListener('submit',async function(event){event.preventDefault();var lines=$('quoteItems').value.split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean);var items=[];for(var i=0;i<lines.length;i++){var parts=lines[i].split('|');if(parts.length!==3){feedback('Each quotation line must use: description | quantity | unit price.',true);return}items.push({description:parts[0].trim(),quantity:Number(parts[1]),unit_price:Number(parts[2])})}var body={enquiry_id:Number($('quoteEnquiry').value),title:$('quoteTitle').value,items:items,discount_amount:Number($('quoteDiscount').value||0),tax_rate:Number($('quoteTax').value||0),valid_until:$('quoteValid').value||null,terms:$('quoteTerms').value};var button=$('quoteForm').querySelector('button[type="submit"]');await perform(button,'Creating…','Draft quotation created.',async function(){if(editingQuoteId){body.id=editingQuoteId;await api('/admin/quotes/update',{method:'POST',body:JSON.stringify(body)});editingQuoteId=null}else{await api('/admin/quotes',{method:'POST',body:JSON.stringify(body)})}$('quoteForm').reset();$('quoteForm').querySelector('button[type="submit"]').textContent='Create draft quotation';$('quoteDiscount').value='0';$('quoteTax').value='0';$('quoteTerms').value='Third-party fees and recurring services are excluded unless expressly listed. Work begins after written approval and agreed initial payment.';await loadQuotes();await loadAnalytics()})});
$('loadAnalytics').addEventListener('click',async function(){await perform($('loadAnalytics'),'Loading…','Analytics refreshed.',loadAnalytics)});
$('projectForm').addEventListener('submit',async function(event){event.preventDefault();var selectedQuote=Number($('projectQuote').value||0);var linkedQuote=selectedQuote?cachedQuotes.find(function(q){return Number(q.id)===selectedQuote}):null;var enquiryId=linkedQuote?Number(linkedQuote.enquiry_id):Number($('projectEnquiry').value);if(!enquiryId){feedback('Select a won enquiry or an accepted quotation.',true);return}var body={enquiry_id:enquiryId,quote_id:linkedQuote?selectedQuote:null,name:$('projectName').value,agreed_amount:Number($('projectAmount').value||0),description:$('projectDescription').value,start_date:$('projectStart').value||null,target_date:$('projectTarget').value||null};var button=$('projectForm').querySelector('button[type="submit"]');await perform(button,'Creating…','Project created.',async function(){await api('/admin/projects',{method:'POST',body:JSON.stringify(body)});$('projectForm').reset();$('projectAmount').value='0';await refresh()})});
$('loginForm').addEventListener('submit',async function(event){event.preventDefault();key=$('adminKey').value.trim();$('loginError').textContent='Checking access…';try{await api('/admin/overview');$('adminKey').value='';$('loginError').textContent='';showApp(true);await refresh()}catch(err){key='';$('loginError').textContent=err.message}});
$('refresh').addEventListener('click',async function(){await perform($('refresh'),'Refreshing…','Dashboard data refreshed.',refresh)});
$('logout').addEventListener('click',function(){key='';activePhone='';$('messages').innerHTML='<span class="muted">Select a conversation to view messages.</span>';showApp(false)});
$('replyForm').addEventListener('submit',async function(event){event.preventDefault();if(!activePhone){$('chatError').textContent='Select a conversation first.';return}var message=$('replyText').value.trim();if(!message)return;var sendButton=$('replyForm').querySelector('button[type="submit"]');await perform(sendButton,'Sending…','WhatsApp reply sent.',async function(){await api('/admin/reply',{method:'POST',body:JSON.stringify({phone:activePhone,message:message})});$('replyText').value='';await loadConversation(activePhone)})});
})();
</script>
</body>
</html>`