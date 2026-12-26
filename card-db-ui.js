/* Public card reference browser and planner explanations. */
let cardDbQuery="",cardDbType="",cardDbRarity="",cardDbCoverage="",cardDbSelected="",cardDbPageNo=1,cardDbLoading=false;
function loadCardDb(){
 if(cardDbLoading||CardDB.counts().ready)return;
 cardDbLoading=true;CardDB.load().then(()=>{cardDbLoading=false;if(["team","cards","carddb","priority"].includes(tab))render()});
}
function cbAttr(e){return (e.colors||[]).join("/")||"通用"}
const FX_NAMES={appeal_up:"属性Buff",damage:"Appeal",multiplier:"角色倍率UP",memory_up:"思出槽UP",memory_appeal_damage:"思出本体",heal:"回血",attention_up:"瞩目UP",attention_down:"瞩目DOWN",avoid_up:"回避率UP",passive_rate_up:"被动发动率UP",appeal_up_boost_only_by_passive:"被动效果强化",limit_break:"上限",increase_energy:"气力",energy:"气力",regenerate:"Relax",multi_chara:"指定角色历史",generate_skill:"生成技能",add_skill_changeable_count:"换牌次数",focus:"集中",direct_damage:"Appeal（兴味无视）",interest_up:"兴味UP",interest_down:"兴味DOWN",variable_damage_up:"变动倍率效果",variable_damage_down:"变动倍率效果"};
const SUP_NAMES={mastery:"Mastery",cap:"上限 Mastery",stamina:"体力 Mastery",stamina_support:"体力支援",friendship:"羁绊",facility:"设施 Mastery",place:"滞在 Mastery",perfect:"Perfect Mastery",excellent:"Excellent Boost",knowhow:"词条显现",event:"事件 Boost",rest:"休息",promise:"约定恢复",trouble:"防失败"};
const COND={attention:"瞩目度",avoid:"回避",memory:"回忆",relax:"Relax",passiveBoost:"被动强化",multiplier:"倍率UP",vocalBuff:"Vo UP",danceBuff:"Da UP",visualBuff:"Vi UP",history:"行动履历",memberPresence:"指定成员在场",generated:"技能生成",restricted:"发动限制",keyword:"关键词",center:"CE位置",leader:"LE位置",mental:"血量",stars:"星数",remove:"消去"};
function cbEffect(e){
 let kind=FX_NAMES[e.kind]||e.kind,amount=Number(e.value),value=Number.isFinite(amount)?String(amount):"未知";
 if(e.kind==="damage"||e.kind==="multiplier")value+="倍";else if(e.kind==="limit_break")value="+"+value;else if(["appeal_up","memory_up","heal","attention_up","attention_down","avoid_up","passive_rate_up","appeal_up_boost_only_by_passive","regenerate"].includes(e.kind))value+="%";
 return E(cbAttr(e)+" "+kind+" "+value+(e.max?"（最大）":"")+(e.target==="all"&&e.kind==="damage"?" 全体":"")+(e.turns>1?" / "+e.turns+"T":"")+(e.recipient&&e.recipient!=="0"?" →角色"+e.recipient:"")+(e.conditional?"（条件）":"")+(e.ignore?" 兴味无视":""));
}
function cbConditions(c){
 if(!c)return "";let a=[];
 if(c.unitsMin)a.push("至少"+c.unitsMin+"组合");
 if(c.minTurn)a.push(c.minTurn+"T以后");
 if(c.maxTurn)a.push(c.maxTurn+"T以内");
 if(c.mentalMin!==undefined)a.push("Me≥"+c.mentalMin+"%");if(c.mentalMax!==undefined)a.push("Me≤"+c.mentalMax+"%");
 a.push(...(c.flags||[]).map(x=>COND[x]||x));if(!a.length&&c.conditional)a.push("有条件，需查看原卡详情");
 return E(a.join(" · "))
}
function cbPanel(s){
 let cond=cbConditions(s.condition),ex=s.extra;
 return '<div class="book-card"><div class="row space"><b>'+E(s.name||s.type||"被动")+'</b><span class="pill">'+E(s.unlock===null||s.unlock===undefined?"解锁未知":"☆"+s.unlock)+(s.event?" 事件":"")+'</span></div><p>'+((s.effects||[]).map(cbEffect).join(" / ")||"效果暂无结构化记录")+'</p>'+(s.chance!==undefined&&s.chance!==null?'<small class="muted">概率 '+E(s.chance)+'% · '+E(s.uses??"?")+'次</small>':"")+(cond?'<div class="jp">条件：'+cond+'</div>':"")+(ex?.kind?'<div class="notice">'+E(ex.kind.toUpperCase())+'：'+(ex.effects||[]).map(cbEffect).join(" / ")+(ex.members?.length?'<br>联动角色 ID：'+E(ex.members.join("、")):"")+(cbConditions(ex.condition)?'<br>条件：'+cbConditions(ex.condition):"")+'</div>':"")+'</div>';
}
function cbSupport(p,ownedLv){
 const groups=new Map();for(const s of p.support||[]){let key=s.id||[s.kind,s.trigger,s.target].join("|");if(!groups.has(key))groups.set(key,[]);groups.get(key).push(s)}
 if(!groups.size)return '<p class="muted">暂无支援技能记录。</p>';
 return [...groups.values()].map(rows=>{const sorted=rows.sort((a,b)=>(a.at??1000)-(b.at??1000)||a.level-b.level),last=sorted.reduce((a,b)=>a.level>=b.level?a:b),active=sorted.filter(x=>x.at!==null&&x.at!==undefined&&ownedLv!==null&&x.at<=ownedLv).reduce((prev,x)=>!prev||x.level>prev.level?x:prev,null);
 return '<div class="book-card"><div class="row space"><b>'+E(last.name||SUP_NAMES[last.kind]||last.kind)+' '+E(last.target||"")+'</b><span class="pill '+(active?"green":"")+'">'+E(active?"已达Lv"+active.level:"最高Lv"+last.level)+'</span></div><p class="muted">触发：'+E(last.trigger||"见原卡")+' · '+E(last.target||"")+'</p><p>'+E(sorted.filter((x,i,a)=>!i||x.level!==a[i-1].level||x.at!==a[i-1].at).map(x=>x.at===null||x.at===undefined?"最大Lv"+x.level+"（达到等级未知）":"卡Lv"+x.at+"→技能Lv"+x.level).join(" / "))+'</p></div>'}).join("")
}
function cardAbilityBadge(c){
 const p=c.dbProfile;if(!p||p.coverage==="index-only")return '<div class="jp">技能详细待补</div>';
 let parts=[];
 if(c.type==="P"){
   const hit=p.hits.reduce((a,b)=>a.value>b.value?a:b,{value:0,colors:[]});if(hit.value>0)parts.push("已达主动 "+cbEffect(hit));
   const best=p.usablePassive.filter(x=>x.chance!==undefined).sort((a,b)=>Math.max(0,...b.effects.map(e=>+e.value||0))-Math.max(0,...a.effects.map(e=>+e.value||0)))[0];if(best)parts.push("被动 "+best.effects.map(cbEffect).join(" / "));
 }else{
   parts=p.activeSupport.filter(s=>["cap","stamina","stamina_support","knowhow","facility"].includes(s.kind)||s.target==="SP").sort((a,b)=>b.level-a.level).slice(0,3).map(s=>E((s.name||SUP_NAMES[s.kind]||s.kind)+" Lv"+s.level));
 }
 return '<div class="notice"><small>'+E(p.source)+'</small><br>'+(parts.join("<br>")||"尚无可确认的已解锁技能数值")+(p.id?'<br><button class="link small" data-card-db-select="'+E(p.id)+'">查看能力详情</button>':"")+'</div>';
}
function cbPublicId(m){return m.api?.id||m.wiki?.key||""}
function cbItems(){
 const q=cardDbQuery.toLowerCase().trim();
 return CardDB.list().filter(m=>{let c=m.api||m.wiki;return (!cardDbType||c.type===cardDbType)&&(!cardDbRarity||c.rarity===cardDbRarity)&&(!cardDbCoverage||cardDbCoverage==="api"&&m.api?.coverage==="api-detail"||cardDbCoverage==="wiki"&&m.api?.coverage!=="api-detail"&&m.wiki?.coverage?.length||cardDbCoverage==="missing"&&m.api?.coverage!=="api-detail"&&!m.wiki?.coverage?.length)&&(!q||[c.name,c.character,c.id,c.rarity].join(" ").toLowerCase().includes(q))}).sort((x,y)=>String((y.api||y.wiki).date||(y.api||y.wiki).release||"").localeCompare(String((x.api||x.wiki).date||(x.api||x.wiki).release||"")));
}
function cbList(){
 const a=cbItems(),shown=a.slice(0,cardDbPageNo*35);
 return '<p class="muted">匹配 '+a.length+' 张，展示 '+shown.length+' 张</p><div class="tablewrap"><table><thead><tr><th>卡片</th><th>稀有度</th><th>灵感 / 实装日</th><th>数据</th></tr></thead><tbody>'+shown.map(m=>{const c=m.api||m.wiki;let coverage=m.api?.coverage==="api-detail"?"API详情":m.wiki?.coverage?.length?"Wiki部分":"仅索引";return '<tr><td><button class="link" data-card-db-select="'+E(cbPublicId(m))+'">'+E(c.name)+'</button><div class="muted">'+E(c.character||"")+' · '+E(c.id||"")+'</div></td><td>'+E(c.type+"-"+c.rarity)+'</td><td>'+E(c.inspiration||"—")+' / '+E(c.date||c.release||"—")+'</td><td><span class="pill '+(coverage==="API详情"?"green":coverage==="Wiki部分"?"orange":"")+'">'+coverage+'</span></td></tr>'}).join("")+'</tbody></table></div>'+(shown.length<a.length?'<button id="cbMore" class="secondary small">更多卡片</button>':"")
}
function cbDetails(){
 if(!cardDbSelected)return '<section class="card"><h3>从左侧选择卡片</h3><p>展示主动、被动、思出及支援技能的数值与解锁条件。已导入的同ID卡片会使用实际等级和凸数。</p></section>';
 const m=CardDB.list().find(x=>cbPublicId(x)===cardDbSelected);if(!m)return '<div class="notice">找不到此卡片。</div>';
 const c=m.api||m.wiki,owned=(state.cards?.[c.type]||[]).find(x=>String(x.masterId||"")===String(c.id||"")&&c.id);
 const p=CardDB.profile(m,owned||{}), actualLv=owned?.level??null;
 return '<section class="card"><div class="row space"><h3>'+E(c.name)+'</h3><span class="pill '+(p.hasDetail?"green":"orange")+'">'+E(p.source)+'</span></div><p>'+E(c.character||"")+' · '+E(c.type+"-"+c.rarity)+' · '+E(c.date||c.release||"")+' · '+E(c.id||"")+'</p><p class="muted">主色：'+E(p.attr||"待核")+' · GRAD 灵感：'+E(p.inspiration||"未知")+' · '+(owned?"已拥有，"+E(owned.evolutionStage??"?")+"凸 / Lv"+E(actualLv??"?"):"未匹配个人库存")+'</p><p><a href="'+E(p.sourceUrl)+'" target="_blank" rel="noopener noreferrer">数据来源</a></p>'+(p.coverage==="index-only"?'<div class="notice warn">当前仅卡片索引；尚未采到技能详情，不会以空值冒充零能力。</div>':"")+'<h3>主动技能</h3>'+(p.active.length?p.active.map(cbPanel).join(""):'<p class="muted">暂无可展示记录。</p>')+'<h3>被动技能</h3>'+(p.passive.length?p.passive.map(cbPanel).join(""):'<p class="muted">暂无可展示记录。</p>')+(p.otherPanels.length?'<h3>固有 / Quick / 其他能力</h3>'+p.otherPanels.map(cbPanel).join(""):"")+(p.caps.length?'<h3>上限面板</h3>'+p.caps.map(x=>'<p>'+E((x.colors||[]).join("/")+" +"+x.value+" · ☆"+(x.unlock??"?"))+'</p>').join(""):"")+(c.type==="P"?'<h3>思出与联动</h3>'+(p.memory.length?p.memory.map(x=>cbPanel({...x,name:"思出 Lv"+x.level})).join(""):"<p class='muted'>暂无记录。</p>"):'<h3>支援技能等级</h3>'+cbSupport(p,actualLv))+'</section>';
}
function cardDbPage(){
 let s=CardDB.counts();if(!s.ready&&!s.error)return '<div class="card"><h2>卡片能力数据库</h2><p>正在加载公开卡片数据……</p></div>';
 return '<div class="card"><h2>卡片能力数据库</h2><div class="grid3"><div class="metric"><strong>'+E(s.api||s.wiki)+'</strong><small>公开卡片索引</small></div><div class="metric"><strong>'+s.details+'</strong><small>完整 API 详情</small></div><div class="metric"><strong>'+s.wikiSupport+'</strong><small>Wiki 支援记录</small></div></div><p class="muted">Wiki 活动技能 '+s.wikiActive+' 张、被动 '+s.wikiPassive+' 张。详情持续补齐；缺项明确标记。更新时间 '+E(s.updated)+'</p><div class="notice">公开数值、游戏机制与等级条件；不含卡面、剧情、语音或私人库存。数据源：<a href="https://shinycolors.moe/" target="_blank" rel="noopener noreferrer">ShinyColorsDB</a> · <a href="https://wikiwiki.jp/shinycolors/" target="_blank" rel="noopener noreferrer">日文攻略Wiki</a>。</div><div class="filters"><input id="cbQuery" type="search" placeholder="卡名 / 角色 / 游戏ID" value="'+E(cardDbQuery)+'"><select id="cbType">'+[["","所有P/S"],["P","P卡"],["S","S卡"]].map(([k,v])=>'<option value="'+k+'" '+(cardDbType===k?"selected":"")+'>'+v+'</option>').join("")+'</select><select id="cbRarity">'+["","UR","SSR","SR","R","N"].map(k=>'<option value="'+k+'" '+(cardDbRarity===k?"selected":"")+'>'+(k||"全部稀有度")+'</option>').join("")+'</select><select id="cbCoverage">'+[["","全部数据状态"],["api","API详情"],["wiki","Wiki部分"],["missing","待补详情"]].map(([k,v])=>'<option value="'+k+'" '+(cardDbCoverage===k?"selected":"")+'>'+v+'</option>').join("")+'</select></div></div><div class="grid team-grid"><div class="card" id="cbList">'+cbList()+'</div><div>'+cbDetails()+'</div></div>';
}
function bindCbList(){
 document.querySelectorAll("[data-card-db-select]").forEach(e=>e.onclick=()=>{cardDbSelected=e.dataset.cardDbSelect;render()});
 on("#cbMore","click",()=>{cardDbPageNo++;$("#cbList").innerHTML=cbList();bindCbList()});
}
function bindCardDb(){
 bindCbList();const change=(k,v)=>{if(k==="q")cardDbQuery=v;if(k==="type")cardDbType=v;if(k==="rarity")cardDbRarity=v;if(k==="coverage")cardDbCoverage=v;cardDbPageNo=1;$("#cbList").innerHTML=cbList();bindCbList()};
 on("#cbQuery","input",e=>change("q",e.target.value));on("#cbType","change",e=>change("type",e.target.value));on("#cbRarity","change",e=>change("rarity",e.target.value));on("#cbCoverage","change",e=>change("coverage",e.target.value));
}
