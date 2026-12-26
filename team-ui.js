/* Interactive team planner. The page stores plans and overrides only in localStorage. */
let teamEdit="",teamQuery="",teamEditType="P";
function teamConfig(){return {...TeamPlanner.DEFAULTS,...(state.teamSettings&&typeof state.teamSettings==="object"?state.teamSettings:{})}}
function teamMeta(){return state.teamMeta&&typeof state.teamMeta==="object"?state.teamMeta:{}}
function teamAll(k,min=0){return TeamPlanner.inventory(state.cards?.[k],teamMeta(),min)}
function teamOption(v,label,selected){return '<option value="'+E(v)+'" '+(String(selected)===String(v)?"selected":"")+'>'+E(label)+'</option>'}
function teamSelect(id,items,value){return '<select id="'+id+'">'+items.map(([v,l])=>teamOption(v,l,value)).join("")+'</select>'}
const teamRarity=["未知","N","R","SR","SSR","UR"];
function teamLabel(c){return c.name+" · "+c.cardName+" · "+(c.attr||"未知色")+" · "+teamRarity[c.rb]+" "+(c.breaks===null?"?":c.breaks+"凸")}
function teamWiki(c){
  if(c.dbProfile?.sourceUrl?.startsWith("https://wikiwiki.jp/"))return c.dbProfile.sourceUrl;
  const list=c.type==="S"?"サポートアイドル一覧":"プロデュースアイドル一覧";
  if(!c.raw.name||!c.jp)return "https://wikiwiki.jp/shinycolors/"+encodeURIComponent(list);
  const card=String(c.raw.name).replace(/【/g,"〖").replace(/】/g,"〗").replace(RegExp(c.jp.replace(/[.*+?^\x24{}()|[\]\\]/g,"\\$&")+"$"),"");
  const title=card.includes("〖")?card+c.jp:"〖"+card+"〗"+c.jp;
  return "https://wikiwiki.jp/shinycolors/"+encodeURIComponent(title.replace(/〖/g,"【").replace(/〗/g,"】"));
}
function teamCardOptions(cards,id,none="不指定"){
  return teamOption("",none,id)+cards.sort((a,b)=>a.name.localeCompare(b.name,"zh-CN")||b.rb-a.rb||(b.breaks??0)-(a.breaks??0)).map(c=>teamOption(c.cardId,teamLabel(c),id)).join("");
}
function teamTitle(c){
  const raw=c.source==="基础数值推测"?"数值推测":c.source;
  const info=typeof cardAbilityBadge==="function"?cardAbilityBadge(c):"";
  return '<div class="team-card-title"><b>'+E(c.name)+'</b> <span class="pill">'+E(c.attr||"未知色")+'</span> <span class="pill">'+E(teamRarity[c.rb])+' '+E(c.breaks===null?"?凸":c.breaks+"凸")+'</span></div><p>'+E(c.cardName)+'</p><small class="muted">'+E(TeamPlanner.UNIT_NAMES[c.unit]||"组合待核")+' · '+E(raw)+(c.inspiration?' · 灵感 '+E(c.inspiration):"")+'</small>'+info+'<div class="source"><a href="'+E(teamWiki(c))+'" target="_blank" rel="noopener noreferrer">Wiki 卡片详情</a> · <button class="link small" data-team-edit="'+E(c.cardId)+'" data-team-kind="'+E(c.type)+'">校正卡片</button></div>';
}
function teamReason(c,role,q){
  const list=[];
  if(c.attr===q.color)list.push("符合"+q.color+"主色");else if(c.attr==="ALL")list.push("三色");else if(c.attr)list.push("异色候补，须核对本色刀/Buff");else list.push("属性不明，低置信度");
  if(c.breaks!==null)list.push(c.breaks+"凸");
  if(role==="CE")list.push(c.tags.includes("memory")?"已标记思出":"需确认思出追击、倍率、条件");
  else if(role==="LE")list.push(c.tags.includes("buff")?"已标记被动":"需确认金/虹Buff");
  else if(role===q.color)list.push("主输出位");
  else list.push("挂件/联动位");
  if(c.unitNeed)list.push("有≥"+c.unitNeed+"组合的技能条件");
  if(c.tags.length)list.push(c.tags.map(t=>TeamPlanner.TAGS[t]).join(" / "));
  return E(list.join(" · "));
}
function teamResults(q,p,s){
  const min=Number(q.minimum)||0;
  if(q.mode==="fes"){
    const candidates=teamAll("P",min);
    const r=TeamPlanner.recommendFes(candidates,q);
    if(!r.plans.length)return '<div class="notice warn">当前可分析的 P卡 '+r.eligible+' 张，无法组成五名不同角色。导入完整库存或校正主色；也可开启「允许未知属性」查看低置信初筛。</div>';
    return (!r.exact?'<div class="notice warn">现有可分析卡片不足以满足组合筛选。本次展示最接近的候选，不是符合该条件的队伍。</div>':"")+r.plans.map((plan,i)=>{
      const u=plan.units,groupDesc=Object.entries(u.counts).map(([id,n])=>E(TeamPlanner.UNIT_NAMES[id])+" ×"+n).join(" / ");
      const unknown=plan.cards.filter(c=>!c.attr||c.source==="基础数值推测").length;
      const unmet=plan.cards.filter(c=>c.unitNeed>u.count);
      const link=u.full.length?u.full.map(id=>TeamPlanner.UNIT_NAMES[id]).join("、"):"未发现完整组合";
      return '<section class="card team-plan"><div class="row space"><h3>候选 '+(i+1)+' · '+E(q.color)+'</h3><span class="pill '+(unknown?"orange":"green")+'">'+(unknown?"含 "+unknown+" 张待核":"属性已知")+'</span></div><div class="grid3"><div class="metric"><strong>'+u.count+'</strong><small>已确认组合数</small></div><div class="metric"><strong>'+u.bonus+'/5</strong><small>同组合补正覆盖</small></div><div class="metric"><strong>'+Math.round(plan.index)+'</strong><small>本站初筛指数*</small></div></div><p>'+groupDesc+'</p><p class="muted">完整组合：'+E(link)+'；同组合至少2人时该成员全基值+20%，不是3组配队的固定额外分。</p>'+(unmet.length?'<div class="notice warn">未满足技能标记的组合条件：'+E(unmet.map(c=>c.name).join("、"))+'</div>':"")+'<div class="team-slots">'+plan.cards.map((c,j)=>'<article class="team-slot"><span class="team-pos">'+E(plan.roles[j])+'</span>'+teamTitle(c)+'<p class="muted">'+teamReason(c,plan.roles[j],q)+'</p><div class="row"><button class="secondary small" data-team-train="'+E(c.cardId)+'">配育成S卡</button><button class="secondary small" data-team-book="'+E(plan.roles[j])+'">该位置合书</button></div></article>').join("")+'</div><button data-team-save="'+i+'" class="small">保存此配队</button></section>'
    }).join("");
  }
  const active=p.find(c=>c.cardId===q.produce)||null;
  const r=TeamPlanner.recommendSupport(teamAll("S",min),q,active);
  const count=Object.entries(r.target||{}).map(([k,v])=>k+"×"+v).join(" / ");
  return (active?'<p class="notice">育成对象：'+E(teamLabel(active))+'。已排除同角色S卡。</p>':'<p class="notice warn">尚未选择育成对象；这些是通用候选，请选 P卡后排除同角色支援。</p>')+(count?'<div class="notice">目标灵感构成：'+E(count)+'。灵感色不是 S卡主属性；未知灵感不会自动猜测。</div>':"")+(!r.plans.length?'<div class="notice warn">只有 '+r.eligible+' 张符合条件的支援卡，无法组成五名不同角色。请导入/校正库存与灵感。</div>':r.plans.map((b,i)=>'<section class="card team-plan"><div class="row space"><h3>育成候选 '+(i+1)+'</h3><span class="pill '+(r.target&&b.coverage.missing.length?"orange":"green")+'">'+(r.target?"灵感匹配 "+b.coverage.matched+"/5":"育成初筛")+'</span></div>'+(r.target&&b.coverage.missing.length?'<p class="notice warn">尚缺：'+E(b.coverage.missing.join("、"))+'</p>':"")+'<div class="team-slots">'+b.cards.map(c=>'<article class="team-slot"><span class="team-pos">S</span>'+teamTitle(c)+'<p class="muted">等级 '+E(c.level??"未知")+' · '+(c.tags.length?E(c.tags.map(t=>TeamPlanner.TAGS[t]).join(" / ")):"暂无已解锁的支援技能记录，请核对等级/灵感")+'</p></article>').join("")+'</div><button data-team-save="'+i+'" class="small">保存此配队</button></section>').join(""));
}
function teamEditor(cards){
  const filtered=cards.filter(c=>!teamQuery||teamLabel(c).toLowerCase().includes(teamQuery.toLowerCase()));
  let c=cards.find(c=>c.cardId===teamEdit);
  const m=c&&Object.prototype.hasOwnProperty.call(teamMeta(),c.cardId)?(teamMeta()[c.cardId]||{}):{};
  return '<section class="card"><h3>卡片能力校正</h3><p class="muted">用于补齐列表没有提供的主色、实际技能类别与GRAD灵感。这里只记确认过的事实，可用Wiki或游戏卡片详情核对；不会改变游戏数据。</p><div class="filters"><input id="teamFilter" type="search" placeholder="按角色/卡名搜索" value="'+E(teamQuery)+'"><button id="teamFind" class="small">筛选</button>'+teamSelect("teamKind",[["P","P卡"],["S","S卡"]],teamEditType)+'</div><select id="teamEditCard">'+teamCardOptions(filtered,teamEdit,"选择已拥有卡片")+'</select>'+(c?'<div class="section">'+teamTitle(c)+'<div class="statgrid"><label class="stack">确认主色 '+teamSelect("teamEditAttr",[["","使用采集/推测值"],...TeamPlanner.COLORS.map(x=>[x,x]),["ALL","三色"]],m.attr||"")+'</label><label class="stack">GRAD灵感 '+teamSelect("teamEditInspiration",[["","未标记"],...TeamPlanner.INS.map(x=>[x,x])],m.inspiration||"")+'</label><label class="stack">技能要求组合数 '+teamSelect("teamEditNeed",[["0","未标记"],["1","≥1"],["2","≥2"],["3","≥3"],["4","≥4"],["5","≥5"]],m.unitNeed||0)+'</label></div><div class="switches">'+Object.entries(TeamPlanner.TAGS).map(([k,label])=>'<label><input type="checkbox" data-team-tag="'+k+'" '+(c.tags.includes(k)?"checked":"")+'> '+E(label)+'</label>').join("")+'</div><button class="small" id="teamSaveMeta">保存校正</button> <button class="secondary small" id="teamClearMeta">清除校正</button></div>':"")+'</section>';
}
function teamPage(){
  const q=teamConfig(),p=teamAll("P"),s=teamAll("S"),all=q.mode==="fes"?p:s;
  const insufficient=all.filter(c=>!c.attr).length;
  const saved=Array.isArray(state.savedTeams)?state.savedTeams:[];
  return '<div class="card"><div class="row space"><div><h2>配队工作台</h2><p class="muted">根据已有卡库生成候选、校正能力和保存队伍。' + (typeof CardDB!=="undefined"?(CardDB.counts().ready?'<br>公开卡库 '+CardDB.counts().api+' 张；API详情 '+CardDB.counts().details+' 张，其他采用Wiki或标记待补':'<br>公开卡片库加载中…'):"") +'</p></div><button data-tab="cards" class="secondary small">我的P/S卡</button><button id="teamToPriority" class="secondary small">按主色推荐刷取</button><label for="import" class="button secondary small">导入库存</label></div><div class="role"><button data-team-mode="fes" class="'+(q.mode==="fes"?"active":"")+'">Grade Fes</button><button data-team-mode="support" class="'+(q.mode==="support"?"active":"")+'">育成 / 刷取支援</button></div><div class="grid3"><div class="metric"><strong>'+p.length+'</strong><small>已识别P卡</small></div><div class="metric"><strong>'+s.length+'</strong><small>已识别S卡</small></div><div class="metric"><strong>'+insufficient+'</strong><small>当前类型属性未知</small></div></div><div class="statgrid section"><label class="stack">主色 '+teamSelect("teamColor",TeamPlanner.COLORS.map(x=>[x,x]),q.color)+'</label><label class="stack">最低稀有度 '+teamSelect("teamMin",[["0","不限"],["3","SR+"],["4","SSR+"],["5","UR"]],q.minimum)+'</label></div>'+(q.mode==="fes"?'<div class="statgrid"><label class="stack">组合结构 '+teamSelect("teamUnit",[["any","自动平衡"],["three","至少3个组合"],["two","恰好2个组合"],["pure","纯组"],...TeamPlanner.UNIT_NAMES.slice(1).map((n,i)=>[String(i+1),n+" 核心≥2"])],q.unit)+'</label><label class="stack">规则 '+teamSelect("teamRule",[["normal","通用筛选"],["jan2027","2027/1/1-12 预告规则"]],q.rule)+'</label></div><label class="stack">锁定CE（可选）<select id="teamCenter">'+teamCardOptions(p,q.center,"自动选择")+'</select></label>'+(q.rule==="jan2027"?'<div class="notice">预告：6回合；Vo单点+100×3，Da/Vi在对应评委倍率UP状态下打击，各+300×2。仅提高已标记倍率UP及单体卡的优先级，不假定满足加分。</div>':""):'<div class="statgrid"><label class="stack">育成模式 '+teamSelect("teamScenario",[["halo","say Halo"],["step","STEP"],["grad","GRAD 刷取词条"],["wing","WING"]],q.scenario)+'</label>'+(q.scenario==="grad"?'<label class="stack">目标词条路线 '+teamSelect("teamGrad",[["balanced","6% / 无暇 / 专家"],["hard","LE气力（3色偏+2Me）"],["ce","CE三圈（3色偏+1异色+1Me）"],["ace","CE王牌（4色偏+1Me）"],["rom","浪漫 / GRAD昂扬 / LE三圈"],["me5","血上限/心理专家（5Me）"]],q.grad)+'</label>':"")+'</div><label class="stack">育成对象 P卡<select id="teamProduce">'+teamCardOptions(p,q.produce,"不指定")+'</select></label>')+'<label class="check-row"><input type="checkbox" id="teamUnknown" '+(q.allowUnknown?"checked":"")+'> 允许未知主色 / 灵感参与低置信初筛</label><p class="muted">*指数仅用于候选排序，不是Fes伤害或得分。卡库只含P/S原卡，尚非完成育成的Fes偶像；数据库已参与主动、被动、思出、支援技能评分。未核实或条件不明的能力不按满收益计算。</p></div><div class="grid team-grid"><div>'+teamResults(q,p,s)+'</div><div>'+teamEditor(teamEditType==="S"?s:p)+'<section class="card section"><h3>已保存队伍</h3>'+(saved.length?saved.map(x=>'<div class="book-card"><div class="row space"><b>'+E(x.title)+'</b><button class="secondary small" data-team-delete="'+E(x.id)+'">移除</button></div><p>'+E((x.members||[]).map(m=>m.name+" "+m.card).join(" / "))+'</p></div>').join(""):'<p class="muted">推荐结果可保存到本地备份。</p>')+'</section></div></div><div class="notice">参考：[日文Wiki] <a href="https://wikiwiki.jp/shinycolors/フェス" target="_blank" rel="noopener noreferrer">Fes配队</a> · <a href="https://wikiwiki.jp/shinycolors/フェスアイドル育成" target="_blank" rel="noopener noreferrer">Fes育成</a> · <a href="https://note.com/myuu_tro/n/n9d790a143d92" target="_blank" rel="noopener noreferrer">ひるね GRAD刷取</a>。无额外联网请求；原始账号数据不会上传。</div>';
}
function bindTeam(){
  const q=teamConfig();
  document.querySelectorAll("[data-card-db-select]").forEach(e=>e.onclick=()=>{cardDbSelected=e.dataset.cardDbSelect;selectTab("carddb")});
  on("#teamToPriority","click",()=>{state.color=q.color;farmPriorityScope="team";selectTab("priority")});
  const update=(key,value)=>{state.teamSettings={...q,[key]:value};render()};
  const keys={teamColor:"color",teamMin:"minimum",teamUnit:"unit",teamRule:"rule",teamCenter:"center",teamProduce:"produce",teamScenario:"scenario",teamGrad:"grad",teamUnknown:"allowUnknown"};
  for(const [id,k] of Object.entries(keys))on("#"+id,"change",e=>update(k,e.target.type==="checkbox"?e.target.checked:e.target.value));
  document.querySelectorAll("[data-team-mode]").forEach(e=>e.onclick=()=>{teamEditType=e.dataset.teamMode==="fes"?"P":"S";teamEdit="";update("mode",e.dataset.teamMode)});
  on("#teamFind","click",()=>{teamQuery=$("#teamFilter").value;render()});
  on("#teamFilter","keydown",e=>{if(e.key==="Enter"){teamQuery=e.target.value;render()}});
  on("#teamKind","change",e=>{teamEditType=e.target.value;teamEdit="";teamQuery="";render()});
  on("#teamEditCard","change",e=>{teamEdit=e.target.value;render()});
  document.querySelectorAll("[data-team-edit]").forEach(e=>e.onclick=()=>{teamEdit=e.dataset.teamEdit;teamEditType=e.dataset.teamKind||"P";teamQuery="";render();$("#teamEditCard")?.scrollIntoView({behavior:"smooth",block:"center"})});
  on("#teamSaveMeta","click",()=>{if(!teamEdit)return;const rec={attr:$("#teamEditAttr").value,inspiration:$("#teamEditInspiration").value,unitNeed:+$("#teamEditNeed").value||0,tags:[...document.querySelectorAll("[data-team-tag]:checked")].map(n=>n.dataset.teamTag)};state.teamMeta={...teamMeta(),[teamEdit]:rec};render();toast("已保存卡片校正")});
  on("#teamClearMeta","click",()=>{const c={...teamMeta()};delete c[teamEdit];state.teamMeta=c;render()});
  document.querySelectorAll("[data-team-train]").forEach(e=>e.onclick=()=>{state.teamSettings={...q,mode:"support",produce:e.dataset.teamTrain};teamEditType="S";teamEdit="";render()});
  document.querySelectorAll("[data-team-book]").forEach(e=>e.onclick=()=>{const pos=e.dataset.teamBook;state.role=pos==="CE"?"CE":pos==="LE"?"LE":pos===q.color?"single":"support";state.color=q.color;const tar=target();state.settings.twa=tar.includes("twa3")?"twa3":tar.includes("twa10")?"twa10":"";state.settings.tail=tar.includes("tail");selectTab("plan")});
  document.querySelectorAll("[data-team-save]").forEach(e=>e.onclick=()=>{const p=teamAll("P"),min=Number(q.minimum)||0;const out=q.mode==="fes"?TeamPlanner.recommendFes(teamAll("P",min),q):TeamPlanner.recommendSupport(teamAll("S",min),q,p.find(c=>c.cardId===q.produce));const plan=out.plans[+e.dataset.teamSave];if(!plan)return;state.savedTeams=[...(Array.isArray(state.savedTeams)?state.savedTeams:[]),{id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:(q.mode==="fes"?"Fes "+q.color:"育成 "+q.scenario+" "+q.color)+" · "+new Date().toLocaleDateString(),members:plan.cards.map(c=>({id:c.cardId,name:c.name,card:c.cardName})),settings:{...q}}].slice(-50);render();toast("已保存至本地")});
  document.querySelectorAll("[data-team-delete]").forEach(e=>e.onclick=()=>{state.savedTeams=(Array.isArray(state.savedTeams)?state.savedTeams:[]).filter(t=>t.id!==e.dataset.teamDelete);render()});
}
