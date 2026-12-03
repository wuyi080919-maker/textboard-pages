const CATEGORIES=[
  {id:"whatsapp",name:"首次联系",icon:"◉",hint:"首次联系话术"},
  {id:"instagram",name:"二次联系",icon:"◎",hint:"二次联系话术"},
  {id:"wechat",name:"Tik/Ins等社媒",icon:"💬",hint:"TikTok、Instagram等社媒话术"},
  {id:"professional",name:"专业回复",icon:"✦",hint:"专业商务回复话术"},
  {id:"common",name:"所有回复",icon:"✦",hint:"查看所有分类的回复词条"}
];
const LANGUAGE_OPTIONS=[
  ["英语","全球"],["俄语","俄罗斯、中亚、白俄罗斯"],["法语","西非、中非、北非"],["伊朗波斯语","伊朗"],
  ["印地语","印度"],["西班牙语","拉丁美洲"],["标准阿拉伯语","中东、北非"],["孟加拉语","孟加拉国"],
  ["葡萄牙语","巴西、安哥拉、莫桑比克"],["印度尼西亚语","印度尼西亚"],["乌尔都语","巴基斯坦"],["德语","德国、奥地利、瑞士等"],
  ["日语","日本"],["土耳其语","土耳其"],["斯瓦希里语","肯尼亚、坦桑尼亚等东非市场"],["越南语","越南"],
  ["波兰语","波兰及中东欧市场"],["罗马尼亚语","罗马尼亚、摩尔多瓦"],["捷克语","捷克"],["匈牙利语","匈牙利"],["塞尔维亚语","塞尔维亚及巴尔干市场"],
  ["韩语/韩国","韩国"],["泰语","泰国"],["缅甸语","缅甸"],["阿富汗达里语","阿富汗"],["老挝语","老挝"],
  ["韩语/朝鲜","朝鲜"],["高棉语","柬埔寨"],["蒙古语","蒙古国"],["格鲁吉亚语","格鲁吉亚"]
];
const LANGUAGES=LANGUAGE_OPTIONS.map(item=>item[0]);
let currentPage="whatsapp",settingsReturnPage="whatsapp",searchText="",toastTimer,groupsById={},variantsById={},currentGroups=[],expandedGroups=new Set();
const $=id=>document.getElementById(id);
const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));
const category=id=>CATEGORIES.find(item=>item.id===id)||CATEGORIES.find(item=>item.id==="common");

async function api(path,options={}){
  if(window.TEXTBOARD_PAGES_MODE&&window.textboardLocalApi)return window.textboardLocalApi(path,options);
  const response=await fetch(`/api${path}`,{headers:{"Content-Type":"application/json",...(options.headers||{})},...options});
  const data=await response.json().catch(()=>({detail:"服务响应异常"}));
  if(!response.ok)throw new Error(data.detail||"请求失败");
  return data;
}
function showToast(message){const node=$("toast");node.textContent=message;node.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),1900)}
function renderNav(){$("bottom-nav").innerHTML=CATEGORIES.map(item=>`<button class="nav-button ${currentPage===item.id?"active":""}" onclick="openCategory('${item.id}')"><span class="nav-icon">${item.icon}</span><span>${esc(item.name)}</span></button>`).join("")}
function updateTopbar(){const action=$("topbar-action");if(action)action.hidden=currentPage!=="common"}
function showHome(){openCategory("whatsapp")}
async function openCategory(id){currentPage=id;searchText="";renderNav();updateTopbar();await renderCategory(id)}
function openSettings(){if(currentPage==="settings"||currentPage==="trash")return;settingsReturnPage=currentPage==="home"?"whatsapp":currentPage;currentPage="settings";renderNav();updateTopbar();renderSettings()}
function backFromSettings(){if(currentPage==="trash"){currentPage="settings";renderNav();renderSettings();return}currentPage=settingsReturnPage==="settings"||settingsReturnPage==="trash"?"whatsapp":settingsReturnPage;renderNav();renderCategory(currentPage)}
async function renderSettings(){$("content").innerHTML='<section class="category-header"><span class="platform-icon">⚙</span><div><h1>设置</h1><p>查看数据、同步备份和管理回收站</p></div></section><button class="settings-back" onclick="backFromSettings()">‹ 返回上一页</button><section class="settings-list"><div class="setting-panel"><b>当前数据</b><div id="setting-stats" class="setting-stats">正在读取…</div></div><div class="setting-panel"><b>数据包同步</b><p>数据只保存在当前浏览器，不会上传。手机和电脑不会自动同步，请用数据包手动传递；导入会覆盖当前浏览器数据，含回收站，请先导出备份。</p><div class="setting-actions"><button class="primary-button" onclick="exportDataPackage()">导出数据包</button><button class="secondary-button" onclick="document.getElementById(&quot;backup-file&quot;).click()">导入数据包</button><input id="backup-file" class="hidden" type="file" accept=".json,application/json" onchange="importDataPackage(this.files[0]);this.value=null"></div></div><button class="setting-row" onclick="openTrash()"><span><b>回收站</b><small>恢复已删除的抬头卡片和词条，或永久删除</small></span><strong>打开　›</strong></button></section>';try{const stats=await api("/stats");const target=$("setting-stats");if(target)target.textContent=stats.groups+" 个抬头卡片　·　"+stats.variants+" 条词条"}catch(error){const target=$("setting-stats");if(target)target.textContent="统计暂时无法读取"}}
async function exportDataPackage(){try{const pack=await api("/backup/export");const blob=new Blob([JSON.stringify(pack,null,2)],{type:"application/json;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="文字板数据包-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);showToast("数据包已导出")}catch(error){showToast(error.message)}}
async function importDataPackage(file){if(!file)return;try{const pack=JSON.parse(await file.text());const groupCount=Array.isArray(pack.groups)?pack.groups.length:0;const variantCount=Array.isArray(pack.groups)?pack.groups.reduce((sum,group)=>sum+(Array.isArray(group.variants)?group.variants.length:0),0):0;if(!confirm("将导入 "+groupCount+" 个抬头卡片、"+variantCount+" 条词条，并完整覆盖当前数据（含回收站）。此操作会覆盖当前浏览器数据。请确认已导出备份后继续。继续吗？"))return;const result=await api("/backup/import",{method:"POST",body:JSON.stringify(pack)});showToast("已导入 "+result.imported_groups+" 个抬头卡片、"+result.imported_variants+" 条词条");await renderSettings()}catch(error){showToast("导入失败："+error.message)}}
async function openTrash(){currentPage="trash";renderNav();updateTopbar();await renderTrash()}
async function renderTrash(){let data={groups:[],variants:[]};try{data=await api("/trash")}catch(error){showToast(error.message)}const groupRows=data.groups.map(group=>'<article class="trash-row"><div><b>'+esc(group.title)+'</b><small>抬头卡片 · '+esc(category(group.category).name)+' · '+group.variant_count+' 条词条 · 删除于 '+esc(new Date(group.deleted_at).toLocaleString())+'</small></div><div class="trash-actions"><button class="small-action" onclick="restoreTrashGroup('+group.id+')">恢复</button><button class="small-action danger" onclick="deleteTrashGroup('+group.id+')">永久删除</button></div></article>').join("");const variantRows=data.variants.map(variant=>'<article class="trash-row"><div><b>'+esc(variant.label||variant.group_title)+'</b><small>词条 · '+esc(variant.group_title)+' · '+esc(variant.chinese_text.slice(0,90))+(variant.chinese_text.length>90?"…":"")+' · 删除于 '+esc(new Date(variant.deleted_at).toLocaleString())+'</small></div><div class="trash-actions"><button class="small-action" onclick="restoreTrashVariant('+variant.id+')">恢复</button><button class="small-action danger" onclick="deleteTrashVariant('+variant.id+')">永久删除</button></div></article>').join("");$("content").innerHTML='<section class="category-header"><span class="platform-icon">♲</span><div><h1>回收站</h1><p>已删除内容可恢复；永久删除后无法找回。</p></div></section><button class="settings-back" onclick="backFromSettings()">‹ 返回设置</button><h2 class="trash-section-title">已删除的抬头卡片</h2>'+(groupRows||'<div class="empty-state">没有已删除的抬头卡片</div>')+'<h2 class="trash-section-title">已删除的词条</h2>'+(variantRows||'<div class="empty-state">没有已删除的词条</div>')}
async function restoreTrashGroup(id){try{await api('/trash/groups/'+id+'/restore',{method:"POST"});showToast("抬头卡片已恢复");await renderTrash()}catch(error){showToast(error.message)}}
async function restoreTrashVariant(id){try{await api('/trash/variants/'+id+'/restore',{method:"POST"});showToast("词条已恢复");await renderTrash()}catch(error){showToast(error.message)}}
async function deleteTrashGroup(id){if(!confirm("永久删除这个抬头卡片及其所有词条？此操作无法撤销。"))return;try{await api('/trash/groups/'+id,{method:"DELETE"});showToast("抬头卡片已永久删除");await renderTrash()}catch(error){showToast(error.message)}}
async function deleteTrashVariant(id){if(!confirm("永久删除这条词条？此操作无法撤销。"))return;try{await api('/trash/variants/'+id,{method:"DELETE"});showToast("词条已永久删除");await renderTrash()}catch(error){showToast(error.message)}}
async function getGroups(categoryId=null,q=""){
  const params=new URLSearchParams();if(categoryId)params.set("category",categoryId);if(q)params.set("q",q);
  return api(`/groups${params.size?`?${params}`:""}`);
}
function indexGroups(groups){currentGroups=groups;groupsById={};variantsById={};for(const group of groups){groupsById[group.id]=group;for(const variant of group.variants)variantsById[variant.id]=variant}}
async function renderHome(){
  currentPage="home";renderNav();let common=[];
  try{common=await getGroups("all")}catch(error){showToast(error.message)}
  indexGroups(common);
  const today=new Intl.DateTimeFormat("zh-CN",{month:"long",day:"numeric"}).format(new Date());
  $("content").innerHTML=`<section class="welcome"><div><h1>把常用文案，一点就复制</h1><p>按平台分类保存回复，聊天时快速粘贴。</p></div><span class="date-note">${today}</span></section>
    <section class="platform-grid">${CATEGORIES.slice(0,3).map(item=>`<button class="platform-card" data-category="${item.id}" onclick="openCategory('${item.id}')"><span class="platform-icon">${item.icon}</span><span><b>${esc(item.name)}</b><small>${esc(item.hint)}</small></span></button>`).join("")}</section>
    <section><div class="section-heading"><h2>常用回复</h2><button onclick="openCategory('common')">查看全部　›</button></div>${common.length?common.slice(0,3).map(groupCard).join(""):`<div class="empty-state">还没有常用回复。添加一个抬头，再在抬头下添加多条回复。</div>`}</section>`;
}
async function renderCategory(id){
  updateTopbar();
  const item=category(id);let groups=[];
  try{groups=await getGroups(id==="common"?"all":id,searchText)}catch(error){showToast(error.message)}
  if(id==="common"){const categoryOrder=new Map(CATEGORIES.map((item,index)=>[item.id,index]));groups.sort((a,b)=>(categoryOrder.get(a.category)??99)-(categoryOrder.get(b.category)??99)||a.position-b.position||a.id-b.id)}
  indexGroups(groups);
  $("content").innerHTML=`<section class="category-header category-header-compact"><button class="primary-button group-create" onclick="openGroupEditor()">＋ 新建抬头</button></section>
    <input class="search-input" value="${esc(searchText)}" placeholder="搜索抬头、中文内容或译文" oninput="searchCategory(this.value)">
    ${groups.length?groups.map(groupCard).join(""):`<div class="empty-state">这里还没有内容。点击“新建抬头”，例如“客户问是工厂还是贸易公司”。</div>`}`;
}
function groupCard(group){
  const item=category(group.category);
  const expanded=expandedGroups.has(group.id);
  const siblings=currentGroups.filter(entry=>entry.category===group.category);const siblingIndex=siblings.findIndex(entry=>entry.id===group.id);const sortDisabled=Boolean(searchText);
  return `<article class="group-card"><button class="group-pin-button" title="将整个抬头移到本分类最上方" aria-label="置顶整个抬头" ${siblingIndex===0||sortDisabled?"disabled":""} onclick="moveGroupToTop(${group.id})">↑ 置顶</button><header class="group-head"><div><span class="category-label">${esc(item.name)}</span><div class="group-title-row"><h2>${esc(group.title)}</h2><button id="toggle-group-${group.id}" class="collapse-group" onclick="toggleGroup(${group.id})">${expanded?"收起":"展开"}</button><button class="small-action group-add-action" onclick="openVariantEditor(${group.id})">＋ 添加回复</button></div></div><div class="group-actions"><button class="small-action" onclick="openGroupEditor(${group.id})">编辑抬头</button><button class="small-action danger" onclick="deleteGroup(${group.id})">删除抬头</button></div></header>
    <div id="variant-list-${group.id}" class="variant-list ${expanded?"":"hidden"}">${group.variants.length?group.variants.map((variant,index)=>variantCard(variant,index,group.variants.length)).join(""):`<div class="variant-empty">这个抬头下面还没有回复，点“添加回复”录入第一条。</div>`}</div></article>`;
}
function toggleGroup(id){const expanded=!expandedGroups.has(id);if(expanded)expandedGroups.add(id);else expandedGroups.delete(id);$("variant-list-"+id)?.classList.toggle("hidden",!expanded);const button=$("toggle-group-"+id);if(button)button.textContent=expanded?"收起":"展开"}
async function moveVariant(groupId,variantId,direction){const group=groupsById[groupId];if(!group)return;const ids=group.variants.map(variant=>variant.id);const index=ids.indexOf(variantId);const next=index+(direction==="up"?-1:1);if(index<0||next<0||next>=ids.length)return;[ids[index],ids[next]]=[ids[next],ids[index]];try{await api(`/groups/${groupId}/variants/order`,{method:"PUT",body:JSON.stringify({ids})});await refreshPage()}catch(error){showToast(error.message)}}
async function moveGroupToTop(groupId){const group=groupsById[groupId];if(!group||searchText)return;const ids=currentGroups.filter(entry=>entry.category===group.category).map(entry=>entry.id);const index=ids.indexOf(groupId);if(index<=0)return;ids.splice(index,1);ids.unshift(groupId);try{await api(`/categories/${group.category}/groups/order`,{method:"PUT",body:JSON.stringify({ids})});await refreshPage()}catch(error){showToast(error.message)}}
function variantCard(variant,index,total){
  const existingLanguages=LANGUAGES.filter(language=>String(variant.translations?.[language]||"").trim());
  const primaryLanguages=["英语","俄语","法语","标准阿拉伯语","伊朗波斯语","阿富汗达里语"];
  const languages=[...primaryLanguages.filter(language=>existingLanguages.includes(language)),...existingLanguages.filter(language=>!primaryLanguages.includes(language))];
  const shortcuts=[`<button class="language-chip chinese-chip" onclick="copyVariant(${variant.id},'中文')">中文</button>`,...languages.map(language=>`<button class="language-chip" onclick="copyVariant(${variant.id},'${language}')">${esc(languageShortName(language))}</button>`)].join("");
  const translationRows=LANGUAGES.filter(language=>String(variant.translations?.[language]||"").trim()).map(language=>translationEditorRow(variant,language)).join("");
  const picker=LANGUAGE_OPTIONS.filter(([language])=>!existingLanguages.includes(language)).map(([language,market])=>`<button class="language-option" onclick="startAddTranslation(${variant.id},'${language}')"><b>${esc(languageShortName(language))}</b><small>${esc(market)}</small></button>`).join("");
  return `<article class="variant-card"><div class="variant-head"><div>${variant.label?`<span class="variant-label">${esc(variant.label)}</span>`:""}</div><div class="variant-order-controls"><button class="variant-order-button" title="上移" aria-label="上移词条" ${index===0?"disabled":""} onclick="moveVariant(${variant.group_id},${variant.id},'up')">↑</button><button class="variant-order-button" title="下移" aria-label="下移词条" ${index===total-1?"disabled":""} onclick="moveVariant(${variant.group_id},${variant.id},'down')">↓</button></div></div>
    <div class="chinese-copy"><p>${esc(variant.chinese_text)}</p></div>
    <div class="language-chip-row">${shortcuts}</div>
    <div class="translation-tools"><button class="language-action" onclick="openVariantEditor(${variant.group_id},${variant.id})">编辑中文</button><button class="language-action" onclick="toggleTranslationManager(${variant.id})">编辑译文</button><button class="language-action" onclick="toggleLanguagePicker(${variant.id})">＋ 添加语言</button></div>
    <div id="translation-manager-${variant.id}" class="translation-manager hidden">${translationRows||`<small class="no-translations">还没有录入译文</small>`}</div>
    <div id="language-picker-${variant.id}" class="language-picker hidden"><div class="language-options-flat">${picker||`<small class="no-translations">支持的语言都已添加</small>`}</div></div><div id="new-translation-editor-${variant.id}"></div></article>`;
}
function languageShortName(language){return ({"标准阿拉伯语":"阿拉伯语","伊朗波斯语":"波斯语/伊朗","阿富汗达里语":"波斯语/阿富汗/达里语","印度尼西亚语":"印尼语"})[language]||language}
function translationDomId(id,language){return `translation-${id}-${encodeURIComponent(language)}`}
function translationEditorRow(variant,language){const key=translationDomId(variant.id,language);return `<div class="translation-edit-row"><div class="translation-edit-head"><b>${esc(languageShortName(language))}</b><button class="language-action delete" onclick="deleteTranslation(${variant.id},'${language}')">删除</button></div><textarea id="${key}-text" rows="3">${esc(variant.translations[language]||"")}</textarea><button class="language-action save" onclick="saveTranslation(${variant.id},'${language}')">保存${esc(languageShortName(language))}</button></div>`}
let searchTimer;
function searchCategory(value){searchText=value;clearTimeout(searchTimer);searchTimer=setTimeout(()=>renderCategory(currentPage),180)}
async function refreshPage(){if(currentPage==="home")await renderHome();else await renderCategory(currentPage)}
async function copyVariant(id,language){
  const variant=variantsById[id];if(!variant){showToast("找不到这条回复");return}
  const text=language==="中文"?variant.chinese_text:String(variant.translations?.[language]||"").trim();
  if(!text){showToast(`还没有填写${language}译文，点“编辑”补充`);return}
  try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{const area=document.createElement("textarea");area.value=text;area.style.position="fixed";area.style.opacity="0";document.body.appendChild(area);area.select();const copied=document.execCommand("copy");area.remove();if(!copied)throw new Error("复制失败")};showToast(`已复制${language}内容`)}catch(error){showToast(error.message)}
}
function openModal(html){$("modal-card").innerHTML=html;$("modal").classList.remove("hidden")}
function closeEditor(){$("modal").classList.add("hidden");$("modal-card").innerHTML=""}
function categoryOptions(selected){return CATEGORIES.map(item=>`<option value="${item.id}" ${item.id===selected?"selected":""}>${esc(item.name)}</option>`).join("")}
async function openGroupEditor(groupId=null){
  const group=groupId?groupsById[groupId]:null;
  if(groupId&&!group){try{indexGroups(await getGroups())}catch(error){showToast(error.message)} }
  const selected=group?.category||(currentPage!=="home"?currentPage:"whatsapp");
  openModal(`<form id="group-form" class="modal-form"><div class="modal-head"><div><small>建立回复主题</small><h2>${group?"编辑抬头":"新建抬头"}</h2></div><button type="button" class="close-button" onclick="closeEditor()">×</button></div><label>分类<select name="category">${categoryOptions(selected)}</select></label><label>抬头<input name="title" maxlength="100" value="${esc(group?.title||"")}" placeholder="例如：客户问是工厂还是贸易公司" required></label><div class="modal-actions"><button type="button" class="secondary-button" onclick="closeEditor()">取消</button><button class="primary-button">保存抬头</button></div></form>`);
  $("group-form").addEventListener("submit",async event=>{event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));try{const saved=group?await api(`/groups/${group.id}`,{method:"PUT",body:JSON.stringify(data)}):await api("/groups",{method:"POST",body:JSON.stringify(data)});closeEditor();currentPage=saved.category;renderNav();await renderCategory(saved.category);if(!group)openVariantEditor(saved.id)}catch(error){showToast(error.message)}});
}
function toggleLanguagePicker(id){const picker=$("language-picker-"+id);picker?.classList.toggle("hidden")}
function toggleTranslationManager(id){const manager=$("translation-manager-"+id);manager?.classList.toggle("hidden")}
function toggleTranslationEditor(id,language){const editor=$(translationDomId(id,language));if(editor)editor.classList.toggle("hidden")}
async function startAddTranslation(id,language){const variant=variantsById[id];if(!variant)return;if(String(variant.translations?.[language]||"").trim()){showToast("这个语言已经添加了");return}const editor=$("new-translation-editor-"+id);if(!editor)return;$("language-picker-"+id)?.classList.add("hidden");editor.innerHTML=`<div class="inline-translation-editor"><b>${esc(language)}译文</b><textarea id="new-translation-${id}" rows="3" placeholder="录入${esc(language)}译文"></textarea><div><button class="language-action save" onclick="saveNewTranslation(${id},'${language}')">保存</button><button class="language-action" onclick="cancelNewTranslation(${id})">取消</button></div></div>`;setTimeout(()=>$("new-translation-"+id)?.focus(),50)}
async function persistTranslation(id,language,value){const variant=variantsById[id];if(!variant)return;const translations={...(variant.translations||{})};if(value.trim())translations[language]=value.trim();else delete translations[language];await api(`/variants/${id}`,{method:"PUT",body:JSON.stringify({label:variant.label||"",chinese_text:variant.chinese_text,translations})});await refreshPage()}
async function saveTranslation(id,language){const input=$(translationDomId(id,language)+"-text");if(!input)return;try{await persistTranslation(id,language,input.value);showToast(`${language}译文已保存`)}catch(error){showToast(error.message)}}
async function saveNewTranslation(id,language){const input=$("new-translation-"+id);if(!input)return;if(!input.value.trim()){showToast("请先录入译文");return}try{await persistTranslation(id,language,input.value);showToast(`${language}译文已添加`)}catch(error){showToast(error.message)}}
function cancelNewTranslation(id){const editor=$("new-translation-editor-"+id);if(editor)editor.innerHTML=""}
async function deleteTranslation(id,language){if(!confirm(`删除${language}译文？`))return;try{await persistTranslation(id,language,"");showToast(`${language}译文已删除`)}catch(error){showToast(error.message)}}
async function openVariantEditor(groupId,variantId=null){
  if(!groupsById[groupId]){try{indexGroups(await getGroups())}catch(error){showToast(error.message)}}
  const group=groupsById[groupId];if(!group){showToast("找不到这个抬头");return}
  const variant=variantId?variantsById[variantId]:null;if(variantId&&!variant){showToast("找不到这条回复");return}
  openModal(`<form id="variant-form" class="modal-form"><div class="modal-head"><div><small>${esc(group.title)}</small><h2>${variant?"编辑中文词条":"添加回复方案"}</h2></div><button type="button" class="close-button" onclick="closeEditor()">×</button></div><label>方案说明（可不填）<input name="label" maxlength="80" value="${esc(variant?.label||"")}" placeholder="例如：强调长期工厂合作"></label><label>中文内容<textarea name="chinese_text" rows="6" placeholder="输入中文原文，也会显示在词条上" required>${esc(variant?.chinese_text||"")}</textarea></label><small class="editor-hint">其他语言请在词条下方点“＋ 添加语言”，每种译文可单独编辑或删除。</small><div class="modal-actions"><button type="button" class="secondary-button" onclick="closeEditor()">取消</button><button class="primary-button">保存中文词条</button></div></form>`);
  $("variant-form").addEventListener("submit",async event=>{event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));data.translations=variant?.translations||{};try{if(variant)await api(`/variants/${variant.id}`,{method:"PUT",body:JSON.stringify(data)});else await api(`/groups/${group.id}/variants`,{method:"POST",body:JSON.stringify(data)});closeEditor();showToast(variant?"中文词条已更新":"回复方案已添加");await refreshPage()}catch(error){showToast(error.message)}});
}
async function deleteGroup(id){if(!confirm("将这个抬头及其词条移入回收站？之后可以恢复。"))return;try{await api(`/groups/${id}`,{method:"DELETE"});showToast("抬头已移入回收站");await refreshPage()}catch(error){showToast(error.message)}}
async function deleteVariant(id){if(!confirm("将这条词条移入回收站？之后可以恢复。"))return;try{await api(`/variants/${id}`,{method:"DELETE"});showToast("词条已移入回收站");await refreshPage()}catch(error){showToast(error.message)}}
$("modal").addEventListener("click",event=>{if(event.target.id==="modal")closeEditor()});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeEditor()});
showHome();
