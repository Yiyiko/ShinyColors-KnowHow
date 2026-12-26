#!/usr/bin/env python3
"""Build a factual, public card reference from ShinyColorsDB's public DataSite API.
No game API, account data, images, story/dialogue, or raw API bodies are saved.
Single request at a time, 3 seconds minimum spacing, persistent resume and fail-stop.
"""
import argparse, json, os, re, time, unicodedata, urllib.parse, urllib.request, urllib.error
from pathlib import Path
from datetime import datetime, timezone

BASE="https://api.shinycolors.moe/info/"
UA="ShinyColors-KnowHow public factual card index (contact via github.com/Yiyiko/ShinyColors-KnowHow)"
ROOT=Path(__file__).resolve().parent.parent
STATE=Path(os.environ.get("LOCALAPPDATA",str(ROOT)))/"Temp"/"SC-KnowHow-card-collection"
STATE.mkdir(parents=True,exist_ok=True)
INDEX=STATE/"index.json"
DETAILS=STATE/"details.json"
PROGRESS=STATE/"progress.json"
STOP=STATE/"STOP"
CATEGORIES={"P_UR","P_SSR","P_SR","P_R","P_N","S_UR","S_SSR","S_SR","S_R","S_N"}
last=0.0
class Blocked(Exception): pass
def iso():return datetime.now(timezone.utc).isoformat(timespec="seconds")
def atomic(path,obj):
    p=path.with_suffix(path.suffix+".tmp")
    p.write_text(json.dumps(obj,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    p.replace(path)
def read(path,default):
    try:return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:return default
def get(route,delay):
    global last
    if STOP.exists():raise Blocked("local stop flag")
    elapsed=time.monotonic()-last
    time.sleep(max(0,delay-elapsed))
    if STOP.exists():raise Blocked("local stop flag")
    req=urllib.request.Request(BASE+route,headers={"User-Agent":UA,"Accept":"application/json"})
    last=time.monotonic()
    try:
        with urllib.request.urlopen(req,timeout=30) as f:
            if f.status!=200:raise Blocked("HTTP "+str(f.status))
            raw=f.read(8_000_001)
            if len(raw)>8_000_000:raise Blocked("Unexpected response size")
            return json.loads(raw)
    except urllib.error.HTTPError as e:
        if e.code in (403,429,503,401):raise Blocked("HTTP "+str(e.code)+" - stopping without retry")
        raise
def strv(v,n=100):
    return str(v)[:n] if isinstance(v,(str,int,float)) and not isinstance(v,bool) else ""
def num(v,default=None):
    return v if isinstance(v,(int,float)) and not isinstance(v,bool) else default
def scalar(v):
    if isinstance(v,bool) or v is None:return v
    if isinstance(v,(int,float)):return v
    if isinstance(v,str) and len(v)<=160 and re.fullmatch(r"[A-Za-z0-9_,.\-+:/ ]*",v):return v
    if isinstance(v,list):return [scalar(x) for x in v[:40] if scalar(x) is not None]
    if isinstance(v,dict):return {k:y for k,x in v.items() if k not in ("description","name","text","effectDescription","effectName","skillDesc","cardHash","bigPic1","bigPic2","smlPic") and (y:=scalar(x)) is not None}
    return None
def facts(d):
    if not isinstance(d,dict):return {}
    keys=("effectType","attribute","targetGroup","targetNum","characterId","unitId","value","value2","value3","value4","turn","times","bonusScore","isFixed","conditionCategory")
    r={k:scalar(d[k]) for k in keys if k in d and scalar(d[k]) not in (None,"",[])}
    if d.get("conditions"):
        r["conditions"]=[scalar(x) for x in d["conditions"] if isinstance(x,dict)]
    nested=("addStatusSkillEffects","buffByAvoidSkillEffects","buffByDamageSkillEffects","delaySkillEffects","randomSkillEffects","removalTargetSkillEffects","statusEffectConvertSkillEffects")
    for key in nested:
        if isinstance(d.get(key),list) and d[key]:
            r[key]=[facts(x) if isinstance(x,dict) and "effectType" in x else scalar(x) for x in d[key][:80]]
    return r
def effect_list(a):
    return [facts(e) for e in a if isinstance(e,dict)] if isinstance(a,list) else []
def desc_meta(s):
    t=unicodedata.normalize("NFKC",str(s or ""))
    m={}
    chance=re.search(r"(?:確率|発動確率)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*%",t)
    uses=re.search(r"(?:最大|発動回数)\s*[:：]?\s*(\d+)\s*回",t)
    if chance:m["chance"]=float(chance.group(1))
    if uses:m["uses"]=int(uses.group(1))
    # Only keep game-mechanics condition flags, not copied prose.
    turns=re.findall(r"(\d+)\s*ターン(以前|以降)",t)
    for n,op in turns:m["maxTurn" if op=="以前" else "minTurn"]=int(n)
    mm=re.search(r"所属ユニット(?:が|の数が|の種類が)?\s*(\d+)(?:種類|組合|個)?以上",t)
    if mm:m["unitsMin"]=int(mm.group(1))
    for n,op in re.findall(r"メンタル\s*(\d+)%\s*(以下|以上)",t):m["mentalMax" if op=="以下" else "mentalMin"]=int(n)
    status={"注目度":"attention","リアクション回避":"avoid","思い出ゲージ":"memory","リラックス":"relax","パッシブスキル強化":"passiveBoost","アピール倍率":"multiplier","VocalUP":"vocalBuff","DanceUP":"danceBuff","VisualUP":"visualBuff","履歴":"history","ライブに参加":"memberPresence","ライブスキルが生成":"generated","発動制限":"restricted","キーワード":"keyword","Center":"center","Leader":"leader"}
    cond=re.findall(r"\[条件[:：]([^\]]+)\]",t)
    scope=" ".join(cond) if cond else t
    flags=[v for k,v in status.items() if k in scope]
    if flags:m["conditionFlags"]=flags
    if cond:m["hasCondition"]=True
    return m
def extra(x):
    if not isinstance(x,dict):return None
    r={"kind":strv(x.get("extraEffectType"),30),"members":[int(i) for i in re.findall(r"\d+",str(x.get("extraEffectMember")or""))],"effects":effect_list(x.get("extraSkillEffect"))}
    r.update(desc_meta(x.get("extraEffectDesc")))
    return r
def panel(p):
    r={"slot":num(p.get("panelSlot")),"type":strv(p.get("skillType"),30),"id":strv(p.get("skillId"),40),"unlock":num(p.get("panelReleaseEvolution"),0),"event":bool(p.get("panelReleaseByEvent")),"gold":num(p.get("panelIsGold"),0),"effects":effect_list(p.get("skillEffects"))}
    # Skill titles are game identifiers. No descriptive event text.
    if p.get("skillTitle"):r["name"]=strv(p["skillTitle"],160)
    desc=p.get("skillDesc")
    r.update(desc_meta(desc))
    if r["type"]=="passive" and desc:
        t=unicodedata.normalize("NFKC",str(desc))
        if "条件" in t or "確率" in t:r["hasCondition"]=True
    if p.get("extraEffect"):r["extra"]=extra(p["extraEffect"])
    return r
def triggered(desc):
    t=unicodedata.normalize("NFKC",str(desc or ""))
    for jp,en in (("ボーカルレッスン","vocal"),("ダンスレッスン","dance"),("ビジュアルレッスン","visual"),("ラジオ","radio"),("トーク","talk"),("雑誌撮影","photo"),("オーディション","audition"),("ユニットメンバー","unit"),("テンション","tension"),("エクセレント","excellent"),("パーフェクト","perfect"),("合同練習","joint"),("休む","rest")):
        if jp in t:return en
    return ""
def support_skill(x):
    return {"id":strv(x.get("skillId"),40),"name":strv(x.get("skillName"),100),"type":strv(x.get("skillType"),60),"attr":strv(x.get("skillAttribute"),30),"at":num(x.get("gainedAt")),"level":num(x.get("skillLevel")),"trigger":triggered(x.get("skillDesc"))}
def status_dict(x):
    if not isinstance(x,dict):return {}
    return {k:num(x.get(k)) for k in ("vocal","dance","visual","mental") if num(x.get(k)) is not None}
def meta(c,person):
    if c.get("cardType") not in CATEGORIES or not str(c.get("enzaId","")).isdigit():return None
    return {"id":str(c["enzaId"]),"uuid":strv(c.get("cardUuid"),36),"name":strv(c.get("cardName"),250),"type":c["cardType"].split("_")[0],"rarity":c["cardType"].split("_")[1],"characterId":str(person.get("idolId",c.get("idolId",""))),"character":strv(person.get("idolName"),80),"unitId":str(person.get("unitId","")),"inspiration":strv(person.get("hirameki"),30),"date":strv(c.get("releaseDate"),30),"method":strv(c.get("getMethod"),50),"modified":strv(c.get("lastModified"),40)}
def extract(d,meta_row):
    assert str(d.get("enzaId"))==meta_row["id"],"ID mismatch"
    out={**meta_row,"source":BASE+("pCardInfo" if meta_row["type"]=="P" else "sCardInfo")+"?cardId="+meta_row["uuid"],"checkedAt":iso(),"status":status_dict(d.get("cardStatus")),"panels":[panel(p) for p in (d.get("cardPanels")or[]) if isinstance(p,dict)]}
    if meta_row["type"]=="P":
        out["memory"]=[{"level":i,"effects":effect_list(m.get("memoryEffects")),"extra":extra(m.get("extraEffect"))} for i,m in enumerate(d.get("cardMemoryAppeals")or[]) if isinstance(m,dict)]
        out["charge"]=[{"level":i,"data":scalar(m)} for i,m in enumerate(d.get("memoryChargeSkills")or[]) if isinstance(m,dict)]
    else:
        out["support"]=[support_skill(s) for s in (d.get("cardSupportSkills")or[]) if isinstance(s,dict)]
        out["proficiencies"]=[scalar(s) for s in (d.get("cardProficiencies")or[]) if isinstance(s,dict)]
    return out
def progress(state,**kw):atomic(PROGRESS,{"updated":iso(),"state":state,**kw})
def collect_index(delay):
    idx=read(INDEX,{"people":{}})
    people=idx["people"]
    if not idx.get("idolIds"):
        ids=get("idolList",delay)
        if not isinstance(ids,list) or not ids:raise Blocked("idolList missing; no partial overwrite")
        idx["idolIds"]=[str(x["idolId"]) for x in ids if str(x.get("idolId","")).isdigit()]
        atomic(INDEX,idx)
    for n in idx["idolIds"]:
        if n in people:continue
        obj=get("idolInfo?idolId="+urllib.parse.quote(n),delay)
        if not isinstance(obj,dict) or str(obj.get("idolId"))!=n or not isinstance(obj.get("cardLists"),list):raise Blocked("idolInfo schema mismatch")
        people[n]=[m for c in obj["cardLists"] if isinstance(c,dict) and (m:=meta(c,obj))]
        atomic(INDEX,idx);progress("index",characters=len(people),totalCharacters=len(idx["idolIds"]),cards=sum(map(len,people.values())))
        print("INDEX",n,len(people[n]),flush=True)
    return list({x["id"]:x for cards in people.values() for x in cards}.values())
def export(catalog,details,path):
    # The public file is ID-keyed, includes explicit coverage, and never stores raw HTML/events.
    public={"schema":2,"updated":iso(),"source":"https://shinycolors.moe/","catalogCount":len(catalog),"detailCount":sum(1 for c in catalog if c["id"] in details),"cards":[details.get(c["id"],{**c,"checkedAt":None,"coverage":"index-only"}) for c in catalog]}
    atomic(path,public)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--limit",type=int,default=60,help="maximum newly requested card details this run")
    ap.add_argument("--delay",type=float,default=3.0)
    ap.add_argument("--output",type=Path,default=STATE/"card-db.json")
    ap.add_argument("--export-only",action="store_true")
    args=ap.parse_args();args.delay=max(3,args.delay);args.limit=max(0,min(160,args.limit))
    details=read(DETAILS,{})
    if args.export_only:
        idx=read(INDEX,{"people":{}});catalog=list({x["id"]:x for cards in idx["people"].values() for x in cards}.values());export(catalog,details,args.output);print("EXPORT",len(catalog),len(details));return
    if STOP.exists():print("STOP flag exists");return
    catalog=[]
    try:
        catalog=collect_index(args.delay)
        print("CATALOG",len(catalog),flush=True);export(catalog,details,args.output)
        # UR, recent SSR, then older SSR and finally low rarities. Alternate P/S using date and rarity.
        r={"UR":5,"SSR":4,"SR":3,"R":2,"N":1}
        pending=[c for c in catalog if c["id"] not in details and c.get("uuid")]
        # Optional local priority list: never written to public exports or committed.
        priority={str(i) for i in read(STATE/"priority-ids.json",[]) if str(i).isdigit()}
        pending.sort(key=lambda c:(c["id"] in priority,r.get(c["rarity"],0),c.get("date","")),reverse=True)
        print("PRIORITY",sum(c["id"] in priority for c in pending),"pending of",len(priority),"local IDs",flush=True)
        failures=0; done=0
        for c in pending[:args.limit]:
            try:
                endpoint="pCardInfo" if c["type"]=="P" else "sCardInfo"
                raw=get(endpoint+"?cardId="+urllib.parse.quote(c["uuid"]),args.delay)
                if not isinstance(raw,dict) or not isinstance(raw.get("cardPanels"),list):raise ValueError("Missing cardPanels")
                d=extract(raw,c);d["coverage"]="api-detail"
                details[c["id"]]=d
                done+=1;failures=0
                atomic(DETAILS,details);progress("details",catalog=len(catalog),details=len(details),runDone=done,lastId=c["id"])
                if done%5==0:export(catalog,details,args.output);print("DETAILS",len(details),"/",len(catalog),flush=True)
            except Blocked:raise
            except Exception as e:
                failures+=1;print("SKIP",c["id"],type(e).__name__,flush=True)
                if failures>=3:raise Blocked("3 consecutive errors; stopping")
        export(catalog,details,args.output)
        progress("complete" if len(details)>=len(catalog) else "batch-complete",catalog=len(catalog),details=len(details),runDone=done,pending=len(catalog)-len(details))
        print("BATCH",done,"DETAILS",len(details),"/",len(catalog),flush=True)
    except Blocked as e:
        if catalog:export(catalog,details,args.output)
        progress("stopped",catalog=len(catalog),details=len(details),reason=str(e));print("STOP",str(e),flush=True)
if __name__=="__main__":main()
