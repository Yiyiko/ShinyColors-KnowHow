/* Public card facts, local static fetches only. No user data is transmitted. */
const CardDB=(()=>{
 let api=null,wiki=null,byId=new Map(),byName=new Map(),wikiName=new Map(),byRarity=new Map(),wikiRarity=new Map(),loadPromise=null,error="";
 const COLORS=["Vo","Da","Vi"], NORM=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/[〖〗【】\[\]\s]/g,"");
 const cardTitle=x=>{const s=String(x??"");return s.match(/[【〖](.*?)[】〗]/)?.[1]||s};
 const col=x=>({vocal:"Vo",vo:"Vo",dance:"Da",da:"Da",visual:"Vi",vi:"Vi",mental:"Me",me:"Me",all:"ALL",excellent:"ALL",skill_point:"SP",sp:"SP"}[String(x??"").toLowerCase()]||"");
 const nameKey=(t,id,name)=>String(t)+"|"+String(id??"")+"|"+NORM(cardTitle(name));
 const bounded=(v,min=0,max=1e6)=>v!==null&&v!==undefined&&Number.isFinite(Number(v))&&+v>=min&&+v<=max?+v:null;
 const rare=x=>({"1":"N","2":"R","3":"SR","4":"SSR","5":"UR"}[String(x)]||String(x||"").toUpperCase());
 const rKey=(t,id,name,r)=>nameKey(t,id,name)+"|"+rare(r);
 const unique=(m,k,v)=>{if(!m.has(k))m.set(k,v);else m.set(k,null)};
 const getWiki=c=>wikiRarity.get(rKey(c.type,c.characterId,c.name,c.rarity))||null;
 function rebuild(){
   byId.clear();byName.clear();wikiName.clear();byRarity.clear();wikiRarity.clear();
   for(const c of wiki?.cards||[]){unique(wikiName,nameKey(c.type,c.characterId,c.name),c);unique(wikiRarity,rKey(c.type,c.characterId,c.name,c.rarity),c)}
   for(const c of api?.cards||[]){byId.set(String(c.id),c);unique(byName,nameKey(c.type,c.characterId,c.name),c);unique(byRarity,rKey(c.type,c.characterId,c.name,c.rarity),c)}
 }
 function setData(a,w){api=a||null;wiki=w||null;rebuild()}
 async function load(){
   if(loadPromise)return loadPromise;
   loadPromise=Promise.allSettled(["card-db.json","wiki-card-reference.json"].map(async p=>{const r=await fetch(p,{credentials:"omit",cache:"default"});if(!r.ok)throw Error("HTTP "+r.status);return r.json()})).then(([a,w])=>{
     setData(a.status==="fulfilled"&&a.value.schema===2?a.value:null,w.status==="fulfilled"&&w.value.schema===1?w.value:null);
     if(!api&&!wiki)error="卡片数据库加载失败，请刷新重试";
     return counts()
   });return loadPromise;
 }
 function counts(){return {ready:!!api||!!wiki,error,api:api?.catalogCount||0,details:api?.detailCount||0,wiki:wiki?.summary?.total||0,wikiActive:wiki?.summary?.active||0,wikiPassive:wiki?.summary?.passive||0,wikiSupport:wiki?.summary?.support||0,updated:api?.updated||wiki?.updated||""}}
 function find(c){
   if(!c)return null;
   const t=c.type==="S"?"S":"P";
   const id=String(c.masterId||c.id||"").replace(/^[PS]-/,"");
   const exact=byId.get(id);
   if(exact&&exact.type===t)return {api:exact,wiki:getWiki(exact)};
   const k=nameKey(t,c.characterId,c.name);
   let r=rare(c.isUR?"UR":c.rarity),rk=rKey(t,c.characterId,c.name,r);let a=r?byRarity.get(rk):byName.get(k),w=r?wikiRarity.get(rk):wikiName.get(k);
   if(!a&&!w&&c.characterId){
     const n=NORM(cardTitle(c.name)),id=String(c.characterId);
     const q=(api?.cards||[]).filter(x=>x.type===t&&String(x.characterId)===id&&NORM(cardTitle(x.name))===n&&(!r||x.rarity===r));
     if(q.length===1)a=q[0];
   }
   if(a)return {api:a,wiki:getWiki(a)||w||null};
   return w?{api:null,wiki:w}:null;
 }
 function matchEffect(e,a){const colors=Array.isArray(e.colors)?e.colors:[col(e.attribute)];return colors.includes(a)||colors.includes("ALL")}
 const apDamage=e=>["damage","direct_damage"].includes(e.effectType)&&bounded(e.value,0,5000)!==null;
 function apiFx(e){
   const t=e.effectType, v=Number(e.value)||0,c=col(e.attribute),target=e.targetNum===99?"all":"single";
   return {kind:apDamage(e)?"damage":t==="target_character_appeal_up"?"multiplier":t==="appeal_up"||t==="appeal_up_until_damage"?"appeal_up":t==="memory_appeal_gauge_bonus"||t==="mental_extra_memory_appeal_gauge"?"memory_up":t==="mental"?"heal":t,colors:c?[c]:[],value:apDamage(e)?v/100:t==="target_character_appeal_up"?v/100:v,target,turns:e.turn||0,recipient:String(e.characterId||""),conditional:Array.isArray(e.conditions)&&e.conditions.length>0,ignore:t==="direct_damage",code:t}
 }
 function panelApi(p){
   const extra=p.extra?{kind:p.extra.kind,effects:(p.extra.effects||[]).map(apiFx),members:p.extra.members||[],condition:{unitsMin:p.extra.unitsMin,flags:p.extra.conditionFlags||[],conditional:p.extra.hasCondition,maxTurn:p.extra.maxTurn,minTurn:p.extra.minTurn}}:null;
   return {name:p.name||p.id,type:p.type,unlock:p.unlock??0,event:p.event,source:"API",effects:(p.effects||[]).map(apiFx),chance:p.chance,uses:p.uses,gold:p.gold,condition:{unitsMin:p.unitsMin,minTurn:p.minTurn,maxTurn:p.maxTurn,flags:p.conditionFlags||[],conditional:p.hasCondition},extra};
 }
 const kindMap={friendship:"friendship",tag_boost:"mastery",unit_boost:"mastery",tag_stamina:"stamina",unit_stamina:"stamina",stamina_support:"stamina_support",limit_break:"cap",tag_limit_break:"cap",unit_limit_break:"cap",place_appear_rate_up:"place",place_mastery:"facility",perfect_mastery:"perfect",excellent_mastery:"excellent",event_boost:"event",individuality_expression_rate_up:"knowhow",individuality_expression:"knowhow",rest_boost:"rest",promise_recover:"promise",trouble_guard:"trouble"};
 function supportApi(s){
   let kind=kindMap[s.type]||s.type,target=col(s.attr)||"",trigger=col(s.trigger)||s.trigger||"";
   if(/limit|上限/.test(s.type+" "+s.name))kind="cap";
   if(/ノウハウ|individuality/.test(s.name+" "+s.type))kind="knowhow";
   if(/SP/.test(s.name)&&!target)target="SP";
   if(/体力/.test(s.name)&&!target&&kind==="stamina")target="stamina";
   if(/unit_/.test(s.type))trigger="unit";
   return {id:s.id,name:s.name,kind,target,trigger,at:s.at,level:s.level,rawType:s.type,from:"api"};
 }
 function profile(m,owned={}){
   if(!m)return null;
   const a=m.api,w=m.wiki,has=a?.coverage==="api-detail",b=bounded(owned.evolutionStage,0,4),lv=bounded(owned.level,0,100);
   let panels=has?(a.panels||[]).map(panelApi):[];
   const apiActive=panels.filter(p=>p.type==="active"),apiPassive=panels.filter(p=>p.type==="passive"),apiCaps=panels.filter(p=>p.type==="limit_break").flatMap(p=>(p.effects||[]).filter(e=>e.kind==="limit_break").map(e=>({unlock:p.unlock,colors:e.colors,value:e.value,source:"API"})));
   // API is authoritative per section; Wiki is an independent fallback only for uncollected cards.
   const active=has?apiActive:(w?.active||[]),passive=has?apiPassive:(w?.passive||[]),caps=has?apiCaps:(w?.caps||[]);
   const memory=has?(a.memory||[]).map(x=>({level:x.level,effects:(x.effects||[]).map(apiFx),extra:x.extra?{kind:x.extra.kind,effects:(x.extra.effects||[]).map(apiFx),members:x.extra.members||[],condition:{conditional:true}}:null,source:"API"})):(w?.memory||[]);
   const support=has?(a.support||[]).map(supportApi):(w?.support||[]);
   const unlocked=p=>p.unlock!==null&&p.unlock!==undefined&& (b===null?p.unlock===0:p.unlock<=b)&&!p.event;
   const usableActive=active.filter(unlocked),usablePassive=passive.filter(unlocked),usableCaps=caps.filter(unlocked);
   // For unknown ownership level only use level 1; never treat max-level data as already acquired.
   const knownLv=lv??1,groups=new Map();
   for(const s of support){
      const id=s.id||[s.kind,s.trigger,s.target].join("|");
      if(s.at===null||s.at===undefined||s.at>knownLv||!Number.isFinite(Number(s.level)))continue;
      if(!groups.has(id)||groups.get(id).level<s.level)groups.set(id,s);
   }
   const activeSupport=[...groups.values()];
   const attrVotes={Vo:0,Da:0,Vi:0};
   for(const p of active)for(const e of p.effects||[])if(e.kind==="damage"&&e.value>0)for(const color of COLORS)if((e.colors||[]).includes(color))attrVotes[color]+=e.value;
   if((a?.type||w?.type)==="P"&&!Object.values(attrVotes).some(x=>x)){
     const m=memory.at(-1);for(const e of [...(m?.effects||[]),...(m?.extra?.effects||[])])if(e.kind==="damage")for(const color of COLORS)if((e.colors||[]).includes(color))attrVotes[color]+=e.value;
   }
   if((a?.type||w?.type)==="S"&&!Object.values(attrVotes).some(x=>x)){
      for(const c of COLORS)attrVotes[c]=support.filter(s=>s.target===c||s.trigger===c).reduce((n,s)=>Math.max(n,+s.level||0),0);
   }
   let order=COLORS.slice().sort((x,y)=>attrVotes[y]-attrVotes[x]);
   let attr=attrVotes[order[0]]>0?(attrVotes[order[1]]===attrVotes[order[0]]&&attrVotes[order[2]]===attrVotes[order[0]]?"ALL":attrVotes[order[0]]>attrVotes[order[1]]?order[0]:""):"";
   const tags=new Set(),allEffects=[...usableActive,...usablePassive,...memory.slice(-1)].flatMap(p=>[...(p.effects||[]),...(p.extra?.effects||[])]);
   if(usablePassive.some(p=>p.effects.some(e=>e.kind==="appeal_up"&&e.value>=40)))tags.add("buff");
   if(memory.at(-1)?.extra?.effects?.some(e=>e.kind==="damage"))tags.add("memory");
   if(a?.charge?.length)tags.add("charge");
   for(const p of usableActive){if(p.extra?.kind&&["link","plus","grow","refrain"].includes(p.extra.kind))tags.add(p.extra.kind)}
   for(const e of allEffects){if(e.kind==="multiplier"||e.kind==="target_character_appeal_up")tags.add("multiplier");if(e.kind==="damage")tags.add(e.target==="all"?"aoe":"single");if(e.kind==="heal")tags.add("heal");if(e.kind==="memory_up")tags.add("memory")}
   for(const s of activeSupport){if(s.target==="SP")tags.add("sp");if(s.kind==="cap")tags.add("cap");if(s.kind.includes("stamina"))tags.add("stamina");if(s.trigger==="unit")tags.add("unit");if(s.kind==="knowhow")tags.add("knowhow");if(s.kind==="friendship"||s.kind==="excellent")tags.add("friend")}
   const hits=usableActive.flatMap(p=>p.effects||[]).filter(e=>e.kind==="damage");
   const unitNeed=Math.max(0,...usablePassive.map(p=>p.condition?.unitsMin||0),...usableActive.map(p=>p.extra?.condition?.unitsMin||0));
   const apiMeta=a||w||{};
   return {id:apiMeta.id||"",name:apiMeta.name||"",characterId:apiMeta.characterId,character:apiMeta.character,rarity:apiMeta.rarity,inspiration:col(apiMeta.inspiration)||apiMeta.inspiration,attr,source:has?"ShinyColorsDB 技能详情":w?"Wiki 技能整理":"公开卡片索引",sourceUrl:has?apiMeta.source:w?.source||"https://shinycolors.moe/",hasDetail:has,wiki:!!w,coverage:has?"api-detail":w?.coverage?.length?"wiki-partial":"index-only",active,passive,caps,memory,support,otherPanels:panels.filter(x=>!["active","passive","limit_break"].includes(x.type)),charge:a?.charge||[],usableActive,usablePassive,usableCaps,activeSupport,unitNeed,tags:[...tags],hits};
 }
 function pScore(p,pos,color){
   if(!p||p.coverage==="index-only")return 0;
   const hit=p.hits.filter(x=>matchEffect(x,color));const dmg=Math.max(0,...hit.map(x=>x.value*(x.max?.7:1)*(x.conditional?.7:1)));
   // Expected-value heuristic; conditional effects get reduced weight instead of being assumed true.
   const buffs=p.usablePassive.map(s=>s.effects.filter(e=>e.kind==="appeal_up"&&matchEffect(e,color)).reduce((a,e)=>a+e.value,0)*(s.chance??0)/100*(s.condition?.conditional?.55:1)).sort((a,b)=>b-a);
   const buff=buffs.slice(0,3).reduce((s,v)=>s+v,0),mem=p.memory.at(-1);const chase=(mem?.extra?.effects||[]).filter(x=>x.kind==="damage"&&matchEffect(x,color)).reduce((s,x)=>s+x.value*(x.max?.6:1),0);
   const cap=p.usableCaps.filter(x=>(x.colors||[]).includes(color)).reduce((s,x)=>s+(Number(x.value)||0),0);
   return Math.min(22,dmg*(pos===color?3.5:2)) + Math.min(pos==="LE"?26:17,buff*.26)+ (pos==="CE"?Math.min(28,chase*5):0)+Math.min(8,cap/100);
 }
 function sScore(p,q,owned){
   if(!p||p.coverage==="index-only")return 0;
   const color=q.color,grad=q.scenario==="grad";
   let total=0;
   for(const s of p.activeSupport){
      let level=Number(s.level)||0;let useful=!s.trigger||s.trigger===color||["unit","tension","excellent","facility","perfect"].includes(s.trigger);
      if(grad){if(s.kind==="knowhow")total+=level*5;if(s.kind==="friendship")total+=level*.9;if(s.kind==="excellent")total+=level*.5}
      else if(useful){if(s.target==="SP")total+=level*.9;if(s.kind==="cap"&&(s.target===color||!s.target))total+=level*1.7;if(s.kind==="stamina"||s.kind==="stamina_support")total+=level*1.35;if(s.target===color&&s.kind==="mastery")total+=level*.35;if(s.kind==="facility")total+=level*1.1;if(s.kind==="place")total+=level*.7}
   }
   return Math.min(45,total);
 }
 function synergy(cards,unitCount){
   const ids=new Set(cards.map(c=>String(c.id)));let value=0;
   for(const c of cards){const p=c.dbProfile;if(!p)continue;
    for(const s of p.usableActive||[]){const x=s.extra;if(x?.members?.length&&x.members.every(id=>ids.has(String(id))))value+=3;
     if(x?.condition?.unitsMin&&unitCount>=x.condition.unitsMin)value+=2;
     for(const e of [...(s.effects||[]),...(x?.effects||[])])if(e.kind==="multiplier"&&e.recipient&&e.recipient!=="0"&&ids.has(e.recipient))value+=Math.min(7,Math.abs(e.value)*7)}
   }
   return Math.min(value,40);
 }
 function list(){const raw=api?.cards||[];if(raw.length)return raw.map(a=>({api:a,wiki:getWiki(a)}));return (wiki?.cards||[]).map(w=>({api:null,wiki:w}))}
 return {load,setData,counts,find,profile,pScore,sScore,synergy,list,cardTitle};
})();
if(typeof module==="object"&&module.exports)module.exports=CardDB;
