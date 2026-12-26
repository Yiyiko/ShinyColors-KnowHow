"use strict";
/* Browser-local inventory import; never fetches user data or sends it to a server. */
const CAPTURE_FORMAT="sc-inventory-v1";
const captureText=(v,n=300)=>typeof v==="string"?v.slice(0,n):typeof v==="number"&&Number.isFinite(v)?String(v):"";
const captureNum=(v,min=0,max=1000000)=>v===null||v===undefined||v===""||typeof v==="boolean"?null:Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const captureNorm=s=>captureText(s,600).normalize("NFKC").toLowerCase().replace(/[\s"'’”‘“]/g,"").replace(/[○〇]/g,"◯");
const captureHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)};
function captureCanonical(raw,index,terms){
  if(index===0)return "head";
  const n=captureNorm(raw);if(!n)return null;
  // Keep GRAD/Halo and WING/Twilight variants distinct.
  if(n.includes("昂揚")){if(n.includes("halo"))return "riseH";if(n.includes("grad")||n.includes("g.r.a.d."))return "riseG";return null}
  if(n.includes("トワコレ")&&n.includes("基礎能力値up")&&n.includes("3%"))return "twa3";
  if(n.includes("基礎能力値up")&&n.includes("6%"))return "grad6";
  if(n.includes("基礎能力値up")&&n.includes("3%")&&!n.includes("トワコレ"))return "wing3";
  const aliases={
    "アイドル(sayhalo)":"idol","アイドル":"idol",
    "施設効率相談(sayhalo)":"facility1","施設効率相談+(sayhalo)":"facility2",
    "パッシブスキル延長(sayhalo)":"ext1","パッシブスキル延長+(sayhalo)":"ext2",
    "総合能力強化練習(sayhalo)":"comprehensive",
    "交換数up(leader)":"leSwap","気力充填(leader)":"leEnergy",
    "歌姫(sayhalo)":"haloVo","プロダンサー(sayhalo)":"haloDa","トップモデル(sayhalo)":"haloVi"
  };
  if(aliases[n])return aliases[n];
  const found=terms.filter(t=>captureNorm(t.j)===n||captureNorm(t.n)===n);
  if(found.length===1)return found[0].id;
  const strip=s=>s.replace(/\((?:g\.r\.a\.d\.|grad|sayhalo|プロデュースアイテム)\)$/,"");
  const stripped=terms.filter(t=>[captureNorm(t.j),captureNorm(t.n)].some(j=>strip(j)===strip(n)));
  return stripped.length===1?stripped[0].id:null;
}
function sanitizeCapture(data,termCatalog,oldCustom=[]){
  if(!data||data.format!==CAPTURE_FORMAT||data.version!==1||!Array.isArray(data.books)||!Array.isArray(data.cards?.P)||!Array.isArray(data.cards?.S)||data.books.length>1000||data.cards.P.length>5000||data.cards.S.length>5000)throw Error("采集文件结构无效");
  const customMap=new Map(oldCustom.filter(t=>typeof t.id==="string"&&/^game-[a-z0-9-]+$/.test(t.id)).map(t=>[t.id,t]));
  let unmapped=0,unknownLevel=0;const ids=new Set;
  let books=data.books.map((b,i)=>{
    if(!b||!Array.isArray(b.terms)||b.terms.length>21)throw Error("技能书词条数量无效");
    const id="capture-"+captureText(b.id,80).replace(/[^a-zA-Z0-9_-]/g,"");
    if(id==="capture-"||ids.has(id))throw Error("技能书编号无效或重复");ids.add(id);
    const mapped={},rawTerms=[];const used=new Set;
    b.terms.forEach((t,index)=>{
      if(!t||typeof t!=="object")throw Error("词条结构无效");
      const jp=captureText(t.name,300),mid=captureText(t.masterId,80),l=captureNum(t.level,1,6),level=Number.isInteger(l)?l:null;
      let tid=captureCanonical(jp,index,termCatalog);
      const mappedFromCatalog=Boolean(tid);
      // Distinguish unknown names and duplicate IDs so actual slots remain visible.
      if(!tid||used.has(tid)){
        let key=mid?mid.replace(/[^a-z0-9-]/gi,"").toLowerCase():captureHash(jp||id+"-"+index);
        if(!key)key=captureHash(jp||id+"-"+index);
        tid="game-"+key;
        if(used.has(tid))tid+="-"+index;
        if(!customMap.has(tid))customMap.set(tid,{id:tid,n:jp||"未解析词条 "+(mid||index+1),j:jp||"ID "+mid,mode:"待校对",group:"其他",fx:captureText(t.description,800)||"采集到了词条，效果待核对",how:"此词条来自已导入游戏库存，刷取前置尚未整理。",req:"保留原日文和等级，不做未经验证的映射。",cost:"",src:["capture"],mem:0,auto:false,priority:4});
        unmapped++;
      }
      if(level!==null){mapped[tid]=level}else unknownLevel++;
      used.add(tid);
      rawTerms.push({id:tid,masterId:mid,name:jp,level,known:mappedFromCatalog});
    });
    return {id,name:captureText(b.name)||"技能书 "+(i+1),mode:captureText(b.produceName,100)||"游戏采集",Vo:captureNum(b.Vo,0,10000)??0,Da:captureNum(b.Da,0,10000)??0,Vi:captureNum(b.Vi,0,10000)??0,Me:captureNum(b.Me,0,10000)??0,terms:mapped,reportedTerms:b.terms.length,rawTerms,captured:true,protected:b.protected===true,character:captureText(b.character,100),note:"游戏采集 · "+(b.protected?"已保护":"未标记保护")+(rawTerms[0]?.name?" · 头："+rawTerms[0].name:"")};
  });
  let cards={P:[],S:[]};
  for(const k of ["P","S"]){
    const m=new Map;
    for(const c of data.cards[k]){
      if(!c||typeof c!=="object"||!captureText(c.id,120))throw Error("偶像卡结构无效");
      const id=captureText(c.id,120);const card={id,type:k,name:captureText(c.name,300),masterId:captureText(c.masterId,80),character:captureText(c.character,100),characterId:captureText(c.characterId,80),rarity:captureText(c.rarity,30),attribute:captureText(c.attribute,40),isUR:c.isUR===true,level:captureNum(c.level,0,10000),evolutionStage:captureNum(c.evolutionStage,0,20),awakePoint:captureNum(c.awakePoint),quantity:captureNum(c.quantity),series:captureText(c.series,40),unitId:captureText(c.unitId,20),inspirationAttribute:captureText(c.inspirationAttribute,30),stats:Object.fromEntries(["Vo","Da","Vi","Me"].map(k=>[k,captureNum(c.stats?.[k],0,100000)])),tags:Array.isArray(c.tags)?c.tags.filter(x=>typeof x==="string"&&/^[a-z]{2,15}$/.test(x)).slice(0,20):[]};
      m.set(id,card);
    }
    cards[k]=[...m.values()];
  }
  const status={};
  for(const k of ["books","P","S"]){
    const m=data.capture?.[k];const count=k==="books"?books.length:cards[k].length;
    const expected=captureNum(m?.expected,0,50000);
    status[k]={count,expected,complete:m?.complete===true&&expected===count,observed:!!m};
  }
  return {books,cards,customTerms:[...customMap.values()].slice(0,5000),status,unmapped,unknownLevel,exportedAt:captureText(data.exportedAt,80)};
}
function registerCaptureTerms(terms){
  for(const t of terms||[]){
    if(!t||typeof t.id!=="string"||!/^game-[a-z0-9-]+$/.test(t.id)||!t.n||by[t.id])continue;
    // This record is constructed by sanitizeCapture, or validated imported backup.
    const rec={id:t.id,n:captureText(t.n),j:captureText(t.j),mode:"待校对",group:"其他",fx:captureText(t.fx,800),how:"此词条来自游戏库存，刷取前置尚未整理。",req:"请按日文原名核对。",cost:"",src:["capture"],mem:0,auto:false,priority:4};
    T.push(rec);by[rec.id]=rec;
  }
  if(!MODES.includes("待校对"))MODES.push("待校对");
  if(!GROUPS.includes("其他"))GROUPS.push("其他");
}
function mergeCapture(state,c){
  // Full snapshots may replace prior captured rows only; partial lists only add/update.
  let old=state.books.filter(b=>!(b.captured&&c.status.books.complete));
  const bookMap=new Map(old.map(b=>[b.id,b]));for(const b of c.books)bookMap.set(b.id,b);
  const cards={};
  for(const k of ["P","S"]){const prior=c.status[k].complete?[]:state.cards?.[k]||[];const m=new Map(prior.map(x=>[x.id,x]));for(const x of c.cards[k])m.set(x.id,x);cards[k]=[...m.values()]}
  const books=[...bookMap.values()];
  return {...state,books,cards,customTerms:c.customTerms,captureStatus:{...state.captureStatus,...Object.fromEntries(Object.entries(c.status).filter(([k,v])=>v.observed)),exportedAt:c.exportedAt},selected:(state.selected||[]).filter(id=>bookMap.has(id))};
}
