'use strict';
// Staff-only event management. All changes use the original authenticated, retry-safe save_event API.
const managementAllowed=()=>S.page==='staff'&&!!S.data&&['admin','staff'].includes(S.data.role);
if(!S.programScope)S.programScope='all';
if(!S.managementPeriod)S.managementPeriod='all';
if(!S.managementPublication)S.managementPublication='all';
function managementCounts(event,visits){return programSession(event,visits);}
function managementEvents(){
 const today=p0Today(),q=p0Normalize(S.managementQuery||'');
 return S.data.events.filter(e=>{
  const period=e.event_date>today?'upcoming':e.event_date===today?'today':'past';
  return (S.managementPeriod==='all'||S.managementPeriod===period||(S.managementPeriod==='upcoming'&&period==='today'))&&
   (S.managementPublication==='all'||(S.managementPublication==='published')===!!e.published)&&
   p0Normalize([e.name_en,e.name_zh,e.id,e.cycle_code,e.location].join(' ')).includes(q);
 }).sort((a,b)=>{const aFuture=a.event_date>=today,bFuture=b.event_date>=today;if(aFuture!==bFuture)return aFuture?-1:1;return (aFuture?a.event_date.localeCompare(b.event_date):b.event_date.localeCompare(a.event_date))||a.id.localeCompare(b.id);});
}
function managementRows(){
 const events=managementEvents(),visits=normalizedVisitRows(),today=p0Today();
 return '<p class="helpText managementResult" role="status">'+events.length+' / '+S.data.events.length+' '+t('場活動','events')+'</p>'+
 (events.length?table([t('活動','Event'),t('時間及地點','Date & location'),t('狀態','Status'),t('學員出席','Participant attendance'),t('志工服務時間','Volunteer time'),t('操作','Actions')],events.map(e=>{
  const n=managementCounts(e,visits),status=e.event_date>today?t('即將舉行','Upcoming'):e.event_date===today?t('今天','Today'):t('已舉行','Past');
  return '<tr><td><strong>'+esc(name(e))+'</strong><small>'+esc(e.cycle_code||t('無期別','No cycle'))+' · '+(e.event_type==='course'?t('課程','Course'):t('特別活動','Special event'))+'</small><small>'+esc(e.id)+'</small></td>'+
   '<td><strong>'+esc(e.event_date)+'</strong><small>'+esc(e.session_start&&e.session_end?e.session_start.slice(0,5)+'–'+e.session_end.slice(0,5):t('時間待定','Time TBD'))+'</small><small>'+esc(e.location||t('地點待定','Location TBD'))+'</small></td>'+
   '<td><span class="managementStatus">'+status+'</span><small>'+ (e.published?t('已發布','Published'):t('草稿','Draft'))+'</small></td>'+
   '<td>'+ (n.upcoming?'<strong>'+n.registered+'</strong><small>'+t('已報名','enrolled')+'</small>':'<strong>'+n.present+' / '+n.registered+'</strong><small>'+ (n.rate===null?t('無報名資料','No enrollments'):n.rate+'% '+t('已簽到','checked in'))+'</small><small>'+n.unrecorded+' '+t('未記錄','not recorded')+'</small>')+'</td>'+
   '<td>'+ (n.upcoming?'—':'<strong>'+visitDuration(n.seconds)+'</strong><small>'+n.open+' '+t('未簽退','open visits')+'</small>')+'</td>'+
   '<td><div class="managementRowActions"><button type="button" class="btn primary" data-management-event="'+esc(e.id)+'">'+t('開啟名單','Open roster')+'</button>'+btn(t('編輯','Edit'),'edit-event',e.id,'soft')+'</div></td></tr>';
 })) : empty(t('找不到活動。','No matching events.')));
}
const managementOldEvents=eventsPage;
eventsPage=function(){
 if(!managementAllowed())return managementOldEvents();
 const today=p0Today(),future=S.data.events.filter(e=>e.event_date>=today).length,drafts=S.data.events.filter(e=>!e.published).length;
 return '<section class="managementHeader"><div><h2>'+t('活動與課程','Events & sessions')+'</h2><p>'+t('建立新活動，查看出席狀況，直接進入該場次的簽到名單。','Create events, see attendance at a glance, and open each session’s check-in roster.')+'</p></div>'+btn('+ '+t('新增活動','New event'),'edit-event','','primary')+'</section>'+
 '<div class="managementSummary">'+stat(t('所有活動','Total events'),S.data.events.length)+stat(t('今日及未來','Today & upcoming'),future)+stat(t('未發布','Drafts'),drafts)+'</div>'+
 '<section class="panel managementPanel"><div class="managementFilters"><div class="field"><label for="managementSearch">'+t('搜尋活動','Search events')+'</label><input type="search" id="managementSearch" value="'+esc(S.managementQuery||'')+'" placeholder="'+t('名稱、期別、地點','Name, cycle or location')+'"></div>'+
 '<div class="field"><label for="managementPeriod">'+t('活動日期','Event date')+'</label><select id="managementPeriod">'+[['all','所有日期','All dates'],['upcoming','今日及未來','Today & upcoming'],['past','過往活動','Past events']].map(([k,z,en])=>'<option value="'+k+'" '+(S.managementPeriod===k?'selected':'')+'>'+t(z,en)+'</option>').join('')+'</select></div>'+
 '<div class="field"><label for="managementPublication">'+t('發布狀態','Publication')+'</label><select id="managementPublication">'+[['all','全部','All'],['draft','草稿','Draft'],['published','已發布','Published']].map(([k,z,en])=>'<option value="'+k+'" '+(S.managementPublication===k?'selected':'')+'>'+t(z,en)+'</option>').join('')+'</select></div></div><div id="managementRows">'+managementRows()+'</div></section>'+
 '<p class="helpText">'+t('出席數字以已保存的簽到紀錄為準；報名不等於出席。志工時數只計入完整簽到及簽退。','Attendance counts use saved check-ins, not registrations. Volunteer time includes completed visits only.')+'</p>';
};
const managementEditEvent=editEvent;
editEvent=function(id){
 managementEditEvent(id);if(!managementAllowed())return;
 const form=$('#eventForm');if(!form)return;
 $('#modalTitle').textContent=id?t('編輯活動','Edit event'):t('新增活動','Create new event');
 form.querySelector('[type="submit"]').textContent=id?t('儲存變更','Save changes'):t('建立活動','Create event');
 const cycle=form.elements.cycle_code;
 if(cycle){cycle.setAttribute('list','managementCycleList');const existing=[...new Set(S.data.events.map(e=>e.cycle_code).filter(Boolean))].sort();const list=document.createElement('datalist');list.id='managementCycleList';for(const c of existing){const opt=document.createElement('option');opt.value=c;list.append(opt);}cycle.after(list);const help=document.createElement('small');help.className='helpText';help.textContent=t('同一期課程使用相同的期別編號，以便比較出席。一次性活動可留白。','Use the same cycle code for sessions in a series to compare attendance. Leave blank for one-off events.');list.after(help);}
 if(!id){const note=document.createElement('p');note.className='helpText';note.textContent=t('新活動預設為草稿；儲存後可開啟簽到名單或編輯。','New events are drafts by default. After saving, open their check-in roster or edit them.');form.querySelector('.modalBody').prepend(note);}
};
const managementCommand=command;
command=async function(action,data){
 const created=action==='save_event'&&!data.id;
 const result=await managementCommand(action,data);
 if(created&&managementAllowed()&&result?.id&&S.data.events.some(e=>e.id===result.id)){
  S.event=result.id;S.tab='events';S.managementPeriod='all';S.managementPublication='all';S.managementQuery='';render();
 }
 return result;
};
const managementOverview=staffOverview;
staffOverview=function(){
 if(!managementAllowed())return managementOverview();
 return '<div class="managementDashboardActions"><button type="button" class="btn primary" data-action="edit-event" data-id="">+ '+t('新增活動','New event')+'</button><button type="button" class="btn soft" data-tab="events">'+t('管理活動','Manage events')+'</button><button type="button" class="btn soft" data-tab="attendance">'+t('比較場次出席','Compare sessions')+'</button></div>'+managementOverview();
};
document.addEventListener('input',ev=>{if(ev.target.id!=='managementSearch'||!managementAllowed())return;S.managementQuery=ev.target.value;$('#managementRows').innerHTML=managementRows();});
document.addEventListener('change',ev=>{if(!managementAllowed()||!['managementPeriod','managementPublication'].includes(ev.target.id))return;S[ev.target.id]=ev.target.value;$('#managementRows').innerHTML=managementRows();});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-management-event]');if(!b||S.busy||!managementAllowed())return;const id=b.dataset.managementEvent;if(!S.data.events.some(e=>e.id===id))return;S.event=id;S.tab='learners';S.q='';S.category='all';S.attendance='all';render();});
if(S.page==='staff')render();
