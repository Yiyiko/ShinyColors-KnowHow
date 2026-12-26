/* Farm priority: original heuristics; actual acquisition is random. */
const FarmPriority=(()=>{
  const difficulty={
    mem5:2,mem3:2,head:1,tail:1,wing3:2,grad6:5,perfect:5,expert:3,ce3:5,le3:5,leEnergy:5,rom:4,tough:3,mentalist:3,quick:3,spurt:3,riseG:2,
    aceVo:4,aceDa:4,aceVi:4,vo3:4,da3:4,vi3:4,spotVi:4,leSwap:2,popular:2,all1:2,all2:3,memHigh:2,memLow:2,slow:2,start:2
  };
  const routes={
    grad6:"balanced",perfect:"balanced",expert:"balanced",ce3:"ce",leEnergy:"hard",le3:"rom",rom:"rom",riseG:"rom",tough:"me5",mentalist:"me5",spurt:"me5",quick:"me5",aceVo:"ace",aceDa:"ace",aceVi:"ace"
  };
  const priorityNames={first:"优先刷取",next:"第二批 / 强化期",later:"暂缓 / 高难补项",purify:"已有Lv5+ · 提纯合书",finish:"终合生成 / 条件",review:"待核实"};
  function getTargets(roles){const usage={};for(const group of roles)for(const id of new Set(group||[]))usage[id]=(usage[id]||0)+1;return usage}
  function rate(terms,roles,books,manualLevels={},generatedIds=[],context={}){
    const usage=getTargets(roles),gen=new Set(generatedIds),total=roles.length||1;
    const result=[];
    for(const t of terms){
      const count=usage[t.id]||0;if(!count)continue;
      const sources=(books||[]).filter(b=>Number(b.terms?.[t.id]||0)>0).map(b=>({id:b.id,name:b.name,protected:b.protected===true,level:Number(b.terms[t.id])})).sort((a,b)=>b.level-a.level);
      const level=sources[0]?.level||0,tracked=Number(manualLevels[t.id]||0);
      const lv=Math.max(level,tracked);
      const hard=difficulty[t.id]||((t.mode==="GRAD"&&t.priority>=3)?3:2);
      // Shared, core, or frequently reused abilities take priority. Rare routes are deferred unless essential.
      const importance=(5-(Number(t.priority)||2))*9+Math.min(count,5)*10+(t.group==="回忆"?10:0)+(t.group==="基础"?7:0)+(t.group==="适正"&&count===1?2:0);
      const uncertainty=t.mode==="待校对"||t.id.startsWith("game-");
      let score=Math.round(importance+(lv===0?20:lv<5?12:0)-hard*6);
      let tier=uncertainty?"review":gen.has(t.id)||t.mode==="暮光"||t.id==="head"||t.id==="tail"?"finish":level>=5?"purify":tracked>=5&&level<5?"review":score>=48?"first":score>=30?"next":"later";
      if(tier==="finish")score=0;
      const reasons=[];
      if(count>1)reasons.push(count+"/"+total+" 个目标位置共用");
      if(level>=5)reasons.push("已有实物Lv"+level);
      else if(lv>0)reasons.push((level?"实物最高Lv"+level+"；":"")+(tracked>level?"手工记录Lv"+tracked+"；":"")+"完成前仍需确认/补高等级");
      else reasons.push("未录入来源书");
      if(hard>=4)reasons.push("高难路线，优先等强化期");
      if(tier==="finish")reasons.push(t.mode==="暮光"?"对应暮光P最终育成":"按终合条件预留槽位，不盲刷");
      if(tier==="review")reasons.push("手工登记或未映射，需检查实际书");
      if(context.partial)reasons.push("库存不完整，缺少仅代表当前记录");
      result.push({id:t.id,term:t,count,total,level,tracked,lv,hard,score,tier,reasons,sources,gradRoute:routes[t.id]||"balanced"});
    }
    const order=["first","next","later","purify","finish","review"];
    return result.sort((a,b)=>order.indexOf(a.tier)-order.indexOf(b.tier)||b.score-a.score||b.count-a.count||a.hard-b.hard||a.id.localeCompare(b.id));
  }
  return {rate,getTargets,priorityNames,difficulty,routes};
})();
if(typeof module==="object"&&module.exports)module.exports=FarmPriority;
let farmPriorityScope="team",farmPriorityMode="",farmPriorityMissing=false;
function priorityRoles(){
  if(farmPriorityScope==="position")return [target()];
  const c=state.color;
  return ["CE","LE","single","support","support"].map(r=>state.plans[r+"-"+c]??preset(r,c));
}
function priorityPage(){
  const roles=priorityRoles(),status=state.captureStatus?.books,partial=status?.complete!==true;
  const rows=FarmPriority.rate(T,roles,state.books,state.levels,generated(),{partial});
  const shown=rows.filter(x=>(!farmPriorityMode||x.term.mode===farmPriorityMode)&&(!farmPriorityMissing||["first","next","later"].includes(x.tier)));
  const labels=FarmPriority.priorityNames;
  const tiers=["first","next","later","purify","finish","review"];
  const cards=tiers.map(k=>{const list=shown.filter(x=>x.tier===k);if(!list.length)return "";return '<section class="card section"><div class="row space"><h3>'+E(labels[k])+'</h3><span class="pill">'+list.length+'</span></div>'+list.map(x=>'<div class="book-card"><div class="row space"><b>'+E(x.term.n)+' '+pill(x.term.mode)+'</b><span class="pill '+(x.level>=5?"green":x.tier==="first"?"orange":"")+'">'+(x.level?"Lv"+x.level:"未录入")+'</span></div><div class="jp">'+E(x.term.j)+'</div><p>'+E(x.term.fx)+'</p><p class="muted">'+E(x.reasons.join(" · "))+(x.term.mode==="GRAD"?" · 经验难度 "+"★".repeat(x.hard):"")+'</p><div class="notice">'+E(x.term.how)+(x.term.req?'<br>前置：'+E(x.term.req):"")+(x.term.cost?'<br>灵感：'+E(x.term.cost):"")+'</div>'+(x.sources.length?'<p>来源书（'+x.sources.length+'）：'+x.sources.slice(0,3).map(s=>E(s.name)+' Lv'+s.level+(s.protected?"（保护）":"")).join("、")+'</p>':"")+(x.term.mode==="GRAD"?'<button class="secondary small" data-priority-train="'+E(x.id)+'">为该词条配育成S卡</button>':"")+'</div>').join("")+'</section>'}).join("");
  return '<div class="card"><div class="row space"><h2>刷取优先度</h2><button class="secondary small" data-tab="farm">查看刷取清单</button></div><p class="muted">按目标用途、已有实物技能书Lv、跨位置复用和刷取难度分阶；不把手工标记当成实物库存。指数仅用于排序，随机继承不保证。</p><div class="role"><button data-priority-scope="team" class="'+(farmPriorityScope==="team"?"active":"")+'">整队5位置</button><button data-priority-scope="position" class="'+(farmPriorityScope==="position"?"active":"")+'">当前 '+E(roleNames[state.role])+'</button></div><div class="filters"><select id="priorityColor">'+["Vo","Da","Vi"].map(v=>'<option '+sel(state.color,v)+'>'+v+'</option>').join("")+'</select><select id="priorityMode"><option value="">全部剧本</option>'+MODES.map(m=>'<option '+sel(farmPriorityMode,m)+'>'+E(m)+'</option>').join("")+'</select><label><input id="priorityMissing" type="checkbox" '+(farmPriorityMissing?"checked":"")+'> 仅看缺项/低Lv</label></div><div class="grid3"><div class="metric"><strong>'+rows.filter(r=>r.tier==="first").length+'</strong><small>优先刷取</small></div><div class="metric"><strong>'+rows.filter(r=>r.tier==="purify").length+'</strong><small>已有Lv5+可合</small></div><div class="metric"><strong>'+rows.filter(r=>r.tier==="finish").length+'</strong><small>终合生成/条件</small></div></div>'+(partial?'<div class="notice warn">技能书库存尚未验证完整，未录入不等于游戏中没有；导入完整JSON后再作为最终刷取清单。</div>':'<div class="notice">已导入且采集数量一致；仍请核对实际卡库。</div>')+'</div>'+cards;
}
function bindPriority(){
  document.querySelectorAll("[data-priority-scope]").forEach(b=>b.onclick=()=>{farmPriorityScope=b.dataset.priorityScope;render()});
  on("#priorityColor","change",e=>{state.color=e.target.value;render()});
  on("#priorityMode","change",e=>{farmPriorityMode=e.target.value;render()});
  on("#priorityMissing","change",e=>{farmPriorityMissing=e.target.checked;render()});
  document.querySelectorAll("[data-priority-train]").forEach(b=>b.onclick=()=>{let id=b.dataset.priorityTrain;let color=id.startsWith("ace")&&["Vo","Da","Vi"].includes(id.slice(3))?id.slice(3):state.color;state.teamSettings={...teamConfig(),mode:"support",scenario:"grad",grad:FarmPriority.routes[id]||"balanced",color};teamEditType="S";teamEdit="";selectTab("team")});
}
