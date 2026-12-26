/* 2026-12-26; source abbreviations refer to local guide collection and linked Japanese Wiki. */
const SOURCES={
 gradNote:{name:"ひるね · GRAD词条刷取实战",url:"https://note.com/myuu_tro/n/n9d790a143d92"},
 capture:{name:"游戏库存采集",note:"来自本地只读监听器，未校对的词条保留原日文。"},
 nov:{name:"2026NOV 最新词条选择表",note:"合书规划表、TIPS；偏好模板，非万能最优。"},
 pdf:{name:"2026 sayhalo 版本合书全流程",note:"第2–11页；提纯、面团、四种合书路线。"},
 formula:{name:"Sayhalo公式，必看 + 补票流",note:"2/3/4 综合与改 Link；玩家经验。"},
 halo:{name:"日文 Wiki · say Halo",url:"https://wikiwiki.jp/shinycolors/say%20%E2%80%9DHalo%E2%80%9D%E7%B7%A8"},
 book:{name:"日文 Wiki · ノウハウブック",url:"https://wikiwiki.jp/shinycolors/ノウハウブック"},
 grad:{name:"日文 Wiki · GRAD アビリティ一覧",url:"https://wikiwiki.jp/shinycolors/アビリティ一覧"},
 step:{name:"日文 Wiki · S.T.E.P.",url:"https://wikiwiki.jp/shinycolors/S.T.E.P.編"},
 old:{name:"2026JAN 词条表 / SAYHALO 萌新向介绍",note:"历史参考，旧版100AP等不沿用。"},
 buff:{name:"D.buff发动顺序小课堂",note:"2022/09，旧版记录，现版本上限应再核验。"},
 cncommunity:{name:"B站 · 冬樱十六夜 enza攻略合集",url:"https://www.bilibili.com/video/BV1bc57z2EFB/",note:"包含GRAD词条刷取、书本词条拆分融合与词条构筑。"},
 stage:{name:"培育数值公式.md",note:"283Stage 独立剧本的数值公式；不与 Halo 混用。"}
};
const T=[];
function add(id,n,j,mode,group,fx,how,req="",cost="",src="nov,book",mem=0,auto=false,priority=2){T.push({id,n,j,mode,group,fx,how,req,cost,src:src.split(","),mem,auto,priority})}
add("head","头词条","基礎ノウハウ","共通","基础","入场能力；具体属性随头的类型变化","任何模式成书自带，不能删；优化高数值头","必占1格","","nov,book,pdf",0,true,1)
add("mood","心情","ファンの声援","STEP","基础","开局状态相关；非通用目标","STEP 粉丝目标可引入；合书时尽量避免无关粉丝试镜","产生条件以游戏内为准","","nov,pdf",0,false,4)
add("mem5","思出++","思い出(ノウハウ)++","共通","回忆","回忆增长 +5%","Halo 多打试镜争取亲爱100；结束概率出书。现有赠送书也可提取","满亲爱100；优先Lv5；与 + 在一本中难共存","","book,pdf,nov",5,false,1)
add("mem3","思出+","思い出(ノウハウ)+","共通","回忆","回忆增长 +3%","同思出++，临时替代；不要误当成+5%","亲爱100，成书随机","","book",3,false,3)
for(const [k,j,label,lo,hi,one,two,three,pfx] of [
["le","Leader","LE","10%","15%","Me×4","Me×6","Vo/Da/Vi/Me各1、ALL×2","ロールモデル"],
["ce","Center","CE","5%","10%","Vo/Da/Vi/Me各1","Vo/Da/Vi各1、Me×2","Vo/Da/Vi/Me各1","スペシャリスト（Center）"],
["vo","Vocal","Vo","10%","15%","Vo×4","Vo×4、Da/Vi各1","Vo×5、ALL×3","スペシャリスト（ボーカル）"],
["da","Dance","Da","10%","15%","Da×4","Da×4、Vo/Vi各1","Da×5、ALL×3","スペシャリスト（ダンス）"],
["vi","Visual","Vi","10%","15%","Vi×4","Vi×4、Vo/Da各1","Vi×5、ALL×3","スペシャリスト（ビジュアル）"]]){
 add(k+"1",label+"单圈",j+"適正◯","GRAD","适正","对应位置补正 +"+lo,"GRAD 习得后出书看概率","无前置（位置对应）",one,"grad,book,nov",0,false,2);
 add(k+"2",label+"双圈",j+"適正◎","GRAD","适正","对应位置补正 +"+hi,"先单圈，习得双圈后成书","对应位置单圈",two,"grad,book,nov",0,false,2);
 add(k+"3",label+"三圈",pfx,"GRAD","适正",k==="le"?"LE全位置补正+20%":"对应位置 "+(k==="ce"?"全基础":"主属性")+"加成+10%","完成前置后学习；掉落仍随机",k==="le"?"三色大师 + LE双圈":k==="ce"?"四区满足度各≥50% + CE双圈":j+"双圈 + 对应大师 + 对应上限+++",three,"grad,book,nov",0,false,3);
}
add("all1","全才小","オールラウンダー◯","GRAD","适正","各位置对应基础加成+5%","GRAD 学习后抽书","无","四种各1、ALL×1","grad,book,nov")
add("all2","全才大","オールラウンダー◎","GRAD","适正","对应位置补正 +10%","GRAD 学习后抽书","先全才小","四种各1、ALL×2","grad,book,nov")
for(const [a,j] of [["Vo","Vocal"],["Da","Dance"],["Vi","Visual"]])add("ace"+a,a+" CE特化","エース（"+j+"）","GRAD","适正","CE对应属性位置加成+20%，三色同组不叠","GRAD 对应上限及大师路线","对应属性上限+++、大师、Me上限++",a+"×6、Me×2","grad,book,nov",0,false,3)
add("wing3","3%补正","基礎能力値UP(+3%)","WING","基础","全基础值+3%","WING第4季 THE LEGEND（10万粉试镜）通过4次，结束后概率出书","与GRAD 6%独立；随机出书","","pdf,book,nov",0,false,2)
add("grad6","6%补正","基礎能力値UP(+6%)","GRAD","基础","全基础值+6%","三色大师路线，学到后抽取","三色大师；建议先在A/B/C区各做≥10%满意度解锁上限+", "ALL×3","grad,book,nov",0,false,2)
add("expert","5%专家","スペシャリスト","GRAD","适正","全位置补正+5%","学习全才大、四区满意度各≥20%","全才大、四区20%以上","四种各1、ALL×1","grad,book,nov",0,false,1)
add("rom","浪漫主义","ロマンチスト","GRAD","回忆","回忆+5%；高回忆AP最高10%","先D区满意度100%解锁Me上限+++；回复量+；习得后抽书","Me上限+++、メンタル回復量+","Vo/Da/Vi×2、ALL×2","grad,book,nov",5,false,2)
add("memHigh","思高","アピールUP(思い出高)","GRAD","AP","随回忆槽上升，AP最高10%","GRAD 直接学习，出书看概率","无","Vo/Da/Vi各1、Me×2","grad,book,nov",0,false,1)
add("memLow","思低","アピールUP(思い出低)","GRAD","AP","低回忆AP最多20%","GRAD学习后出书看概率","无","Vo/Da/Vi各1、Me×2","grad,book")
add("slow","后发","スロースターター","GRAD","AP","后期回合增益最多20%","GRAD学习后出书看概率","无","Vo×3、Me×3","grad,book")
add("start","先发","スタートダッシュ","GRAD","AP","前期回合增益最多10%","GRAD学习后出书看概率","无","Da×3、Vi×3","grad,book")
add("perfect","10%无暇","パーフェクトリィ","GRAD","AP","全属性AP+10%","三色上限+后点大师，学习无暇","Vo/Da/Vi三大师","Vo/Da/Vi×2、ALL×1","grad,nov",0,false,1)
add("popular","人气者","人気者","GRAD","功能","评委兴趣×1.03（旧表1.05为历史值）","任意灵感凑够学习，出书看概率","火力不足或推评委时可用","任意×8","grad,nov",0,false,1)
add("mentalist","血多少","メンタリスト","GRAD","AP","高Me最高5%、低Me最高10% AP","GRAD 学Me上限+++和回复量+，再学习","D区满意度100%解锁Me上限+++；回复量+","Me×6、ALL×3","grad,nov")
add("spurt","血少最多30AP","スパート","GRAD","AP","低Me最高30% AP","先血多少，再学习冲刺","メンタリスト","Me×5","grad,nov",0,false,3)
add("quick","血多10AP","クイックスタート","GRAD","AP","高Me最高10% AP","先学メンタリスト，再学快启动","メンタリスト","Me×5","grad")
add("tough","血上限最多20AP","タフネス","GRAD","AP","最大Me越高AP越高，上限20%","D区满意度100%解锁Me上限+++；LE双圈后学习","D区满意度100%解锁Me上限+++；LE双圈","Me×6、ALL×3","grad,nov",0,false,1)
add("riseG","昂扬 GRAD","昂揚(G.R.A.D.)","GRAD","AP","单一色履历，最多30% AP","先完成四项前置并保留灵感","LE双圈、后发、先发、全才大","Me×6、ALL×2","grad,book,nov",0,false,3)
for(const [k,j,n] of [["Vo","歌姫","Vo"],["Da","プロダンサー","Da"],["Vi","トップモデル","Vi"]])add("halo"+k,n+"属20AP",j+"(say Halo)","HALO","AP","异色履历累计AP最高20%；"+n+"≥2000","裸属性须≥2000才有关键词、才可发现；发动判定可含补正","2025/03/19由100%改为20%；两次异色/复合履历可达上限","","book,halo,nov",0,true,1)
add("ext1","延长1","パッシブスキル延長","HALO","功能","1%概率延续本回合被动到下一回合","完成度≥51%后结束产书","和延长2属同一组；不是确定触发","","book,nov",0,true,2)
add("ext2","延长2","パッシブスキル延長+","HALO","功能","2%概率延续被动，不占下回合常规槽","完成度达100%后结束产书","不需要时收尾前调整队伍位置清完成度","","book,nov,pdf",0,true,2)
add("facility1","设施效率1","施設効率相談","HALO","回忆","回忆增长+3%","亲爱等级3后在合同练习中进行设施效率相談","不想出词条就不要选咨询","","book,old,nov",3,false,2)
add("facility2","设施效率2","施設効率相談+","HALO","回忆","回忆+5%和AP+3%","先设施效率相談，再解锁+并进行咨询","亲爱约80（旧攻略）；实际解锁看游戏","","book,old,nov",5,false,2)
add("comprehensive","综合能力练习","総合能力強化練習","HALO","AP","三色关键词都有时AP+15%","三属性≥1000解锁；参加综合练习","成品培育可自然学，一般不占最终书目标槽","","book,pdf,nov",0,true,3)
add("idol","偶像10AP","アイドル","HALO","AP","拥有アイドル关键词时全AP+10%","Halo完成或按允许的中断流程产生偶像关键词；结束抽书","可在Halo最后生成，不需要在STEP预占同名目标","","pdf,nov,book,halo",0,true,1)
add("riseH","昂扬 SAYHALO","昂揚(say Halo)","HALO","AP","单色履历最高30%；可与GRAD昂扬共存","完成度100%后产书","不想出可在结束前清零完成度","","book,nov",0,true,2)
add("tail","尾词条","目標達成ノウハウ","STEP","基础","随季度目标加能力；视尾等级与数值","STEP 通常自然产生，预留它的槽","可视持有橡皮及计划去除；不保证自动被挤走","","book,pdf,nov",0,true,3)
add("unity","团结一致","一致団結","GRAD","AP","仅一个原组合时+50% AP","先思高、思低、人气者、全才大","适合纯组；混组不要选","Vo/Da/Vi/Me×2、ALL×2","grad,nov",0,false,3)
add("twa3","3%属性暮光","基礎能力値UP(3%)(トワコレ)","暮光","基础","暮光特殊属性补正+3%","使用有对应初期习得能力的トワコレP育成；出书看概率","不可按普通STEP写入；最终HALO由对应P生成","","book,pdf,nov",0,true,3)
add("twa10","10回忆暮光","思い出増加量UP(トワコレ)","暮光","回忆","回忆增长+10%","使用有10%回忆初期能力的暮光P最后出书","卡上核对；不要用另一种暮光；通常不写入","","book,pdf,nov",10,true,1)
add("leSwap","LE换刀","交換数UP(Leader)","道具","功能","LE第2回合换牌数+1","283Stage商店获得对应技能书道具","用道具直接写进指定技能书，注意同名不可重复","","nov,book",0,false,4)
add("leEnergy","LE气力","気力充填（Leader）","GRAD","功能","LE第2回合气力+1","GRAD学习，2026-06-29追加","四区满意度≥50%、人气者、LE双圈","Me×4、ALL×2","nov,grad",0,false,4)
add("spotVi","Vi脚光","脚光（Visual）","GRAD","适正","LE位Vi补正+20%，脚光同组","2026-12-17新增，优先Vi LE按需","Vi上限+++、LE双圈、Vi大师","Vi×5、Me×4、ALL×1","grad",0,false,3)
for(const [id,n,j,fx] of [["weak","打弱","打たれ弱い","受伤+10%"],["strong","打强","打たれ強い","受伤-5%"],["quiet","物静","物静か","兴趣×0.97"],["attentionUp","瞩目UP","注目度UP","瞩目上升"],["attentionDown","瞩目DOWN","注目度DOWN","瞩目下降"]]) add(id,n,j,"GRAD","功能",fx,id==="weak"?"复活赛失败对应词条":id==="strong"?"复活赛胜利对应词条":"按GRAD能力盘确认并学习","配队特殊需求","","nov,grad",0,false,4);
const PRESET={
 LE:["head","mem5","le1","le2","all1","all2","le3","wing3","grad6","expert","rom","tough","riseG","haloVo","haloDa","haloVi","idol","riseH","twa10","leSwap","leEnergy"],
 CE:["head","mem5","ce1","ce2","all1","all2","ce3","aceVo","wing3","grad6","expert","rom","riseG","haloVo","haloDa","haloVi","facility2","idol","riseH","tail","twa3"],
 single:["head","mem5","vo1","vo2","all1","all2","vo3","wing3","grad6","expert","rom","tough","riseG","haloVo","haloDa","haloVi","facility2","idol","riseH","tail","twa10"],
 support:["head","mem5","wing3","grad6","expert","rom","memHigh","perfect","popular","mentalist","tough","riseG","haloVo","haloDa","haloVi","ext2","facility1","facility2","idol","riseH","twa10"],
 starter:["head","mem5","expert","popular","tough","haloVo","haloDa","haloVi","ext1","ext2","facility1","facility2","idol","twa10"]
};
const GUIDES=[
{title:"GRAD刷取：编成、灵感与分季止损",tag:"GRAD",text:"刷词条先选能稳定过预选的P，高羁绊、高凸、词条显现相关S优先。四区20%专家比四区50%的CE三圈、LE气力容易。PR时尽量用一致色灵感，ALL不等于一致色，优先留给需要ALL的能力；Me灵感提高满意度效率较弱。6%与无暇先三色大师，建议到S2至少完成一个大师并解锁第二色上限，到S3开头处理第三色10%满意度；6%预留ALL×3，无暇只需ALL×1但还要三色各2。仅为玩家经验进度线，不是必定成功。高难推荐配队可在「配队工作台」选择GRAD路线，按实际灵感筛选。",src:["gradNote","grad"]},
{title:"中文社区术语速查",tag:"入门",text:"技能书（词条书）：育成结束获得、供STEP或Halo继承的书。刷词条：按条件学习或达成后，让目标词条出书。提纯：去掉杂项，把目标词条单独留在干净的书上。坯子书：用于继续合书的半成品；面团：把通用词条归并成的小组件；成书：最终用于培育的书。头与尾：每本书首条基础词条、STEP季度任务词条。单双圈/三圈：位置适正与对应进阶词条；全才：全位置补正，专家：5%补正，无暇：10%AP。思出：回忆槽增速，炸弹：回忆Appeal，刀：主动技能；AP：Appeal倍率增益，三幻神：Halo三色各20AP，双昂扬：两剧本昂扬。2/3/4综合：综合能力强化练习次数；补票：先走试镜流程等高灵感周补课程；挂件：功能/Buff位；单偏：Vo、Da或Vi输出位。满破、满凸：4次突破。以后统一沿用中文社区攻略的术语，日文原名留作查表。",src:["pdf","nov","formula","cncommunity"]},

{title:"合书：从单词条到母本",tag:"STEP",text:"先刷可写入高等级词条；给来源书命名（角色、颜色、日期、词条）。以两本空白书搭配来源书进STEP提纯，先看继承结果再继续。将共用词条做成若干面团（回忆、补正、AP、位置）；3本带入逐轮合并，保留最接近目标的结果。输入书不会消耗。最终一本最多21项（含头尾），STEP有随机读取和写入两个阶段，结果未必等于输入并集。",src:["pdf","book","step"]},
{title:"Halo综合合书：速度路线",tag:"HALO",text:"玩家攻略中的一种路线：先凑基础词条（延长路线11个有用项+头；不出延长与昂扬则14个+头），带合适暮光P进Halo；第二季度前攒灵感、解散团队后完成度＋合同；不要打粉丝试镜，半决赛按攻略走失败路线以控制生成。第三季补属性和无粉试镜，三色1000解锁综合，最后四次综合拉到三色裸属性2000。目标预留三幻神、综合、偶像、暮光，以及按需的延长/昂扬。需去掉多余尾或综合时按游戏内橡皮擦规则，先做槽位预算。",src:["pdf","halo","book"]},
{title:"Halo上课精合：多留一个有效槽",tag:"HALO",text:"已有接近成品书后再做。用合适暮光P携带母本，清理多余综合/尾；第一季跑属性课，二季按材料做升房与完成度，控制粉丝和决赛。第三季先补属性，再打无粉试镜；避免不需要的合同。目标是少一个无用的综合词条，而不是无意义刷属性。",src:["pdf","formula"]},
{title:"GRAD：优先救急词条，再追难词条",tag:"GRAD",text:"入门先收回忆++、专家、人气、血上限、三幻神与回忆暮光；再刷6%、适正单双圈、全才、浪漫主义；高阶再刷三圈、ACE和双昂扬。刷出的Lv5优先保护，记录来源书。高等级刷出于强化期更省资源；出现在书里与角色习得是两件事，等级影响STEP继承或Halo学习成本，不改变词条本身效果。",src:["pdf","book","grad"]},
{title:"实际育成：2 / 3 / 4 综合",tag:"HALO",text:"2综合适合挂件和低成本成品；3综合适合输出和通用位置，目标45灵感、13–14次试镜；4综合适合高属性输出，目标60灵感、10次试镜。三/四综合需在首次试镜前先做七灵感非睡觉合同并离脱不需要成员。首季收集，二季选择适当粉丝试镜，三季按需求选AP或STEP充能，最后合宿两次综合。低灵感周可以先走离脱/试镜流程，再在高灵感周补课，注意不稳定性。",src:["formula","halo"]},
{title:"版本校正与词条冲突",tag:"规则",text:"旧Halo 100AP三幻神已调成20AP。单色昂扬按履历类别计，复合或异色会破坏单色条件；两种昂扬能并用，但与三幻神的打法存在取舍。发出三色关键词需要裸2000，战斗发动三幻神可吃基础补正。纯组团结与三组合日花队不兼容。21槽计入头和尾；溢出时非头词条可能随机被挤掉。",src:["book","halo","nov"]},
{title:"Buff学习顺序与Fes",tag:"FES",text:"2022年玩家攻略认为先学的被动先判定，LE优先，CE较后。实际应参考当前Fes规则及技能组限制（旧6槽数据不能当作当前固定上限）。优先学习关键高倍率被动，避免无价值白Buff挤爆发。结合出卡时的下一期Fes规则，而非预告当天规则。",src:["buff","book"]},
{title:"283Stage培育（独立模式）",tag:"STAGE",text:"本地实测记录：课程属性增量=向下取整（季度基础值×属性比例×舞台系数×(1+0.1×剩余换牌)×(1+P/S加成合计)）。季度基础为50/55/60/80；主属性100%，副30%/10%；舞台大成功最高1.5倍。该公式仅供283Stage模式，不适用于Halo。",src:["stage"]},
{title:"新手攻略阅读路线",tag:"入门",text:"先懂剧本分工：WING挖矿，GRAD取词条，STEP合书，Halo现代育成；然后用简单2/3综合做成品，再慢慢收高等级词条、分化LE/CE/单偏/挂件。G6-7是玩家目标建议，不是保证。以实际卡库、现行版本及队伍轴为准。",src:["nov","pdf","formula","old"]}
];
