/* Pure, browser-local team planner. Scores are heuristics, not in-game damage predictions. */
const TeamPlanner = (() => {
  const COLORS=["Vo","Da","Vi"], INS=[...COLORS,"Me","ALL"];
  const NAMES=["","樱木真乃","风野灯织","八宫巡","月冈恋钟","田中摩美美","白濑咲耶","三峰结华","幽谷雾子","小宫果穗","园田智代子","西城树里","杜野凛世","有栖川夏叶","大崎甘奈","大崎甜花","桑山千雪","芹泽朝日","黛冬优子","和泉爱依","浅仓透","樋口圆香","福丸小糸","市川雏菜","七草日花","绯田美琴","斑鸠卢卡","铃木羽那","郁田春希"];
  const JP=["","櫻木真乃","風野灯織","八宮めぐる","月岡恋鐘","田中摩美々","白瀬咲耶","三峰結華","幽谷霧子","小宮果穂","園田智代子","西城樹里","杜野凛世","有栖川夏葉","大崎甘奈","大崎甜花","桑山千雪","芹沢あさひ","黛冬優子","和泉愛依","浅倉透","樋口円香","福丸小糸","市川雛菜","七草にちか","緋田美琴","斑鳩ルカ","鈴木羽那","郁田はるき"];
  const UNIT_NAMES=["","Illumination STARS","L'Antica","放课后 Climax Girls","ALSTROEMERIA","Straylight","Noctchill","SHHis","CoMETIK"];
  const MEMBERS=[[],[1,2,3],[4,5,6,7,8],[9,10,11,12,13],[14,15,16],[17,18,19],[20,21,22,23],[24,25],[26,27,28]];
  const unitOf=id=>MEMBERS.findIndex((xs,i)=>i>0&&xs.includes(Number(id)));
  const norm=v=>String(v??"").normalize("NFKC").toLowerCase().replace(/\s+/g,"");
  const color=v=>({vo:"Vo",vocal:"Vo",红:"Vo",紅:"Vo",da:"Da",dance:"Da",蓝:"Da",青:"Da",vi:"Vi",visual:"Vi",黄:"Vi",me:"Me",mental:"Me",all:"ALL",special:"ALL",multi:"ALL",三色:"ALL"}[norm(v)]||"");
  const rarity=c=>c.isUR===true?5:({"n":1,"r":2,"sr":3,"ssr":4,"ur":5}[norm(c.rarity)]||(/^([1-5])$/.test(String(c.rarity))?Number(c.rarity):0));
  const bounded=(v,lo,hi)=>v===null||v===undefined||v===""||typeof v==="boolean"?null:Number.isFinite(+v)&&+v>=lo&&+v<=hi?+v:null;
  const safeMeta=(o,k)=>o&&typeof o==="object"&&Object.prototype.hasOwnProperty.call(o,k)&&o[k]&&typeof o[k]==="object"?o[k]:{};
  const TAGS={memory:"思出/炸弹",buff:"金/虹被动",multiplier:"倍率UP",charge:"Charge",link:"Link",plus:"Plus",grow:"Grow",refrain:"Refrain",heal:"回血/减伤",single:"单体输出",aoe:"全体输出",sp:"SP Mastery",cap:"上限 Mastery",stamina:"体力辅助",unit:"Unit Mastery",knowhow:"词条显现",friend:"羁绊/Excellent"};
  const DEFAULTS={mode:"fes",color:"Vo",unit:"any",center:"",produce:"",scenario:"halo",grad:"balanced",rule:"normal",minimum:"3",allowUnknown:false};
  function identity(c){
    let id=bounded(c.characterId,1,9999);
    if(id!==null&&Number.isInteger(id)){return{id:String(id),unit:unitOf(id)>0?unitOf(id):0,name:NAMES[id]||c.character||(id===91?"七草叶月":"角色 "+id),jp:JP[id]||c.character||""}}
    const raw=norm(c.character),title=norm(c.name);
    const match=JP.findIndex((j,i)=>i>0&&(raw===norm(j)||raw===norm(NAMES[i])||title.endsWith("〗"+norm(j))||title.endsWith("】"+norm(j))));
    if(match>0)return{id:String(match),unit:unitOf(match),name:NAMES[match],jp:JP[match]};
    return null;
  }
  function bestStat(stats){
    if(!stats||typeof stats!=="object")return "";
    const a=COLORS.map(x=>[x,bounded(stats[x],0,100000)]).filter(x=>x[1]!==null).sort((x,y)=>y[1]-x[1]);
    return a.length===3&&a[0][1]>0&&a[0][1]>=a[1][1]*1.1&&a[0][1]>a[1][1]?a[0][0]:"";
  }
  function normalize(c,m={}){
    if(!c||typeof c!=="object"||!c.id||c.quantity===0||c.quantity==="0")return null;
    const match=typeof CardDB!=="undefined"?CardDB.find(c):null;const db=match?CardDB.profile(match,c):null;
    const id=identity({...c,characterId:c.characterId||db?.characterId,character:c.character||db?.character});if(!id)return null;
    const manual=color(m.attr),explicit=color(c.attribute);
    const source=manual?"手工确认":db?.attr?"技能数据库推定主色":explicit?"库存属性":bestStat(c.stats)?"基础数值推测":"属性未知";
    const attr=manual||db?.attr||explicit||bestStat(c.stats);
    const inspiration=color(m.inspiration)||color(c.inspirationAttribute)||color(c.inspiration)||color(db?.inspiration);
    const tags=[...new Set([...(db?.tags||[]),...(Array.isArray(c.tags)?c.tags:[]),...(Array.isArray(m.tags)?m.tags:[])])].filter(x=>Object.hasOwn(TAGS,x));
    const rb=rarity(c)||rarity({rarity:db?.rarity}),breaks=bounded(c.evolutionStage,0,4),level=bounded(c.level,0,100);
    return {...id,cardId:String(c.id),cardName:String(c.name||db?.name||("卡 ID "+(c.masterId||c.id))),type:c.type,attr,source,inspiration,tags,rb,breaks,level,unitNeed:bounded(m.unitNeed,1,5)||db?.unitNeed||0,stats:c.stats||{},dbProfile:db,raw:c};
  }
  function inventory(cards,meta,min=0){
    return (Array.isArray(cards)?cards:[]).map(c=>normalize(c,safeMeta(meta,c?.id))).filter(c=>c&&c.rb>=min);
  }
  function base(c){return c.rb*6+(c.breaks??0)*4+(c.rb===5?4:0)}
  function attrMatch(c,a){return c.attr===a?1:c.attr==="ALL"?.72:c.attr?0:0}
  function scoreP(c,pos,a,rule){
    let n=base(c),match=attrMatch(c,a),t=c.tags;
    const main=pos===a,center=pos==="CE",leader=pos==="LE";
    n+=match*(center?37:main?42:20);
    if(c.source==="基础数值推测")n-=4;
    if(!c.attr)n-=10;
    if(center)n+=(t.includes("memory")?30:0)+(t.includes("charge")?11:0);
    else if(leader)n+=(t.includes("buff")?24:0)+(t.includes("heal")?7:0)+(t.includes("memory")?7:0);
    else if(main)n+=(t.includes("single")?12:0)+(t.includes("aoe")?10:0);
    else n+=(t.includes("buff")?15:0)+(t.includes("memory")?9:0);
    n+=t.includes("multiplier")?(rule==="jan2027"?17:7):0;
    if(rule==="jan2027"&&t.includes("single"))n+=4;
    if(typeof CardDB!=="undefined")n+=CardDB.pScore(c.dbProfile,pos,a);
    return n;
  }
  function teamUnits(cards){
    const counts={};for(const c of cards)if(c.unit>0)counts[c.unit]=(counts[c.unit]||0)+1;
    const count=Object.keys(counts).length,bonus=Object.values(counts).filter(n=>n>=2).reduce((n,x)=>n+x,0);
    const full=Object.entries(counts).filter(([u,n])=>n===MEMBERS[u]?.length).map(([u])=>Number(u));
    return {counts,count,bonus,full};
  }
  function synergy(cards,mode){
    const u=teamUnits(cards),center=cards[0];
    let score=u.bonus*5+u.full.length*9;
    if(mode==="three")score+=u.count*6-(u.count<3?18:0);
    else if(mode==="pure")score+=Math.max(0,...Object.values(u.counts))*8-u.count*6;
    else if(mode==="two")score+=u.count===2?15:0;
    else if(!isNaN(Number(mode)))score+=(u.counts[mode]||0)*8;
    if(center?.unit>0)score+=(u.counts[center.unit]||0)*4;
    for(const c of cards)if(c.unitNeed)score+=u.count>=c.unitNeed?9:-18;
    const charge=cards.some(c=>c.tags.includes("charge")&&c.unit===center?.unit&&c.unit>0);
    if(charge)score+=7;
    if(typeof CardDB!=="undefined")score+=CardDB.synergy(cards,u.count);
    return score;
  }
  function candidateByRole(cards,scorer,limit=2){
    const sorted=[...cards].sort((a,b)=>scorer(b)-scorer(a)||a.cardId.localeCompare(b.cardId));
    const counts={};return sorted.filter(c=>(counts[c.id]=(counts[c.id]||0)+1)<=limit).slice(0,60);
  }
  function recommendFes(cards,q={}){
    const a=COLORS.includes(q.color)?q.color:"Vo",mode=q.unit||"any";
    const pool=cards.filter(c=>c.type!=="S"&&(q.allowUnknown||c.attr));
    const roles=["CE",a,"LE",...COLORS.filter(x=>x!==a)];
    let beam=[{cards:[],score:0}];
    for(let i=0;i<roles.length;i++){
      const pos=roles[i];let choices=candidateByRole(pool,c=>scoreP(c,pos,a,q.rule),3);
      if(i===0&&q.center)choices=pool.filter(c=>c.cardId===q.center);
      const next=[];
      for(const b of beam)for(const c of choices){
        if(b.cards.some(x=>x.id===c.id))continue;
        const selected=[...b.cards,c],score=b.score+scoreP(c,pos,a,q.rule);
        next.push({cards:selected,score,rank:score+synergy(selected,mode)});
      }
      const unique=new Map();next.sort((x,y)=>y.rank-x.rank);
      for(const b of next){const key=b.cards.map(c=>c.cardId).join("|");if(!unique.has(key))unique.set(key,b);if(unique.size>=110)break;}
      beam=[...unique.values()];if(!beam.length)break;
    }
    const finals=beam.map(b=>({...b,roles,units:teamUnits(b.cards),index:b.score+synergy(b.cards,mode)})).filter(b=>b.cards.length===5).sort((a,b)=>b.index-a.index);
    let match=finals.filter(b=>mode==="three"?b.units.count>=3:mode==="two"?b.units.count===2:mode==="pure"?b.units.count===1:mode!=="any"?b.units.counts[mode]>=2:true);
    const exact=match.length>0;
    if(!exact)match=finals;
    const unique=new Set();const plans=[];
    for(const b of match){const key=b.cards.map(x=>x.cardId).sort().join("|");if(unique.has(key))continue;unique.add(key);plans.push(b);if(plans.length>=3)break}
    return {plans,exact,eligible:pool.length,roles,poolSize:pool.length};
  }
  function inspirationTarget(mode,a){
    const rest=COLORS.filter(x=>x!==a);
    if(mode==="me5")return {Me:5};
    if(mode==="ace")return {[a]:4,Me:1};
    if(mode==="hard")return {[a]:3,Me:2};
    if(mode==="ce")return {[a]:3,[rest[0]]:1,Me:1};
    if(mode==="rom")return {Vo:1,Da:1,Vi:1,Me:2};
    return {Vo:1,Da:1,Vi:1,Me:1,[a]:2};
  }
  function scoreS(c,q,p){
    const a=q.color, t=c.tags;
    let score=base(c)+(c.level??0)*.28+attrMatch(c,a)*22;
    if(!c.attr)score-=7;
    if(q.scenario==="grad")score=base(c)+(c.level??0)*.18+(c.breaks??0)*2+(t.includes("knowhow")?25:0)+(t.includes("friend")?11:0);
    else score+=(t.includes("sp")?17:0)+(t.includes("cap")?17:0)+(t.includes("stamina")?14:0)+(t.includes("unit")&&p?.unit===c.unit&&c.unit>0?17:0);
    if(q.scenario==="halo"&&c.attr==="ALL")score+=5;
    if(typeof CardDB!=="undefined")score+=CardDB.sScore(c.dbProfile,q,c);
    return score;
  }
  function gradCoverage(cards,target){
    const counts={};for(const c of cards)if(c.inspiration)counts[c.inspiration]=(counts[c.inspiration]||0)+1;
    const matched=Object.entries(target).reduce((n,[k,v])=>n+Math.min(v,counts[k]||0),0);
    return {counts,matched,missing:Object.entries(target).flatMap(([k,v])=>Array(Math.max(0,v-(counts[k]||0))).fill(k))};
  }
  function recommendSupport(cards,q={},p=null){
    const a=COLORS.includes(q.color)?q.color:"Vo";
    const target=inspirationTarget(q.grad,a),grad=q.scenario==="grad";
    const pool=cards.filter(c=>c.type!=="P"&&(!p||c.id!==p.id)&&(q.allowUnknown||(grad?!!c.inspiration:!!c.attr)));
    const scorer=c=>scoreS(c,{...q,color:a},p);
    // Keep candidates for each aspiration colour, not simply strongest cards.
    const choices=candidateByRole(pool,c=>scorer(c)+(grad&&c.inspiration&&target[c.inspiration]?12:0),2);
    let beam=[{cards:[],score:0,rank:0}];
    for(let n=0;n<5;n++){
      const next=new Map();
      for(const b of beam)for(const c of choices){
        if(b.cards.some(x=>x.id===c.id))continue;
        const xs=[...b.cards,c],score=b.score+scorer(c),coverage=gradCoverage(xs,target);
        const rank=score+(grad?coverage.matched*60:0);
        const key=xs.map(x=>x.cardId).sort().join("|");if(!next.has(key)||next.get(key).rank<rank)next.set(key,{cards:xs,score,rank,coverage});
      }
      beam=[...next.values()].sort((x,y)=>y.rank-x.rank).slice(0,100);if(!beam.length)break;
    }
    return {plans:beam.filter(b=>b.cards.length===5).slice(0,3),target:grad?target:null,eligible:pool.length,exact:!grad||beam[0]?.coverage?.matched===5};
  }
  return {COLORS,INS,NAMES,JP,UNIT_NAMES,MEMBERS,TAGS,DEFAULTS,color,rarity,identity,normalize,inventory,teamUnits,recommendFes,recommendSupport,inspirationTarget,bestStat,gradCoverage};
})();
if(typeof module==="object"&&module.exports)module.exports=TeamPlanner;
