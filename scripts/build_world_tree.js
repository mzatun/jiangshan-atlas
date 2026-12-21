#!/usr/bin/env node
/**
 * 由「江山时序」运行时数据库生成《中华文明时序世界树》本体（80 节点 / 3 维度 / 3 路线）。
 * 输出：ontology/zhonghua-civilization-kb.json、ontology/world-tree-config.json
 * 用法：node scripts/build_world_tree.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'ontology');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['js/lore_core.js', 'js/lore_detail.js', 'js/map_data.js', 'js/atlas_snapshots.js', 'js/milestone_sources.js', 'js/milestone_quotes.js', 'js/milestone_source_links.js', 'js/person_media.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const W = ctx.window;
const DYNASTIES = Object.fromEntries(W.DYNASTY_DATA.map(d => [d.key, d]));
const PROFILES = W.ATLAS_LORE_DATA.PERSON_PROFILES;
const JOURNEYS = W.ATLAS_LORE_DATA.HISTORICAL_JOURNEYS;
const QUOTES = W.ATLAS_MILESTONE_QUOTES || {};
const SOURCES = W.ATLAS_MILESTONE_SOURCES || {};
const SOURCE_LINKS = W.ATLAS_SOURCE_LINKS || {};
const PERSON_MEDIA = W.ATLAS_PERSON_MEDIA || {};

const DIMS = {
  polity:   { id: 'polity',   name: '政治与疆域', color: '#C0533E' },
  thought:  { id: 'thought',  name: '思想与学术', color: '#7A5AC8' },
  econ:     { id: 'econ',     name: '经济与科技', color: '#1F9388' },
  art:      { id: 'art',      name: '文学与艺术', color: '#C94B78' },
  society:  { id: 'society',  name: '民族与社会', color: '#5572C9' },
  exchange: { id: 'exchange', name: '中外与交流', color: '#2F7FBF' },
};

const EVIDENCE = [
  { id: 'space',  name: '地理空间', color: '#2F86C9', desc: '疆域政区、聚落关隘、水利通道与迁徙路线等可定位的空间实体' },
  { id: 'text',   name: '史事文献', color: '#C7952E', desc: '大事记、制度条文、典籍、诏令与可核验史源摘录' },
  { id: 'person', name: '人物行迹', color: '#C0567A', desc: '人物小传、行旅路线与关键历史主体的行动轨迹' },
  { id: 'relic',  name: '器物文艺', color: '#7D62C7', desc: '器物、科技造物、书法与文学典籍等可感文化载体' },
];
const EVID = Object.fromEntries(EVIDENCE.map(e => [e.id, e]));

const ERAS = [
  { id: 'e1', label: '先秦奠基 · 百家争鸣', short: '先秦', from: -403, to: -221, color: '#C9A227', dim: 'thought',
    dyns: ['zhanguo'],
    def: '周威烈王册命三晋至秦灭六国的一百八十余年。列国变法图强、百家争鸣，郡县制、水利工程与统一战争共同奠定中华文明的制度与思想底色。' },
  { id: 'e2', label: '秦汉一统 · 制度奠基', short: '秦汉', from: -221, to: 220, color: '#C94C4C', dim: 'polity',
    dyns: ['qin', 'xihan', 'donghan'],
    def: '秦首次建立中央集权大一统帝国，汉承秦制并独尊儒术、开通丝绸之路、设西域都护府。郡县、文字、丝路与史官传统在此定型。' },
  { id: 'e3', label: '魏晋南北朝 · 裂变融合', short: '魏晋南北朝', from: 220, to: 581, color: '#7C6FD6', dim: 'society',
    dyns: ['sanguo', 'xijin', 'dongjin', 'nanbei'],
    def: '政权更迭与南北对峙中，门阀政治、民族迁徙与佛教传播交织。孝文帝汉化改革、六朝文化、科学地理著述与南北制度整合，为隋唐统一积蓄条件。' },
  { id: 'e4', label: '隋唐气象 · 开放鼎盛', short: '隋唐', from: 581, to: 907, color: '#E08A3C', dim: 'exchange',
    dyns: ['sui', 'tang'],
    def: '隋重归一统、创三省六部与科举、凿大运河；唐承其制而开贞观、开元之盛，长安成为欧亚都会，玄奘西行、鉴真东渡与唐诗共同书写开放包容的文明高峰。' },
  { id: 'e5', label: '宋元变革 · 多元一体', short: '宋元', from: 907, to: 1368, color: '#2E9E8F', dim: 'econ',
    dyns: ['wudai', 'beisong', 'nansong', 'yuan'],
    def: '五代十国后宋辽夏金并立，交子、城市商业、理学与海贸承转并兴；元结束南北分裂，行省制、宣政院与京杭大运河把草原、高原、江南连为一体。' },
  { id: 'e6', label: '明清鼎革 · 集权转型', short: '明清', from: 1368, to: 1912, color: '#3E6FB0', dim: 'polity',
    dyns: ['ming', 'qing'],
    def: '明清皇权集权与疆域整合达于高峰，郑和远航、王阳明心学、一条鞭法与《四库全书》展现制度与文化成就；鸦片战争后被迫卷入近代世界体系。' },
  { id: 'e7', label: '近现代 · 共和复兴', short: '近现代', from: 1912, to: 2027, color: '#D94F70', dim: 'polity',
    dyns: ['roc', 'prc'],
    def: '辛亥革命终结帝制，五四运动与中国共产党成立开启新民主主义革命；历经长征与全面抗战，1949 年建立中华人民共和国，改革开放后重回世界舞台中心。' },
];
const ERA_BY_ID = Object.fromEntries(ERAS.map(e => [e.id, e]));

// 54 个文明节点（L4）：id, 朝代键, 名称, 文明维度, 证据形态, 时间, 释义, 要点, 实例, 站内溯源
const L4 = [
  // 先秦·战国（4）
  ['z_baijia', 'zhanguo', '百家争鸣与诸子思想', 'thought', 'text', '前403—前221',
    '战国列国竞争催生儒、道、法、兵、名、墨诸家，士人游说著书，形成中华思想元典与士人政治传统。',
    ['儒墨道法兵诸家并起', '孟子仁政民本', '屈原楚辞开骚体', '站内 7 位战国人物档案'],
    ['人物档案：孟子、商鞅、孙膑、屈原', '战国 summary：百家争鸣'], ['dynasty:zhanguo', 'person:mengzi', 'person:quyuan']],
  ['z_shangyang', 'zhanguo', '商鞅变法与秦制崛起', 'polity', 'text', '前356—前338',
    '秦孝公任商鞅废井田、奖耕战、行县制，前350年迁都咸阳，秦国由西陲诸侯转为兼并六国的制度强国。',
    ['废井田开阡陌', '军功爵与耕战', '前350迁都咸阳', '为秦统一奠定制度基础'],
    ['站内史事 zhanguo:-356：商鞅变法强秦、迁都咸阳', '人物档案：商鞅'], ['milestone:zhanguo:-356', 'person:shangyang']],
  ['z_dajiang', 'zhanguo', '都江堰与郑国渠：战国水利工程', 'econ', 'space', '前256—前246',
    '秦蜀守李冰修都江堰，韩水工郑国凿三百里郑国渠，成都平原与关中变为沃野，为大一统提供粮秣与人口基础。',
    ['都江堰：成都平原水利枢纽', '郑国渠：关中沃野', '水利与农业国家能力', '空间工程支撑兼并战争'],
    ['站内史事 zhanguo:-256：李冰修筑都江堰', '站内史事 zhanguo:-246：郑国渠三百里'], ['milestone:zhanguo:-256', 'milestone:zhanguo:-246']],
  ['z_qintongyi', 'zhanguo', '秦灭六国与统一战争', 'polity', 'text', '前230—前221',
    '秦王嬴政十年间次第攻灭韩、赵、魏、楚、燕、齐，终结列国纷争；站内专题以 10 站串联灭韩至齐降。',
    ['前230灭韩、前228灭赵', '前225水灌大梁灭魏', '前223灭楚、前222灭燕代', '前221齐降，六王毕四海一'],
    ['专题故事 qintongyi：秦灭六国（10 站）', '站内史事 zhanguo:-230～-221'], ['story:qintongyi', 'milestones:zhanguo']],
  // 秦（3）
  ['q_junxian', 'qin', '大一统郡县制与书同文', 'polity', 'text', '前221',
    '秦并天下后废分封、行郡县，分三十六郡（后增至四十余郡），统一文字、车轨与度量衡，确立中央集权国家基本框架。',
    ['行郡县、废分封', '书同文、车同轨', '统一度量衡', '中央集权制度的原点'],
    ['站内史事 qin:-221：统一六国称始皇帝，行郡县、书同文车同轨', '站内原文摘录 qin:-221'], ['milestone:qin:-221', 'quote:qin:-221']],
  ['q_greatwall', 'qin', '长城·直道·灵渠：秦帝国的空间工程', 'polity', 'space', '前215—前212',
    '蒙恬北击匈奴收河套并连筑长城，修九原至云阳秦直道；南开灵渠通湘漓，平岭南置桂林、象、南海三郡。',
    ['蒙恬收复河套', '万里长城与秦直道', '灵渠沟通湘漓', '岭南三郡纳入版图'],
    ['站内史事 qin:-215 北击匈奴筑长城', '站内史事 qin:-212 修秦直道', '站内史事 qin:-214 开灵渠置岭南三郡'], ['milestone:qin:-215', 'milestone:qin:-212', 'milestone:qin:-214']],
  ['q_yuxi', 'qin', '传国玉玺：受命于天的皇权符号', 'polity', 'relic', '前283—936',
    '以和氏璧制玺，刻“受命于天，既寿永昌”，成为帝制合法性象征；站内专题以 13 站追踪其从战国至五代后唐的流转。',
    ['和氏璧与玉玺形制', '受命于天、既寿永昌', '皇权合法性的物化符号', '13 站流转至五代后唐'],
    ['专题国器 yuxi：传国玉玺（13 站）', '站内人物档案：传国玉玺'], ['story:yuxi', 'person:yuxi']],
  // 西汉（4）
  ['x_zhangqian', 'xihan', '张骞出使西域与丝路开辟', 'exchange', 'person', '前138—前126',
    '张骞两度出使西域，凿空汉与中亚诸国交通，史称“凿空丝绸之路”；站内行迹以 9 站呈现其出使与归汉。',
    ['凿空西域', '9 站行迹路线', '汉与中亚直接往来', '丝绸之路的起点事件'],
    ['行迹路线 zhangqian：张骞（9 站）', '站内史事 xihan:-138 张骞出使西域'], ['journey:zhangqian', 'milestone:xihan:-138']],
  ['x_tuien', 'xihan', '推恩令与独尊儒术', 'polity', 'text', '前134—前127',
    '汉武帝采主父偃推恩令削弱诸侯，纳董仲舒议独尊儒术、置太学举孝廉，完成中央集权与官方意识形态建构。',
    ['推恩令分化诸侯', '独尊儒术与太学', '察举孝廉选官', '儒法合流的国家治理'],
    ['站内史事 xihan:-127：推恩令', '站内史事 xihan:-134：独尊儒术、置博士弟子'], ['milestone:xihan:-127', 'milestone:xihan:-134']],
  ['x_shiji', 'xihan', '《史记》与纪传体通史', 'art', 'text', '前91',
    '司马迁撰成《史记》，开创纪传体通史体例，记事上起黄帝下至汉武帝，奠定此后二十四史与史官传统。',
    ['纪传体通史开创', '本纪、世家、列传结构', '究天人之际，通古今之变', '人物档案：司马迁'],
    ['站内史事 xihan:-91：太史令司马迁撰成《史记》', '人物档案：司马迁'], ['milestone:xihan:-91', 'person:simaqian']],
  ['x_xiannhu', 'xihan', '西域都护府与昭宣中兴', 'polity', 'space', '前60',
    '前60年汉设西域都护府，郑吉首任，西域正式纳入版图；昭宣时期赵充国河湟军屯、呼韩邪朝汉、昭君出塞，边疆趋于稳定。',
    ['郑吉首任西域都护', '西域纳入汉朝版图', '赵充国河湟军屯', '昭君出塞与汉匈和亲'],
    ['站内史事 xihan:-60：设西域都护府', '站内史事 xihan:-61 河湟军屯、-51 呼韩邪朝汉、-33 昭君出塞'], ['milestone:xihan:-60', 'milestone:xihan:-61', 'milestone:xihan:-51', 'milestone:xihan:-33']],
  // 东汉（3）
  ['d_cailun', 'donghan', '蔡伦改进造纸术', 'econ', 'text', '105',
    '蔡伦奏进改进造纸术，以树皮、麻头、敝布、鱼网为原料制成“蔡侯纸”，书写材料轻便廉价，推动知识扩散与文教普及。',
    ['蔡侯纸原料与工艺', '书写载体革命', '降低典籍传抄成本', '影响后世造纸与印刷文明'],
    ['站内史事 donghan:105：蔡伦奏进改进造纸术（蔡侯纸）'], ['milestone:donghan:105']],
  ['d_banchao', 'donghan', '班超经营西域与甘英出使大秦', 'exchange', 'person', '73—97',
    '班超自 73 年出使西域，经营三十余年复通丝路；97 年遣甘英出使大秦（罗马），东汉声威远达中亚与波斯湾。',
    ['复通西域丝绸之路', '甘英出使大秦', '班勇续通西域', '陆上通道的维系'],
    ['站内史事 donghan:73 班超出使西域', '站内史事 donghan:97 甘英出使大秦', '人物档案：班超'], ['milestone:donghan:73', 'milestone:donghan:97', 'person:banchao']],
  ['d_zhangheng', 'donghan', '张衡地动仪与汉代天学', 'econ', 'relic', '132',
    '张衡造候风地动仪与浑天仪，以机械传感测知地震方位并观测天体运行，体现汉代科技制造与宇宙观。',
    ['候风地动仪', '浑天仪与天球测量', '机械传感的早期实践', '汉代科学的高峰'],
    ['站内史事 donghan:132：张衡造候风地动仪与浑天仪'], ['milestone:donghan:132']],
  // 三国（3）
  ['s_chibi', 'sanguo', '赤壁之战与三国鼎立', 'polity', 'text', '208—229',
    '208 年孙刘联军赤壁破曹，奠定三分格局；220 曹丕受禅建魏，221 刘备称帝续汉，229 孙权称帝，三国鼎立定型。',
    ['赤壁之战', '夷陵之战', '魏蜀吴相继称帝', '三国鼎立的形成'],
    ['站内史事 sanguo:222 夷陵之战、228 诸葛亮北伐、229 孙权称帝', '站内原文摘录 sanguo:222'], ['milestone:sanguo:222', 'milestone:sanguo:229', 'quote:sanguo:222']],
  ['s_jiupin', 'sanguo', '曹魏九品官人法与屯田', 'polity', 'text', '196—220',
    '东汉末曹操行屯田以恢复生产，220 年曹丕采陈群议行九品官人法选官，门阀士族政治由此获得制度通道。',
    ['许下屯田', '九品官人法', '门阀政治伏笔', '魏晋选官制度转型'],
    ['站内史事 donghan:196 曹操迎帝都许、始兴屯田', '站内史事 sanguo:220：九品官人法'], ['milestone:donghan:196', 'milestone:sanguo:220']],
  ['s_zhuge', 'sanguo', '诸葛亮南征与北伐', 'polity', 'person', '225—234',
    '225 年诸葛亮南征平定南中，228 年出祁山北伐，234 年病逝五丈原；站内行迹以 11 站串联隆中至五丈原。',
    ['七擒孟获平定南中', '六出祁山北伐', '隆中对战略', '11 站行迹路线'],
    ['行迹路线 zhugeliang：诸葛亮（11 站）', '站内史事 sanguo:225/228/234'], ['journey:zhugeliang', 'milestone:sanguo:234']],
  // 西晋（1）
  ['xj_yongjia', 'xijin', '八王之乱与永嘉南渡', 'society', 'text', '291—317',
    '291—306 年八王之乱耗尽西晋国力，内迁诸族起兵；311 年永嘉之乱洛阳陷落，衣冠南渡，东晋十六国格局开启。',
    ['八王之乱', '永嘉之乱洛阳陷落', '衣冠南渡', '南北朝分裂序幕'],
    ['站内史事 xijin:291 八王之乱、311 永嘉之乱、316 西晋亡', '站内史事 xijin:307 司马睿镇建邺'], ['milestone:xijin:291', 'milestone:xijin:311', 'milestone:xijin:316']],
  // 东晋（2）
  ['dj_feishui', 'dongjin', '淝水之战与南北对峙', 'polity', 'text', '383',
    '383 年谢安、谢玄以八万北府兵大破前秦苻坚大军，前秦随之瓦解，北方再分裂，南北对峙延续近两百年。',
    ['北府兵以少胜多', '前秦瓦解', '南北长期对峙', '站内原文摘录'],
    ['站内史事 dongjin:383 淝水之战', '站内原文摘录 dongjin:383'], ['milestone:dongjin:383', 'quote:dongjin:383', 'person:xiean']],
  ['dj_lanting', 'dongjin', '兰亭雅集与王羲之书法', 'art', 'relic', '353',
    '353 年王羲之与谢安等会稽山阴兰亭修禊赋诗，王羲之书《兰亭集序》，成为行书典范与东晋士人审美的象征。',
    ['兰亭修禊', '《兰亭集序》行书典范', '东晋门阀士人风雅', '书法成为独立艺术'],
    ['站内史事 dongjin:353 兰亭雅集、王羲之作《兰亭集序》', '站内原文摘录 dongjin:353'], ['milestone:dongjin:353', 'quote:dongjin:353', 'person:wangxizhi']],
  // 南北朝（3）
  ['nb_xiaowen', 'nanbei', '北魏孝文帝迁洛与汉化改革', 'society', 'text', '485—494',
    '485 年冯太后与孝文帝颁均田制、三长制；494 年迁都洛阳推行汉化改革，加速北方民族融合与制度整合，为隋唐统一奠基。',
    ['均田制与三长制', '迁都洛阳', '改汉姓、通婚姻、习汉制', '北方民族大融合'],
    ['站内史事 nanbei:485 均田制与三长制', '站内史事 nanbei:494 孝文帝迁洛汉化'], ['milestone:nanbei:485', 'milestone:nanbei:494', 'person:xiaowendi']],
  ['nb_science', 'nanbei', '祖冲之与郦道元：南北朝科学地理', 'econ', 'space', '429—527',
    '祖冲之精确推算圆周率并制定《大明历》，郦道元撰《水经注》系统记述河流水系与沿线地理，代表南北朝科学与地理书写高峰。',
    ['祖冲之圆周率与大明历', '郦道元《水经注》', '河流水系地理书写', '人物档案：祖冲之、郦道元'],
    ['人物档案：祖冲之（429—500）、郦道元（466—527）', '站内南北朝人物列表'], ['person:zuchongzhi', 'person:lidaoyuan']],
  ['nb_liuyu', 'nanbei', '刘裕北伐与南朝开启', 'polity', 'person', '410—420',
    '410 年刘裕灭南燕，413 年平谯蜀，417 年却月阵破魏并克洛阳、长安灭后秦；420 年代晋建宋，南朝开始。站内行迹 8 站。',
    ['灭南燕、平谯蜀、灭后秦', '却月阵破北魏', '420 代晋建宋', '8 站行迹路线'],
    ['行迹路线 liuyu：刘裕（8 站）', '站内史事 nanbei:420 刘裕代晋建宋'], ['journey:liuyu', 'milestone:dongjin:420']],
  // 隋（2）
  ['sui_yunhe', 'sui', '隋大运河与南北整合', 'econ', 'space', '605—610',
    '隋炀帝营建东都洛阳，605 年开通济渠、608 年开永济渠、610 年凿江南河，以洛阳为中心贯通南北，奠定此后千年漕运格局。',
    ['以洛阳为中心的运河网', '通济渠、永济渠、江南河', '沟通海河、黄河、淮河、长江、钱塘江', '南北经济整合'],
    ['站内史事 sui:605/608/610 开凿运河', '站内原文摘录 sui:605'], ['milestone:sui:605', 'milestone:sui:608', 'milestone:sui:610', 'quote:sui:605']],
  ['sui_keju', 'sui', '三省六部与科举制创立', 'polity', 'text', '581—605',
    '581 年隋立三省六部、颁《开皇律》；589 年灭陈结束近三百年分裂；605 年始设进士科，科举取士制度延续至 1905 年。',
    ['三省六部制', '《开皇律》', '589 年统一全国', '605 年始设进士科'],
    ['站内史事 sui:581 立三省六部', '站内史事 sui:589 隋灭陈统一', '站内史事 sui:605 始设进士科'], ['milestone:sui:581', 'milestone:sui:589', 'milestone:sui:605']],
  // 唐（6）
  ['t_zhenguan', 'tang', '贞观之治与《唐律疏议》', 'polity', 'text', '627—653',
    '627 年唐太宗改元贞观，任贤纳谏、完善制度，630 年灭东突厥被尊为天可汗；653 年《唐律疏议》颁行，集礼法之大成。',
    ['贞观之治', '天可汗体系', '《唐律疏议》', '律令制国家成熟'],
    ['站内史事 tang:627 贞观之治、630 灭东突厥、653 唐律疏议', '站内原文摘录 tang:630'], ['milestone:tang:627', 'milestone:tang:630', 'milestone:tang:653', 'quote:tang:630']],
  ['t_xuanzang', 'tang', '玄奘西行与鉴真东渡', 'exchange', 'person', '645—753',
    '645 年玄奘自天竺载经归长安译经；753 年鉴真第六次东渡日本传播律宗与唐文化。站内玄奘行迹 12 站。',
    ['玄奘西行求法与译经', '鉴真东渡日本', '佛教中国化与东亚文化交流', '12 站行迹路线'],
    ['行迹路线 xuanzang：玄奘（12 站）', '站内史事 tang:645 玄奘归长安、753 鉴真东渡'], ['journey:xuanzang', 'milestone:tang:645', 'milestone:tang:753']],
  ['t_changan', 'tang', '盛唐长安与丝路都会', 'exchange', 'space', '713—755',
    '开元盛世下长安为当时世界最大都市之一，安西、北庭都护府控扼西域，长安—河西—西域陆路畅通，大食、波斯、新罗、日本使者商旅云集。',
    ['长安：国际都会', '安西、北庭都护府', '开元盛世', '陆上丝路枢纽'],
    ['站内史事 tang:713 开元盛世、640 安西都护府、702 北庭都护府、747 高仙芝远征小勃律', '站内史事 tang:751 怛罗斯之战'], ['milestone:tang:713', 'milestone:tang:640', 'milestone:tang:702', 'milestone:tang:747']],
  ['t_anshi', 'tang', '安史之乱与唐由盛转衰', 'polity', 'text', '755—763',
    '755 年安禄山自范阳起兵，756 年陷长安、玄宗奔蜀，763 年平定；河朔三镇割据、河西陇右陷于吐蕃，唐由盛转衰。站内专题 10 站。',
    ['范阳起兵与马嵬驿', '两京收复与平叛', '河朔三镇割据', '10 站专题故事'],
    ['专题故事 anshi：安史之乱（10 站）', '站内原文摘录 tang:755/756'], ['story:anshi', 'milestone:tang:755', 'milestone:tang:763', 'quote:tang:755']],
  ['t_poetry', 'tang', '唐诗双璧：李白与杜甫', 'art', 'relic', '701—770',
    '李白与杜甫并称唐诗高峰，王维、高适、白居易、韩愈、柳宗元、刘禹锡共同构成唐代文脉。站内李白行迹 12 站，另有杜甫等档案。',
    ['诗仙李白与诗圣杜甫', '盛唐边塞、山水与现实主义', '古文运动与中唐诗歌', '李白 12 站行迹'],
    ['行迹路线 libai：李白（12 站）', '人物档案：杜甫、王维、白居易、韩愈'], ['journey:libai', 'person:libai', 'person:dufu']],
  ['t_liangshui', 'tang', '两税法与赋税转型', 'econ', 'text', '780',
    '780 年杨炎推行两税法，按资产田亩与户等征收夏秋两税，由人丁本位转向财产本位，是继租庸调之后中国赋税制度的重大转型。',
    ['杨炎与两税法', '由人丁税转向资产税', '夏秋两征', '影响宋明清财政'],
    ['站内史事 tang:780 杨炎推行两税法'], ['milestone:tang:780']],
  // 五代（1）
  ['wd_yanyun', 'wudai', '燕云十六州与五代十国地缘', 'polity', 'space', '907—960',
    '907 年唐亡后后梁、后唐、后晋、后汉、后周相继，十国并立。936 年石敬瑭割燕云十六州予契丹，华北门户洞开；939 年安南脱离中原。',
    ['五代更迭、十国并立', '936 割燕云十六州', '契丹改国号辽', '中原北方防线失衡'],
    ['站内史事 wudai:907/936/939 燕云十六州、安南脱离', '站内史事 wudai:951 后周建立、960 陈桥兵变'], ['milestone:wudai:907', 'milestone:wudai:936', 'milestone:wudai:939']],
  // 北宋（3）
  ['bs_chanyuan', 'beisong', '澶渊之盟与宋辽夏并立', 'polity', 'text', '1004—1044',
    '1004 年澶渊之盟宋辽约为兄弟之国，沿边设榷场互市；1038 年西夏立国，1044 年庆历和议形成宋、辽、夏长期并立格局。',
    ['澶渊之盟', '宋辽榷场互市', '西夏立国', '庆历和议'],
    ['站内史事 beisong:1004 澶渊之盟、1038 西夏立国、1044 庆历和议'], ['milestone:beisong:1004', 'milestone:beisong:1038', 'milestone:beisong:1044']],
  ['bs_jiaozi', 'beisong', '交子与宋代商业金融', 'econ', 'text', '1023',
    '1023 年成都设益州交子务，发行世界最早官方纸币“交子”；北宋城市商业、榷场与海外贸易繁荣，货币信用与市场网络达到新高度。',
    ['益州交子务', '世界最早官方纸币', '城市商业与榷场', '宋代经济繁荣'],
    ['站内史事 beisong:1023：益州交子务发行交子'], ['milestone:beisong:1023']],
  ['bs_xining', 'beisong', '熙宁变法与《资治通鉴》', 'polity', 'text', '1069—1084',
    '1069 年宋神宗任王安石推行熙宁变法，围绕理财整军；1084 年司马光编成《资治通鉴》；此后元祐更化与绍圣绍述反复，北宋党争加剧。',
    ['王安石熙宁变法', '司马光《资治通鉴》', '元祐更化与党争', '变法与保守的张力'],
    ['站内史事 beisong:1069 熙宁变法、1084《资治通鉴》、1085 元祐更化'], ['milestone:beisong:1069', 'milestone:beisong:1084', 'milestone:beisong:1085']],
  // 南宋（3）
  ['ns_yuefei', 'nansong', '岳飞北伐与绍兴和议', 'polity', 'text', '1134—1141',
    '1134—1140 年岳飞北伐收复襄阳六郡，郾城、颍昌大捷进逼朱仙镇；1141 年宋金订立绍兴和议，划淮河—大散关为界，岳飞被冤杀。',
    ['收复襄阳六郡', '郾城、颍昌大捷', '绍兴和议划淮河—大散关', '南宋偏安格局'],
    ['站内史事 nansong:1134/1140 岳飞北伐、1141 绍兴和议'], ['milestone:nansong:1134', 'milestone:nansong:1140', 'milestone:nansong:1141']],
  ['ns_zhuxi', 'nansong', '朱熹理学与鹅湖之会', 'thought', 'text', '1175',
    '1175 年朱熹与陆九渊鹅湖之会论学；朱熹集理学之大成，后经 1313 年元仁宗诏复科举、以程朱理学取士，成为元明清官方学术。',
    ['鹅湖之会', '朱熹集理学大成', '程朱理学官学化', '书院与学术争论'],
    ['站内史事 nansong:1175 鹅湖之会、1197 庆元党禁', '站内史事 yuan:1313 以程朱理学取士'], ['milestone:nansong:1175', 'milestone:nansong:1197', 'milestone:yuan:1313']],
  ['ns_yaoshan', 'nansong', '崖山海战与南宋覆亡', 'polity', 'text', '1276—1279',
    '1276 年元军入临安，恭帝出降；1279 年崖山海战张世杰覆师，陆秀夫负帝投海，南宋灭亡，元朝统一全国。',
    ['临安陷落', '崖山海战', '陆秀夫负帝投海', '元朝统一'],
    ['站内史事 nansong:1276 临安陷落、1279 崖山海战', '站内史事 yuan:1279 元统一全国'], ['milestone:nansong:1276', 'milestone:nansong:1279', 'milestone:yuan:1279']],
  // 元（2）
  ['y_xingsheng', 'yuan', '行省制与宣政院：多民族大一统', 'polity', 'space', '1279—1313',
    '元设中书省与十行省，1288 年设宣政院统辖吐蕃，西藏纳入中央管辖；首次将西藏、云南、漠北、东北纳入同一中央政权，并置澎湖巡检司。',
    ['中书省与十行省', '宣政院统辖吐蕃', '澎湖巡检司', '多民族统一国家治理'],
    ['站内史事 yuan:1282 澎湖巡检司、1288 宣政院、1307 行省格局定型'], ['milestone:yuan:1287', 'milestone:yuan:1288', 'milestone:yuan:1307']],
  ['y_tonghuihe', 'yuan', '郭守敬通惠河与海上漕运', 'econ', 'space', '1283—1293',
    '1283 年元廷开江南刘家港至直沽海上漕运，1293 年郭守敬凿通惠河，京杭大运河全线贯通；大都成为欧亚陆海贸易与文化枢纽，马可·波罗旅华见闻广传。',
    ['海上漕运航线', '郭守敬开凿通惠河', '京杭大运河全线贯通', '大都：欧亚陆海枢纽'],
    ['站内史事 yuan:1283 海上漕运、1293 通惠河', '站内史事 nansong:1275 马可·波罗随元廷南返'], ['milestone:yuan:1283', 'milestone:yuan:1293', 'milestone:nansong:1275']],
  // 明（4）
  ['m_zhenghe', 'ming', '郑和下西洋与明代官方远航', 'exchange', 'space', '1405—1433',
    '1405—1433 年郑和率宝船队自刘家港七下西洋，遍历东南亚、印度洋诸国，推动朝贡贸易与海上交流；1433 年后官方远航停罢。',
    ['七下西洋', '刘家港启航', '朝贡贸易与海上外交', '1433 年后官方远航终止'],
    ['站内史事 ming:1405 首次下西洋、1433 末次下西洋'], ['milestone:ming:1405', 'milestone:ming:1433', 'person:zhenghe']],
  ['m_yongle', 'ming', '《永乐大典》与明代文献工程', 'art', 'relic', '1408—1421',
    '1408 年解缙、姚广孝等历时五年编成《永乐大典》二万二千八百余卷，为中国古代规模最大的类书；1421 年明成祖迁都北京，南京为留都。',
    ['《永乐大典》二万二千八百余卷', '类书编纂传统', '1421 迁都北京', '国家文献工程'],
    ['站内史事 ming:1408 编成《永乐大典》、1421 迁都北京'], ['milestone:ming:1408', 'milestone:ming:1421']],
  ['m_yangming', 'ming', '王阳明龙场悟道与知行合一', 'thought', 'person', '1508—1519',
    '1508 年王守仁贬贵州修文龙场悟道，创立“知行合一”心学；1519 年督兵平定宁王朱宸濠之乱。站内行迹 10 站。',
    ['龙场悟道', '知行合一', '心学与主体精神', '10 站行迹路线'],
    ['行迹路线 wangyangming：王阳明（10 站）', '站内史事 ming:1508 龙场悟道、1519 平宸濠'], ['journey:wangyangming', 'milestone:ming:1508']],
  ['m_zhangjuzheng', 'ming', '张居正一条鞭法与隆庆开关', 'econ', 'text', '1567—1581',
    '1567 年“隆庆开关”开放福建月港海外贸易，1571 年隆庆和议开大同互市；1581 年张居正清丈田亩推行一条鞭法，赋役合并折银征收。',
    ['隆庆开关与月港', '隆庆和议与互市', '一条鞭法赋役折银', '白银经济与财政改革'],
    ['站内史事 ming:1567 隆庆开关、1571 隆庆和议、1581 一条鞭法'], ['milestone:ming:1567', 'milestone:ming:1571', 'milestone:ming:1581']],
  // 清（4）
  ['q_jiangyu', 'qing', '清代疆域奠定：台湾·漠北·西藏·新疆', 'polity', 'space', '1683—1759',
    '1683 年收台湾设台湾府，1689 年《尼布楚条约》划定中俄东段边界，1691 年多伦会盟喀尔喀内附，1727 年设驻藏大臣，1759 年平大小和卓设伊犁将军，奠定现代中国版图基础。',
    ['1683 台湾府', '1689《尼布楚条约》', '1691 多伦会盟', '1727 驻藏大臣', '1759 伊犁将军'],
    ['站内史事 qing:1683/1689/1691/1727/1759'], ['milestone:qing:1683', 'milestone:qing:1689', 'milestone:qing:1691', 'milestone:qing:1727', 'milestone:qing:1759']],
  ['q_siku', 'qing', '《四库全书》与乾嘉学术', 'art', 'relic', '1773',
    '1773 年乾隆开四库全书馆编纂《四库全书》，系统整理古典文献；同时借修书屡兴文字狱，文化集成与思想控制并存。',
    ['《四库全书》', '古籍整理与目录学', '乾嘉考据学', '文字狱的双重后果'],
    ['站内史事 qing:1773 开四库全书馆，同时借修书兴文字狱'], ['milestone:qing:1773']],
  ['q_yapian', 'qing', '鸦片战争与近代条约体系', 'polity', 'text', '1839—1901',
    '1839 年虎门销烟，1840 年第一次鸦片战争爆发，1842 年《南京条约》割香港岛、开五口通商；此后《北京条约》《马关条约》《辛丑条约》接踵而至，中国被卷入不平等条约体系。',
    ['虎门销烟', '《南京条约》割香港岛、开五口', '《马关条约》割台湾澎湖', '《辛丑条约》赔款四亿五千万两'],
    ['站内史事 qing:1839/1840/1842/1860/1895/1901'], ['milestone:qing:1839', 'milestone:qing:1840', 'milestone:qing:1842', 'milestone:qing:1895', 'milestone:qing:1901']],
  ['q_taiping', 'qing', '太平天国与晚清社会重构', 'society', 'text', '1851—1864',
    '1851 年金田起义，1853 年定都天京，1856 年天京事变转衰，1864 年湘军攻陷天京；站内专题 10 站。战乱催生湘淮集团与 1865 年江南制造总局等洋务实践。',
    ['金田起义与定都天京', '天京事变', '湘军与淮军崛起', '洋务运动兴起'],
    ['专题故事 taiping：太平天国（10 站）', '站内史事 qing:1865 江南制造总局'], ['story:taiping', 'milestone:qing:1851', 'milestone:qing:1864', 'milestone:qing:1865']],
  // 民国（4）
  ['roc_xinhai', 'roc', '辛亥革命与共和肇建', 'polity', 'text', '1911—1912',
    '1911 年武昌起义爆发，各省响应；1912 年中华民国成立，孙中山于南京就职，清帝退位，两千余年帝制终结。',
    ['武昌起义', '中华民国成立', '清帝退位', '共和制度肇始'],
    ['站内史事 qing:1911 武昌起义、roc:1912 中华民国成立'], ['milestone:qing:1911', 'milestone:roc:1912']],
  ['roc_wusi', 'roc', '五四运动与思想启蒙', 'thought', 'text', '1919—1921',
    '1919 年巴黎和会外交失利引发五四运动；1921 年中国共产党成立。新文化、马克思主义传播与反帝反封建运动汇流，重塑现代中国思想版图。',
    ['五四运动', '新文化运动', '马克思主义传播', '1921 年中国共产党成立'],
    ['站内史事 roc:1919 五四运动、roc:1921 中共一大'], ['milestone:roc:1919', 'milestone:roc:1921']],
  ['roc_changzheng', 'roc', '红军长征与战略转移', 'polity', 'person', '1934—1936',
    '1934 年中央红军自瑞金出发，1935 年遵义会议，1936 年会师陕甘；站内专题以 10 站呈现二万五千里长征。',
    ['瑞金出发', '遵义会议', '陕甘会师', '10 站专题行迹'],
    ['专题故事 changzheng：红军长征（10 站）', '站内史事 roc:1934/1935/1936'], ['story:changzheng', 'milestone:roc:1934', 'milestone:roc:1935', 'milestone:roc:1936']],
  ['roc_kangzhan', 'roc', '全面抗战与台湾光复', 'polity', 'text', '1937—1945',
    '1937 年七七事变全面抗战爆发，淞沪会战后国民政府西迁重庆；1938 年台儿庄大捷，1940 年百团大战；1945 年抗战胜利，中国收回台湾全岛与澎湖列岛。',
    ['七七事变', '台儿庄大捷', '百团大战', '1945 台湾光复'],
    ['站内史事 roc:1937/1938/1940/1945'], ['milestone:roc:1937', 'milestone:roc:1938', 'milestone:roc:1940', 'milestone:roc:1945']],
  // 中华人民共和国（2）
  ['prc_reform', 'prc', '改革开放与经济特区', 'econ', 'space', '1978—1990',
    '1978 年中共十一届三中全会开启改革开放；1980 年设深圳、珠海、汕头、厦门四大经济特区，1990 年开发开放上海浦东新区，沿海开放格局形成。',
    ['十一届三中全会', '四大经济特区', '浦东开发开放', '沿海开放格局'],
    ['站内史事 prc:1978 十一届三中全会、1980 四大经济特区、1990 浦东'], ['milestone:prc:1978', 'milestone:prc:1980', 'milestone:prc:1990']],
  ['prc_huigui', 'prc', '港澳回归与加入 WTO', 'exchange', 'text', '1997—2001',
    '1997 年中国对香港恢复行使主权，1999 年对澳门恢复行使主权，“一国两制”落地；2001 年中国加入世界贸易组织，深度融入全球经济体系。',
    ['1997 香港回归', '1999 澳门回归', '一国两制', '2001 加入 WTO'],
    ['站内史事 prc:1997 香港回归、1999 澳门回归、2001 加入 WTO'], ['milestone:prc:1997', 'milestone:prc:1999', 'milestone:prc:2001']],
];

if (L4.length !== 54) throw new Error('L4 must be 54, got ' + L4.length);

function eraOfDynasty(dk) { return ERAS.find(e => e.dyns.includes(dk)); }
function eraOfL4(id) { const row = L4.find(r => r[0] === id); if (!row) throw new Error('unknown L4 ' + id); return eraOfDynasty(row[1]); }

const nodes = [];
nodes.push({
  id: 'root', label: '中华文明时序世界树', categoryId: 'e1', level: 1, parent: null, layer: '文明总根',
  tags: { 历史时期: 'e1', 文明维度: 'thought', 证据形态: 'text' },
  definition: '以「江山时序」数据库为底本抽取的中华文明时序本体：以 7 大历史时期为干、18 个朝代为枝、54 个文明节点为叶，共 80 个节点，贯通前 403 年至当代。',
  keyPoints: ['7 大历史时期', '18 个朝代骨架', '54 个文明节点', '80 节点 / 3 维度 / 3 条探究路线'],
  examples: ['数据底本：mzatun/jiangshan-atlas 教学衍生版', '站内规模：549 条大事记、1781 处古地名、146 档人物史事国器'],
  importance: 1.0, difficulty: 1, studyTime: 30, hubScore: 1.0,
  sourceRefs: ['repo:mzatun/jiangshan-atlas', 'data:js/atlas_snapshots.js', 'data:js/lore_core.js'],
});

for (const era of ERAS) {
  const dyns = era.dyns.map(k => DYNASTIES[k]);
  const msCount = dyns.reduce((a, d) => a + d.milestones.length, 0);
  const setCount = dyns.reduce((a, d) => a + d.settlements.length, 0);
  const ppl = PROFILES.filter(p => era.dyns.includes(p.dynastyKey) && !p.isStory && !p.isRelic).length;
  nodes.push({
    id: era.id, label: era.label, categoryId: era.id, level: 2, parent: 'root', layer: '历史时期',
    tags: { 历史时期: era.id, 文明维度: era.dim, 证据形态: 'text' },
    definition: era.def,
    keyPoints: [`时段：${era.from} — ${era.to}`, `含 ${dyns.length} 朝：${dyns.map(d => d.title).join('、')}`, `站内大事记 ${msCount} 条 · 古地名 ${setCount} 处`, `人物档案 ${ppl} 档`],
    examples: [`代表节点：${L4.filter(r => eraOfDynasty(r[1]) === era).slice(0, 3).map(r => r[2]).join(' / ')}`, `朝代键：${era.dyns.join('、')}`],
    importance: 0.95, difficulty: 1, studyTime: 45, hubScore: 0.93,
    sourceRefs: [`era:${era.id}`, `dynasties:${era.dyns.join(',')}`],
  });
}

for (const [dk, d] of Object.entries(DYNASTIES)) {
  const era = eraOfDynasty(dk);
  const people = PROFILES.filter(p => p.dynastyKey === dk && !p.isStory && !p.isRelic).map(p => p.zh);
  nodes.push({
    id: `dyn_${dk}`, label: d.title, categoryId: era.id, level: 3, parent: era.id, layer: '朝代',
    tags: { 历史时期: era.id, 文明维度: era.dim, 证据形态: 'text' },
    definition: d.summary,
    keyPoints: [`起止：${d.fromYear} — ${d.toYear}`, `都城/中心：${d.seat}`, `站内大事记 ${d.milestones.length} 条`, `古地名/聚落 ${d.settlements.length} 处`],
    examples: [`站内人物：${people.slice(0, 7).join('、') || '—'}`, `里程碑示例：${d.milestones[0].year} ${d.milestones[0].headline.slice(0, 34)}`],
    importance: 0.86, difficulty: 2, studyTime: 60, hubScore: 0.82,
    sourceRefs: [`dynasty:${dk}`],
  });
}

for (const [id, dk, label, dim, ev, time, def, keyPoints, examples, refs] of L4) {
  const era = eraOfDynasty(dk);
  nodes.push({
    id, label, categoryId: era.id, level: 4, parent: `dyn_${dk}`, layer: EVID[ev].name,
    tags: { 历史时期: era.id, 文明维度: dim, 证据形态: ev },
    time,
    definition: def,
    keyPoints,
    examples,
    importance: +(0.72 + (['e2', 'e4', 'e6'].includes(era.id) ? 0.04 : 0)).toFixed(2),
    difficulty: ['thought', 'polity'].includes(dim) ? 3 : 2,
    studyTime: 45,
    hubScore: +(0.7 + (['exchange', 'econ', 'thought'].includes(dim) ? 0.05 : 0)).toFixed(2),
    sourceRefs: refs,
  });
}

// ---------- 学术增强：站内地图深链 + 原文摘录 / 维基文库卷次 / 人物画像挂接 ----------
function startYearOf(time) {
  if (!time) return null;
  const m = String(time).match(/前\s*(\d+)|(\d{3,4})/);
  if (!m) return null;
  return m[1] !== undefined ? -Number(m[1]) : Number(m[2]);
}
function fmtYear(y) {
  if (y === null || y === undefined || Number.isNaN(Number(y))) return '';
  return Number(y) < 0 ? `前${Math.abs(Number(y))}年` : `${Number(y)}年`;
}
function wikiUrl(title) {
  return 'https://zh.wikisource.org/wiki/' + title.split('/').map(encodeURIComponent).join('/');
}
function dedupeBy(list, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const k = keyFn(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}
function quoteItems(keys) {
  return keys.map(k => {
    const q = QUOTES[k];
    if (!q) return null;
    return { key: k, text: q.q, source: q.src, url: q.u || '' };
  }).filter(Boolean);
}
function sourceItems(keys) {
  const out = [];
  for (const k of keys) {
    const entries = SOURCES[k] || [];
    for (const [book, chapters] of entries) {
      const info = SOURCE_LINKS[book] || {};
      const chs = (chapters && chapters.length) ? chapters : [''];
      for (const ch of chs) {
        const title = ch && info.chapters ? info.chapters[ch] : '';
        if (!title) continue;
        out.push({ book, chapter: ch || '全书', label: `《${book}》${ch || ''}`, url: wikiUrl(title) });
      }
    }
  }
  return dedupeBy(out, x => x.url);
}
function portraitItems(keys) {
  const out = [];
  for (const k of keys) {
    const m = PERSON_MEDIA[k];
    if (!m || !m.i) continue;
    const i = m.i;
    out.push({
      key: k,
      title: m.t || k,
      thumb: i.t || '',
      page: i.f || '',
      license: i.l || '',
      artist: i.a || '',
      desc: i.d || '',
      entry: m.u || '',
    });
  }
  return dedupeBy(out.filter(x => x.thumb && x.page), x => x.key);
}
function refsOf(node) { return Array.isArray(node.sourceRefs) ? node.sourceRefs : []; }
function refKeys(node, prefix) {
  return refsOf(node).filter(r => r.startsWith(prefix + ':') || r.startsWith(prefix + 's:')).map(r => r.replace(/^[^:]+:/, ''));
}
function firstMilestoneYear(node) {
  for (const r of refsOf(node)) {
    const m = r.match(/^milestone:[^:]+:(-?\d+)$/);
    if (m) return Number(m[1]);
  }
  return null;
}
function milestoneKeys(node) {
  return refsOf(node).filter(r => /^milestone:/.test(r)).map(r => r.slice('milestone:'.length));
}
function storyKeys(node) { return refsOf(node).filter(r => r.startsWith('story:')).map(r => r.slice(6)); }
function journeyKeys(node) { return refsOf(node).filter(r => r.startsWith('journey:')).map(r => r.slice(8)); }
function personKeys(node) { return refsOf(node).filter(r => r.startsWith('person:')).map(r => r.slice(7)); }

const SITE_OVERRIDES = {
  z_baijia: { query: 'year=-403', label: '打开站内地图 · 前403年 · 战国初期' },
  t_poetry: { query: 'year=755&person=libai,dufu', label: '打开站内地图 · 755年前后 · 李白与杜甫' },
};

function siteLinkFor(node, dk) {
  const id = node.id;
  if (SITE_OVERRIDES[id]) return { siteUrl: `../index.html?${SITE_OVERRIDES[id].query}`, siteLabel: SITE_OVERRIDES[id].label };
  const startY = startYearOf(node.time);
  const msY = firstMilestoneYear(node);
  const story = storyKeys(node)[0];
  if (story) {
    const prof = PROFILES.find(p => p.key === story);
    const y = msY !== null ? msY : startY;
    const q = [];
    if (y !== null) q.push(`year=${y}`);
    q.push(`event=${encodeURIComponent(story)}`);
    return { siteUrl: `../index.html?${q.join('&')}`, siteLabel: `打开站内地图 · ${fmtYear(y)}${prof && prof.zh ? ' · ' + prof.zh + '专题' : ''}` };
  }
  const journey = journeyKeys(node)[0];
  if (journey) {
    const j = (Array.isArray(JOURNEYS) ? JOURNEYS : Object.values(JOURNEYS || {})).find(x => x && x.key === journey);
    return { siteUrl: `../index.html?journey=${encodeURIComponent(journey)}`, siteLabel: `打开站内地图 · ${(j && (j.shortZh || j.titleZh)) || journey}行迹` };
  }
  const persons = personKeys(node);
  if (persons.length === 1 && node.level === 4 && !msY) {
    const prof = PROFILES.find(p => p.key === persons[0]);
    return { siteUrl: `../index.html?person=${encodeURIComponent(persons[0])}`, siteLabel: `打开站内地图 · ${(prof && prof.zh) || persons[0]}生平` };
  }
  if (node.level === 3) {
    const d = DYNASTIES[dk];
    const y = (d && d.focusYear) || startY;
    return { siteUrl: `../index.html?year=${y}`, siteLabel: `打开站内地图 · ${fmtYear(y)}${d && d.title ? d.title : ''}` };
  }
  const y = msY !== null ? msY : startY;
  if (y !== null) return { siteUrl: `../index.html?year=${y}`, siteLabel: `打开站内地图 · ${fmtYear(y)}${msY !== null ? '' : '空间快照'}` };
  return { siteUrl: '../index.html', siteLabel: '打开站内地图' };
}

const allChapterUrls = new Set();
for (const node of nodes) {
  if (node.level !== 3 && node.level !== 4) continue;
  const dk = node.level === 3 ? node.id.replace(/^dyn_/, '') : (node.parent || '').replace(/^dyn_/, '');
  const isDyn = node.level === 3;
  const site = siteLinkFor(node, dk);
  node.siteUrl = site.siteUrl;
  node.siteLabel = site.siteLabel;

  let qKeys = [];
  let sKeys = [];
  let pKeys = [];
  if (isDyn) {
    qKeys = Object.keys(QUOTES).filter(k => k.startsWith(dk + ':'));
    sKeys = Object.keys(SOURCES).filter(k => k.startsWith(dk + ':'));
    pKeys = PROFILES.filter(p => p.dynastyKey === dk).map(p => p.key);
  } else {
    qKeys = refsOf(node).filter(r => r.startsWith('quote:')).map(r => r.slice(6));
    sKeys = milestoneKeys(node);
    pKeys = [...personKeys(node), ...storyKeys(node)];
  }
  const quotes = quoteItems(dedupeBy(qKeys.map(k => ({ k })), x => x.k).map(x => x.k));
  const sourceLinks = sourceItems(sKeys);
  const portraits = portraitItems(pKeys);
  node.quotes = quotes;
  node.sourceLinks = sourceLinks;
  node.portraits = portraits;
  for (const s of sourceLinks) allChapterUrls.add(s.url);
}

const nodeIds = new Set(nodes.map(n => n.id));
if (nodeIds.size !== nodes.length) throw new Error('Duplicate node ids');
if (nodes.length !== 80) throw new Error('Node total must be 80, got ' + nodes.length);

const links = [];
for (const era of ERAS) links.push({ source: 'root', target: era.id, type: 'contains', weight: 0.96 });
for (const era of ERAS) for (const dk of era.dyns) links.push({ source: era.id, target: `dyn_${dk}`, type: 'contains', weight: 0.94 });
for (const [id, dk] of L4) links.push({ source: `dyn_${dk}`, target: id, type: 'contains', weight: 0.9 });

const REL = [
  ['x_zhangqian', 'x_tuien', 'depends', 0.75],
  ['t_xuanzang', 't_zhenguan', 'depends', 0.78],
  ['m_zhenghe', 'm_yongle', 'depends', 0.8],
  ['roc_kangzhan', 'roc_wusi', 'depends', 0.75],
  ['z_baijia', 'x_tuien', 'evolved', 0.86],
  ['z_shangyang', 'q_junxian', 'extends', 0.9],
  ['z_dajiang', 'sui_yunhe', 'extends', 0.78],
  ['q_yuxi', 'q_junxian', 'constrains', 0.8],
  ['x_zhangqian', 'd_banchao', 'extends', 0.88],
  ['d_banchao', 't_changan', 'extends', 0.86],
  ['x_zhangqian', 'm_zhenghe', 'analogy', 0.82],
  ['xj_yongjia', 'dj_feishui', 'constrains', 0.8],
  ['nb_xiaowen', 'sui_keju', 'extends', 0.86],
  ['sui_yunhe', 'y_tonghuihe', 'evolved', 0.84],
  ['sui_keju', 'q_yapian', 'contrast', 0.82],
  ['t_anshi', 'wd_yanyun', 'evolved', 0.84],
  ['t_changan', 'm_zhenghe', 'extends', 0.82],
  ['t_liangshui', 'm_zhangjuzheng', 'evolved', 0.86],
  ['bs_jiaozi', 'm_zhangjuzheng', 'evolved', 0.8],
  ['bs_chanyuan', 'q_jiangyu', 'contrast', 0.82],
  ['bs_xining', 'm_zhangjuzheng', 'analogy', 0.8],
  ['y_xingsheng', 'q_jiangyu', 'extends', 0.86],
  ['ns_zhuxi', 'roc_wusi', 'contrast', 0.82],
  ['m_zhenghe', 'm_zhangjuzheng', 'contrast', 0.8],
  ['m_yongle', 'q_siku', 'evolved', 0.84],
  ['q_jiangyu', 'prc_huigui', 'extends', 0.84],
  ['q_siku', 'roc_wusi', 'contrast', 0.8],
  ['q_yapian', 'roc_xinhai', 'evolved', 0.88],
  ['q_taiping', 'roc_xinhai', 'evolved', 0.78],
  ['roc_wusi', 'prc_reform', 'evolved', 0.84],
  ['roc_changzheng', 'prc_reform', 'evolved', 0.8],
  ['roc_kangzhan', 'prc_huigui', 'extends', 0.84],
  ['prc_reform', 'prc_huigui', 'extends', 0.86],
];
for (const [s, t, type, weight] of REL) {
  if (!nodeIds.has(s) || !nodeIds.has(t)) throw new Error(`bad rel ${s}->${t}`);
  links.push({ source: s, target: t, type, weight });
}

const fullKps = [];
for (const era of ERAS) {
  fullKps.push(era.id, ...era.dyns.map(dk => `dyn_${dk}`), ...L4.filter(r => eraOfDynasty(r[1]) === era).map(r => r[0]));
}
const evidencePhases = EVIDENCE.map(ev => ({
  name: `${ev.name}：${ev.desc}`,
  knowledgePoints: L4.filter(r => r[4] === ev.id).map(r => r[0]),
  keyDependencies: ev.id === 'space'
    ? ['z_dajiang->sui_yunhe', 'sui_yunhe->y_tonghuihe']
    : ev.id === 'person'
      ? ['x_zhangqian->t_xuanzang', 't_xuanzang->m_zhenghe'.replace('m_zhenghe', 'm_yangming')]
      : ev.id === 'relic'
        ? ['q_yuxi->dj_lanting', 't_poetry->m_yongle']
        : ['z_shangyang->q_junxian', 'sui_keju->t_liangshui'],
}));
const scenarios = [
  {
    name: '文明通史主线：从百家争鸣到民族复兴',
    description: '沿 7 大历史时期、18 个朝代、54 个文明节点贯通中华文明时序，适合通史导论与课程总览。',
    role: 'GIS 时间数据库 / 中国通史学习者',
    totalTime: 480,
    sharedNodeIds: ['root', 'z_baijia', 'q_junxian', 't_changan', 'm_zhenghe', 'roc_xinhai', 'prc_reform'],
    phases: ERAS.map(era => ({
      name: `${era.id.toUpperCase()} · ${era.label}（${era.from} — ${era.to}）`,
      knowledgePoints: [era.id, ...era.dyns.map(dk => `dyn_${dk}`), ...L4.filter(r => eraOfDynasty(r[1]) === era).map(r => r[0])],
      keyDependencies: [`root->${era.id}`, ...era.dyns.map(dk => `${era.id}->dyn_${dk}`)],
    })),
  },
  {
    name: '时空证据链：地图·文献·人物·器物',
    description: '按地理空间、史事文献、人物行迹、器物文艺四类证据重组文明节点，训练时空GIS的史料互证意识。',
    role: '空间数据库 / 历史地理 / 数字人文学习者',
    totalTime: 300,
    sharedNodeIds: ['root', 'z_dajiang', 'q_junxian', 's_zhuge', 'q_yuxi'],
    phases: evidencePhases,
  },
  {
    name: '文明交流互鉴线：从凿空西域到加入 WTO',
    description: '沿陆上丝路、宗教传播、海上远航、近代条约与全球经贸体系，追踪中华文明对外交流的通道变迁。',
    role: '中外交通史 / 一带一路 / 全球史学习者',
    totalTime: 180,
    sharedNodeIds: ['root', 'x_zhangqian', 'm_zhenghe', 'prc_huigui'],
    phases: [
      { name: '陆上通道与佛教东来', knowledgePoints: ['dyn_xihan', 'x_zhangqian', 'd_banchao', 't_xuanzang', 't_changan'], keyDependencies: ['x_zhangqian->d_banchao', 'd_banchao->t_changan'] },
      { name: '海路拓展与欧亚联通', knowledgePoints: ['y_tonghuihe', 'm_zhenghe', 'm_zhangjuzheng'], keyDependencies: ['y_tonghuihe->m_zhenghe', 'm_zhenghe->m_zhangjuzheng'] },
      { name: '近代冲击与全球融入', knowledgePoints: ['q_yapian', 'roc_wusi', 'prc_reform', 'prc_huigui'], keyDependencies: ['q_yapian->roc_wusi', 'prc_reform->prc_huigui'] },
    ],
  },
];

// sanity: all scenario kps exist
for (const s of scenarios) for (const ph of s.phases) for (const kp of ph.knowledgePoints) if (!nodeIds.has(kp)) throw new Error(`scenario bad kp ${kp}`);

const kb = {
  title: '中华文明时序世界树',
  subtitle: '基于「江山时序」数据库抽取的中华文明时序知识本体（80 节点 / 18 朝 / 7 纪元 / 3 维度 / 3 条探究路线）。',
  primaryDimension: '历史时期',
  rowDimension: '文明维度',
  colDimension: '历史时期',
  generatedFrom: {
    repo: 'https://github.com/mzatun/jiangshan-atlas',
    sourceFiles: ['js/atlas_snapshots.js', 'js/map_data.js', 'js/lore_core.js', 'js/lore_detail.js', 'js/milestone_sources.js', 'js/milestone_quotes.js', 'js/person_media.js'],
    counts: { dynasties: 18, milestones: 549, settlements: 1781, profiles: 146, journeys: 7, journeyStops: 75, landmarkEvents: 771, quotes: 27, media: 138, chaptersLinked: allChapterUrls.size },
    boundary: '本体的时间范围与「江山时序」站内快照一致：战国（前403）至中华人民共和国教学时间轴终点（2027）。',
  },
  dimensions: [
    { name: '历史时期', purpose: '按时间脉络划分 7 大纪元，也是星云图与知识树的主分支与配色轴', values: ERAS.map(e => ({ id: e.id, name: e.label, color: e.color })) },
    { name: '文明维度', purpose: '跨时代的文明主题轴，用于矩阵行与节点着色检索', values: Object.values(DIMS).map(d => ({ id: d.id, name: d.name, color: d.color })) },
    { name: '证据形态', purpose: '时空GIS证据类型轴，用于星云图阶段筛选与史料互证教学', values: EVIDENCE.map(e => ({ id: e.id, name: e.name, color: e.color })) },
  ],
  categories: ERAS.map(e => ({ id: e.id, name: e.label, color: e.color })),
  nodes,
  links,
  scenarios,
};

const config = {
  brand: '中华文明时序世界树',
  brandShort: '中华文明世界树',
  rootLabel: '中华文明时序世界树',
  matrixRow: '文明维度',
  matrixCol: '历史时期',
  leftCats: ['e1', 'e2', 'e3', 'e4'],
  rightCats: ['e5', 'e6', 'e7'],
  stages: EVIDENCE.map(e => e.name),
  stageTags: Object.fromEntries(EVIDENCE.map(e => [e.name, [e.id]])),
  routes: [
    { path: 'full', title: '文明通史主线', tag: '七纪元', desc: '先秦至近现代，沿 7 大历史时期、18 个朝代与 54 个文明节点贯通中华文明时序。' },
    { path: 'evidence', title: '时空证据链', tag: '四类证据', desc: '按地理空间、史事文献、人物行迹、器物文艺重组节点，适合时空GIS史料互证教学。' },
    { path: 'exchange', title: '文明交流互鉴线', tag: '陆海联通', desc: '从张骞凿空西域、玄奘西行、郑和下西洋到加入 WTO，追踪中华文明对外交流通道。' },
  ],
  ranks: ['文明寻脉者', '时空研读者', '史料互证者', '文明阐释者'],
  demoIds: ['root', 'e1', 'e4', 'e7', 'z_baijia', 't_xuanzang', 'm_zhenghe', 'prc_reform'],
  verifyLabel: '史料与要点',
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'zhonghua-civilization-kb.json'), JSON.stringify(kb, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT, 'world-tree-config.json'), JSON.stringify(config, null, 2) + '\n', 'utf8');

const evCount = Object.fromEntries(EVIDENCE.map(e => [e.id, nodes.filter(n => n.tags.证据形态 === e.id).length]));
const dimCount = Object.fromEntries(Object.values(DIMS).map(d => [d.id, nodes.filter(n => n.tags.文明维度 === d.id).length]));
console.log(JSON.stringify({ nodes: nodes.length, links: links.length, dimensions: kb.dimensions.length, scenarios: scenarios.length, evCount, dimCount, byEra: Object.fromEntries(ERAS.map(e => [e.id, nodes.filter(n => n.tags.历史时期 === e.id).length])) }, null, 2));