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
}catch(err){$('appError').textContent=err.message;if(/unauthorized/i.test(err.message)){key='';showApp(false);$('loginError').textContent='The key was rejected. Enter the current admin key.'}}
};
var loadConversation=async function(phone){activePhone=phone;$('chatTitle').textContent='Conversation · '+phone;$('chatError').textContent='';try{var data=await api('/admin/conversations?phone='+encodeURIComponent(phone));var messages=data.conversations||[];$('messages').innerHTML=messages.length?messages.slice().reverse().map(function(m){return '<div class="bubble '+(m.direction==='outgoing'?'out':'in')+'">'+esc(m.message_text)+'<small>'+esc(m.direction)+' · '+esc(m.created_at||'')+'</small></div>'}).join(''):'<span class="muted">No messages found.</span>';$('messages').scrollTop=$('messages').scrollHeight;$('conversationList').querySelectorAll('button[data-phone]').forEach(function(b){b.classList.toggle('active',b.dataset.phone===phone)})}catch(err){$('chatError').textContent=err.message}};
$('loginForm').addEventListener('submit',async function(event){event.preventDefault();key=$('adminKey').value.trim();$('loginError').textContent='Checking access…';try{await api('/admin/overview');$('adminKey').value='';$('loginError').textContent='';showApp(true);await refresh()}catch(err){key='';$('loginError').textContent=err.message}});
$('refresh').addEventListener('click',async function(){await perform($('refresh'),'Refreshing…','Dashboard data refreshed.',refresh)});
$('logout').addEventListener('click',function(){key='';activePhone='';$('messages').innerHTML='<span class="muted">Select a conversation to view messages.</span>';showApp(false)});
$('replyForm').addEventListener('submit',async function(event){event.preventDefault();if(!activePhone){$('chatError').textContent='Select a conversation first.';return}var message=$('replyText').value.trim();if(!message)return;var sendButton=$('replyForm').querySelector('button[type="submit"]');await perform(sendButton,'Sending…','WhatsApp reply sent.',async function(){await api('/admin/reply',{method:'POST',body:JSON.stringify({phone:activePhone,message:message})});$('replyText').value='';await loadConversation(activePhone)})});
})();
</script>
</body>
</html>`