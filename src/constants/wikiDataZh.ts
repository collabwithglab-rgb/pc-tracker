import { WikiArticle, WikiCategoryMeta } from '../types/wiki';

export const WIKI_CATEGORIES_ZH: WikiCategoryMeta[] = [
  {
    id: 'all',
    label: '全部主题',
    description: '浏览 PC Tracker 完整知识库',
  },
  {
    id: 'releases',
    label: '🚀 版本与更新日志',
    description: '每次更新的版本说明、硬件亮点与操作指南',
  },
  {
    id: 'getting-started',
    label: '快速入门与配置',
    description: '新手快速上手指南与首次电脑配置录入',
  },
  {
    id: 'event-lifecycle',
    label: '生命周期与事件',
    description: '驱动硬件追踪的时间轴事件逻辑',
  },
  {
    id: 'finances',
    label: '财务与核心指标',
    description: '采购成本、二手回血与硬件折旧的严谨公式说明',
  },
  {
    id: 'time-travel',
    label: '时间旅行与配置快照',
    description: '历史时间轴回溯与不可变的配置里程碑快照',
  },
  {
    id: 'upgrades',
    label: '硬件升级与置换',
    description: '一键置换配件与世代升级净成本计算',
  },
  {
    id: 'marketplace',
    label: '二手转让与文案',
    description: '闲置库存管理、二手挂单文案与资金回笼',
  },
  {
    id: 'maintenance',
    label: 'Windows 维护与健康',
    description: '着色器缓存清理、DNS 调优与散热保养记录',
  },
  {
    id: 'backup-privacy',
    label: '数据备份与本地隐私',
    description: '基于 IndexedDB 的 100% 本地架构与 JSON 导出',
  },
  {
    id: 'glossary',
    label: '📖 硬件术语表',
    description: '面向极客玩家的硬件技术术语与常见缩写精解',
  },
  {
    id: 'faq',
    label: '常见问题解答 (FAQ)',
    description: '常见硬件追踪与软件使用问题的快速解答',
  },
];

export const WIKI_ARTICLES_ZH: WikiArticle[] = [
  // --- 快速入门与配置 ---
  {
    id: 'first-rig-setup',
    title: '快速入门：如何在 PC Tracker 中配置你的电脑',
    category: 'getting-started',
    badge: 'TUTORIAL',
    readTime: '2 分钟',
    summary: '快速添加你的电脑硬件配件，立即开启整机全生命周期追踪。',
    content: [
      'PC Tracker 注重极致的灵活性：你可以借助引导式“快速配置”向导在两分钟内录入当前整机，也可以点击右上角的“+ 记录新事件”按钮逐一手动添加配件。',
      '在初始建档时，每录入一个硬件配件（CPU、GPU、RAM、SSD 存储等），系统都会自动为其创建一条采购买入事件（PURCHASE）以及一条对应插槽的上机安装事件（INSTALL）。',
    ],
    steps: [
      '使用“快速配置”向导，批量录入你电脑中的主要硬件配件。',
      '或者点击右上角的“+ 记录新事件”，录入单个配件及其购买日期与价格。',
      '打开“我的电脑”页面，确认所有配件均已显示为“在用 (IN_USE)”状态。',
      '点击顶部栏的“备份 JSON”按钮，立即下载一份初始安全备份。',
    ],
    tips: [
      '不必担心记不清精确到分的购入价格或具体日期：随时都可以在配件详情页中修改或补充完整信息。',
      '你可以在“系统设置”中自定义整机名称、装机年份与用途说明。',
    ],
    keywords: ['快速入门', '快速配置', '新手指南', '初始化', '装机配置', '新建电脑', 'setup', 'onboarding'],
    actionLinks: [
      { label: '启动快速配置', actionType: 'quick-setup', iconName: 'Sparkles' },
      { label: '打开我的电脑', targetSection: 'current-rig', iconName: 'Cpu' },
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'event-driven-philosophy',
    title: '事件驱动理念：为什么静态清单已经过时',
    category: 'getting-started',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 分钟',
    summary: '了解为什么 PC Tracker 采用按时间排序的事件流，而不是传统的静态勾选列表。',
    content: [
      '在传统的表格资产清单中，每当你卖出一个配件，往往只能删除那一行，或者手动把下拉状态从“当前使用”改为“已售出”。这会永久抹去主机的演进历史，让你无从查证 6 个月前机箱里装的到底是什么配置。',
      '在 PC Tracker 中，每个硬件配件都拥有唯一且稳定的身份标识，以及按时间顺序排列的完整事件流：PURCHASE、INSTALL、UNINSTALL、SALE、EXTRA_EXPENSE、GIFT 和 DISPOSAL。',
      '配件的当前状态、累计服役天数以及所有财务指标，均通过回放历史事件流实时且确定性地推导计算得出。',
    ],
    tips: [
      '你无需手动将配件“移动”到另一个分类列表：只需登记对应的事件（例如“拆机卸载”或“出二手转让”），应用便会自动更新所有状态与统计数据。',
    ],
    keywords: ['设计理念', '事件驱动', '事件流', '时间轴', '历史记录', '架构', 'event-driven', 'timeline'],
    actionLinks: [
      { label: '浏览硬件档案', targetSection: 'archive', iconName: 'Archive' },
      { label: '打开时间旅行', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- 生命周期与事件 ---
  {
    id: 'component-states-explained',
    title: '硬件配件的 5 种动态推导状态详解',
    category: 'event-lifecycle',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 分钟',
    summary: '了解计算引擎如何自动判定配件处于在用、闲置库存、已售出、已赠送或已报废状态。',
    content: [
      '系统会根据按时间顺序记录的最新一条事件，自动为每个硬件配件推导出以下 5 种状态之一：',
      '• 在用 (IN_USE)：最新事件为 INSTALL。表示配件当前正安装在主机中运行，并计入“当前整机购入成本”。',
      '• 闲置库存 (IN_STORAGE)：最新事件为 UNINSTALL（或仅有 PURCHASE）。表示配件仍在你手中（存放在抽屉或货架上），随时可重新装机或挂牌出二手。',
      '• 已售出 (SOLD)：最新事件为 SALE。表示配件已转让给他人，且扣除费用后的净回收款项已计入账目。',
      '• 已赠送 (GIFTED)：最新事件为 GIFT。表示配件已无偿赠送给亲友或机构。',
      '• 已报废 (DISPOSED)：最新事件为 DISPOSAL。表示配件因故障或彻底淘汰而已回收或报废处理。',
    ],
    tips: [
      '如果你把某个配件拆机闲置了三个月后又重新装回主机，PC Tracker 只会精确累计它实际在机箱中服役的天数，自动剔除中间的闲置存放时段！',
    ],
    keywords: ['动态状态', '在用', '闲置库存', '已售出', '已赠送', '已报废', '生命周期', 'IN_USE', 'IN_STORAGE', 'SOLD', 'GIFTED', 'DISPOSED'],
    actionLinks: [
      { label: '打开硬件档案', targetSection: 'archive', iconName: 'Archive' },
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'receipts-and-warranties',
    title: '发票与收据保管库及质保到期追踪',
    category: 'event-lifecycle',
    badge: 'TIP PRO',
    readTime: '2 分钟',
    summary: '妥善保管购买发票与电子收据，随时掌握法定质保与厂商保修剩余期限。',
    content: [
      '你可以为每一个配件登记质保截止日期，并附加电子凭证文件（购物小票照片、订单截图或 PDF/PNG/JPG 格式的电子发票）。',
      '所有发票与收据均安全存储在本地 IndexedDB 数据库中，即便原本的电商订单链接失效，你依然可以随时离线极速查阅。',
      '在每个配件的详情卡片上，系统都会直观展示有效质保进度条和剩余天数，并在临近过保时显示醒目的琥珀/橙色预警提示。',
    ],
    steps: [
      '打开“硬件档案”并点击需要管理的配件。',
      '在“售后保修与 RMA 凭证”区域，核对或设定质保截止日期。',
      '将收据或发票文件拖放或上传至“发票与收据保管库”，文件将立即存入本地数据库。',
      '日后需要出二手提供购机凭证或向厂商申请 RMA 售后时，一键即可预览并下载原件。',
    ],
    tips: [
      'JSON 备份会包含凭据元数据；对于体积较大的高清原件，仍建议在个人文档目录中留存一份本地副本。',
    ],
    keywords: ['收据', '发票', '保修', '质保', '售后', '凭证', '保管库', '到期', 'RMA', 'IndexedDB'],
    actionLinks: [
      { label: '打开硬件档案', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- 财务与核心指标 ---
  {
    id: 'the-four-financial-metrics',
    title: '4 大正式财务指标全面解析',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '3 分钟',
    summary: '彻底厘清历史采购总支出、二手回血、历史净成本与当前整机硬件成本之间的区别。',
    content: [
      '为了确保硬件账目清晰无歧义，PC Tracker 严格隔离了 4 项纯数学计算的财务指标，每一项都代表截然不同的经济含义：',
      '1. 历史采购总支出：历年来所有配件的购买价格加上所有额外支出（定制模组线、导热垫、水冷接头等）的总和。',
      '2. 出二手累计回血（销售累计净回收）：出售退役硬件所实际收回的净金额（已扣除卖家承担的运费与平台手续费）。',
      '3. 历史实际净支出：所有花出去的钱减去所有回收回来的钱，代表多年来你在 DIY 硬件爱好上的真实沉没成本。',
      '4. 当前整机购入成本：仅统计当前仍处于机箱内运行（IN_USE）的所有配件的历史采购总成本。',
    ],
    formula: {
      title: '财务引擎核心公式',
      equation: '历史采购总支出 = Σ(PURCHASE 买入价) + Σ(EXTRA_EXPENSE 额外支出)\n出二手累计回血 = Σ(SALE 成交价 - 运费 - 平台手续费)\n历史实际净支出 = 历史采购总支出 - 出二手累计回血\n当前整机购入成本 = Σ(当前 IN_USE 配件的购入总成本)',
      explanation: '所有运算均隔离在 src/domain/financialEngine.ts 纯函数中执行，确保账目在数学上绝对自洽一致。',
    },
    tips: [
      '额外支出（例如售后寄修运费、硅脂耗材、定制模组线）会计入历史采购总支出与历史实际净支出，为你呈现 100% 真实的账本。',
    ],
    keywords: ['财务', '核心指标', '历史采购总支出', '累计回血', '净成本', '整机成本', '公式', '账目', 'PURCHASE', 'SALE', 'EXTRA_EXPENSE', 'IN_USE'],
    actionLinks: [
      { label: '打开统计分析', targetSection: 'stats', iconName: 'BarChart3' },
      { label: '打开仪表盘', targetSection: 'dashboard', iconName: 'Cpu' },
    ],
  },
  {
    id: 'daily-cost-and-retention',
    title: '每日使用成本 (€/天) 与真实硬件折旧',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '2 分钟',
    summary: '算清每一件硬件平均每天陪伴你所花费的真实持有成本。',
    content: [
      '硬件玩家经常会思考：某件昂贵的旗舰硬件到底“值不值”？“每日使用成本”正是衡量硬件投入产出比的直观标尺。',
      '举个例子：如果你花 €800 买了一张显卡，在机箱里稳定服役了 730 天（整整 2 年），最后出二手净回血 €400，那么它的实际净成本仅为 €400，折算下来每天仅需 €0.55！',
    ],
    formula: {
      title: '每日使用成本计算公式',
      equation: '每日使用成本 = (历史采购总成本 - 二手转让净回收额) / 实际在机服役天数',
      explanation: '在机服役天数严格按配件实际物理安装于机箱内的累计时间计算。',
    },
    tips: [
      '你可以在硬件档案库中参考单件每日成本，发掘装机历史上哪款配件的性价比和服役寿命最出色。',
    ],
    keywords: ['每日成本', '日均成本', '使用天数', '硬件折旧', '性价比', '持有成本', 'daily cost'],
    actionLinks: [
      { label: '查看统计分析', targetSection: 'stats', iconName: 'BarChart3' },
      { label: '打开硬件档案', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- 时间旅行与配置快照 ---
  {
    id: 'time-travel-slider',
    title: '时间旅行：精准还原任意历史日期的电脑配置',
    category: 'time-travel',
    badge: 'TUTORIAL',
    readTime: '2 分钟',
    summary: '拖动时间轴滑块，随时穿越回过去的任意一天，查看当年机箱内的完整配置。',
    content: [
      '时间旅行（Time Travel）是 PC Tracker 最具特色的标志性功能之一：借助 historyEngine 引擎，应用能够精准重建你在过去任意日期 T 的整机配置。',
      '引擎会筛选出所有发生在日期 T 及之前的历史事件：若某配件截至该日的最新事件为 INSTALL，说明它当时正装在主机内；若为 UNINSTALL，说明它当时正闲置在库；若尚未购买或已出售，则不在当日配置中。',
    ],
    steps: [
      '在左侧边栏点击进入“时间旅行”页面。',
      '拖动时间轴滑块至目标日期（或直接点击时间线上的关键节点）。',
      '查看引擎为该历史日期确定性还原的完整整机配置清单。',
      '核对那一刻的整机历史造价与各配件规格。',
    ],
    tips: [
      '如果你事后修正了某个早期配件的安装日期，时间旅行会自动同步反映最新的还原结果。',
    ],
    keywords: ['时间旅行', '历史回溯', '配置还原', '历史日期', '时间轴', 'time travel', 'historyEngine'],
    actionLinks: [
      { label: '打开时间旅行', targetSection: 'time-travel', iconName: 'History' },
    ],
  },
  {
    id: 'checkpoints-immutability',
    title: '历史配置快照 (Checkpoint) 与动态时间旅行的区别',
    category: 'time-travel',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 分钟',
    summary: '为什么配置快照是不可篡改的冻结瞬间，以及“提示性差异”机制如何运作。',
    content: [
      '清晰区分“时间旅行”与“配置快照（Checkpoint）”的概念非常重要：',
      '• 时间旅行（动态推导）：实时根据事件流重新计算。一旦你修改了过去的历史事件，时间旅行呈现的配置会随之动态更新。',
      '• 配置快照（不可变冻结存档）：你在特定时刻主动定格的整机纪念照（例如“2024 年初主力机”）。它保存了一份冻结的硬件快照以及唯一的锚定事件标识 anchorEventId。',
      '如果后来你编辑或删除了早期事件，快照会怎样？按照 PC Tracker 的严格设计原则，系统绝不会在后台静默篡改或覆盖既有快照，而是会展示一个透明的“提示性差异”标记，告知你当前事件流推导出的配置已与当年冻结的快照有所不同。',
    ],
    tips: [
      '每当你完成一次大换代或阶段性装机里程碑时，建议保存一个配置快照，为你的 DIY 折腾之路留下永久纪念坐标。',
    ],
    keywords: ['配置快照', '快照点', '不可变', '差异提示', '历史记忆', 'checkpoint', 'snapshot', 'anchorEventId'],
    actionLinks: [
      { label: '在时间旅行中管理配置快照', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- 硬件升级与置换 ---
  {
    id: 'upgrade-wizard-guide',
    title: '如何使用“升级向导”一步登记硬件换代',
    category: 'upgrades',
    badge: 'TUTORIAL',
    readTime: '2 分钟',
    summary: '引导式原子操作，一步完成配件换代（如从 RTX 3080 升级至 RTX 4090）。',
    content: [
      '更换升级硬件时，若逐条手动登记新件买入、旧件拆机和新件安装会颇为繁琐。“升级向导”将这一整套动作合并为一次原子操作自动完成。',
      '一次确认即可同步执行以下 4 步：',
      '1. 将被替换的旧配件拆机卸载，自动转入闲置库存。',
      '2. 登记新配件的型号信息、购入日期与购买价格。',
      '3. 将新配件自动安装到主机对应的硬件插槽。',
      '4. 建立正式的世代升级关联记录，并实时计算升级净差价。',
    ],
    steps: [
      '进入“硬件升级”页面点击“记录新升级”（或在任意在用配件的详情页点击“升级换代”）。',
      '选择需要拆下替换的旧配件。',
      '填写换入新配件的品牌、型号、价格与购买日期。',
      '点击确认：旧配件立即转入闲置库存，新配件瞬间出现在你的当前主机配置中。',
    ],
    tips: [
      '如果你打算马上把换下来的旧配件出二手回血，可以直接前往“二手集市”一键生成转让文案。',
    ],
    keywords: ['硬件升级', '置换', '换代', '升级向导', '新配件', 'upgrade', 'swap', 'rtx'],
    actionLinks: [
      { label: '打开硬件升级', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'upgrade-net-cost',
    title: '世代升级净成本计算公式',
    category: 'upgrades',
    badge: 'FINANZE',
    readTime: '2 分钟',
    summary: '精确计算每次跨代硬件置换的真实差价开销。',
    content: [
      '如果你花 €1,200 购入一张新显卡，同时将换下来的旧显卡出二手净收回 €600，那么这次升级的真实花费并不是 €1,200，而是两者之差 €600。',
      'PC Tracker 通过将新配件的采购总成本减去前任旧配件的二手净回收金额，自动为你算出每一次迭代的“升级净成本”。',
    ],
    formula: {
      title: '升级净成本公式',
      equation: '升级净成本 = 新配件购入成本 - 旧配件二手转让净回收额',
      explanation: '如果旧配件尚未售出（仍处于闲置库存中），升级净成本将暂按新配件的全额购入价计算，待旧件售出后自动扣减回血。',
    },
    tips: [
      '在“硬件升级”页面中，你可以纵览历年来的每一次硬件跨代历程以及累计净差价投入。',
    ],
    keywords: ['升级净成本', '升级差价', '置换成本', '世代升级', '财务计算', 'upgrade cost'],
    actionLinks: [
      { label: '查看硬件升级记录', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },

  // --- 二手转让与文案 ---
  {
    id: 'listing-generator-guide',
    title: '二手文案生成器与 AI 提示词助手（适配 Subito、eBay、Vinted）',
    category: 'marketplace',
    badge: 'TUTORIAL',
    readTime: '2 分钟',
    summary: '为闲置硬件一键生成结构清晰、高转化率的二手平台转让文案。',
    content: [
      '当换下来的配件进入闲置库存后，内置的“二手文案生成器”能让你轻松快速地整理好上架信息。',
      '只需选定目标平台（Subito.it、eBay、Vinted、Facebook Marketplace），勾选成色状态（几乎全新、成色极佳、原盒齐全、仍在保修期内），即可立即生成排版整洁、可直接复制发布的转让描述。',
      '此外，内置的 AI 提示词生成器还能一键拼装包含完整硬件规格与使用履历的专业提示词，方便你直接粘贴到 ChatGPT 或 Claude 中定制更具吸引力的专属文案。',
    ],
    steps: [
      '在侧边栏打开“二手集市”页面。',
      '选择想要出售的闲置库存配件，点击“生成转让文案”。',
      '设定发布平台、物品成色、期望售价与附带配件信息。',
      '点击“复制文案”，即可直接粘贴到目标二手交易平台发布。',
    ],
    tips: [
      '在转让描述中写明准确购买日期与剩余保修月数的硬件，平均成交速度可提升 40%！',
    ],
    keywords: ['二手集市', '出二手', '转让文案', '回血', '提示词', 'marketplace', 'subito', 'ebay', 'vinted', 'prompt builder'],
    actionLinks: [
      { label: '打开二手集市', targetSection: 'marketplace', iconName: 'Tag' },
    ],
  },
  {
    id: 'fees-and-shipping',
    title: '计入平台手续费与运费的二手净收益核算',
    category: 'marketplace',
    badge: 'TIP PRO',
    readTime: '2 分钟',
    summary: '在登记出售记录时精确扣除佣金与邮费，确保财务账本分毫不差。',
    content: [
      '在线上出二手硬件时，买家支付的成交总价往往不等于最终落入口袋的净收入，通常还需要扣除：',
      '• 平台服务费（例如买家保障费、支付渠道费、交易佣金）。',
      '• 由卖家承担的打包耗材与快递运费。',
      '在 PC Tracker 中记录出售（SALE）事件时，你可以分别填写运费与平台手续费。系统会自动核算“净回收额”，并实时更新全局“出二手累计回血”。',
    ],
    formula: {
      title: '二手转让净回收公式',
      equation: '二手转让净回收额 = 成交总价 - 卖家承担运费 - 平台手续费',
      explanation: '“出二手累计回血”仅累加扣除一切交易成本后真正落袋的净现金。',
    },
    tips: [
      '如果是同城当面现金/转账自提交易，直接将运费与手续费留空或填为 €0 即可。',
    ],
    keywords: ['手续费', '运费', '佣金', '净收益', '净回收', '出二手', 'SALE', 'fees', 'shipping'],
    actionLinks: [
      { label: '打开二手集市', targetSection: 'marketplace', iconName: 'Tag' },
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },

  // --- Windows 维护与健康 ---
  {
    id: 'windows-tools-explained',
    title: '原生 Windows 维护工具：着色器缓存、DNS 与显卡驱动重启',
    category: 'maintenance',
    badge: 'WINDOWS',
    readTime: '3 分钟',
    summary: '了解 PC Tracker 内置原生系统维护指令如何保持 Windows 流畅稳定。',
    content: [
      '“电脑维护”中心集成了多项安全、原生的 Windows 优化与排障工具：',
      '• DirectX 着色器缓存清理：清空 AppData 下的 D3DSCache 目录，有效缓解驱动更新后的游戏微卡顿（Micro-stutter）与画面渲染异常。',
      '• Nvidia / AMD 着色器缓存清理：清除显卡驱动缓存（NV_Cache 与 DxCache），非常适合在更换新显卡后解决游戏启动闪退问题。',
      '• DNS 缓存刷新：执行 `ipconfig /flushdns`，修复网页解析异常并清除过期的本地网络路由缓存。',
      '• 临时文件夹清理：清理当前用户的系统临时目录，释放宝贵磁盘空间并移除残留安装包。',
      '• 显卡驱动热重启提示：随时提醒原生快捷键 `Win + Ctrl + Shift + B`，在黑屏或画面假死时 1 秒内重启 Windows 图形子系统。',
    ],
    tips: [
      '所有内置清理脚本均 100% 安全无害：仅针对可自动重建的缓存目录，绝不会触碰个人文档、游戏存档或系统配置。',
    ],
    keywords: ['系统维护', '着色器缓存', '显卡驱动', '缓存清理', '临时文件', 'windows', 'shader cache', 'DirectX', 'nvidia', 'amd', 'DNS', 'TRIM'],
    actionLinks: [
      { label: '打开电脑维护中心', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'thermal-maintenance-schedule',
    title: '散热日志、更换导热硅脂与清灰保养周期',
    category: 'maintenance',
    badge: 'TUTORIAL',
    readTime: '2 分钟',
    summary: '制定规律的硬件清灰与换脂计划，让主机长期保持低温静音运行。',
    content: [
      '冷排与散热鳍片积灰以及导热硅脂干涸硬化，是引发高负载降频与风扇狂转噪音的头号元凶。',
      '在“电脑维护”中心，你可以轻松做到：',
      '1. 记录机箱防尘网与风道清灰保养（建议每 3–6 个月执行一次）。',
      '2. 追踪 CPU 与 GPU 更换导热硅脂的日期（使用高品质硅脂建议每 18–24 个月更换一次）。',
      '3. 在“超频调优日志”中归档经过烤机验证的稳定降压参数与基准温度记录。',
    ],
    tips: [
      '刚换完新硅脂时顺手记下一组待机与满载基准温度：它将成为你未来判断散热效能是否衰减的最佳参照线。',
    ],
    keywords: ['导热硅脂', '清灰', '防尘网', '散热保养', '温度记录', '降压', '调优', 'undervolt', 'tuning'],
    actionLinks: [
      { label: '打开电脑维护日志', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- 数据备份与本地隐私 ---
  {
    id: 'local-first-and-privacy',
    title: '100% 本地存储于 IndexedDB：极致隐私与零云端依赖',
    category: 'backup-privacy',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 分钟',
    summary: '你的所有数据仅保存在本机硬盘中。无需注册账号、无远程服务器、无任何遥测追踪。',
    content: [
      'PC Tracker 严格遵循本地优先（Local-First）架构理念：',
      '• 你的全部硬件配件、事件日志、花费账目与发票收据均保存在本地浏览器或桌面端 WebView 的 IndexedDB 持久化引擎中。',
      '• 没有任何云端服务器、远程数据库或账号登录体系。除你本人之外，任何人都无权窥探你的配置清单、购入价格或升级历史。',
      '• 应用支持 100% 纯离线运行：即便完全断开互联网连接，也能正常启动并使用核心功能。',
    ],
    tips: [
      '正因为没有后台云端静默同步，数据备份的主动权完全掌握在你自己手中。请养成定期导出 JSON 备份的好习惯，安心无忧！',
    ],
    keywords: ['隐私保护', '本地优先', '纯离线', '无云端', '数据安全', 'local-first', 'IndexedDB', 'JSON'],
    actionLinks: [
      { label: '前往系统设置', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'backup-restore-safeguards',
    title: '带版本校验的 JSON 备份与导入前安全防线',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '2 分钟',
    summary: '如何借助自动数据结构校验机制，安全导出与无损恢复整个本地数据库。',
    content: [
      'PC Tracker 的完整备份采用人类可读的标准 JSON 格式，并内嵌架构版本标识（`schemaVersion: 1`）。',
      '在执行任何备份恢复之前，系统都会先运行自动化结构审计：逐一检查 ID 完整性、验证事件引用关系，并展示包含配件与事件数量的详细预览报告。',
      '一旦检测到文件损坏或格式不合法，导入流程将立即拦截终止，绝不破坏你现有的本地数据库。',
    ],
    steps: [
      '点击顶部栏的“备份 JSON”按钮，即可立即下载当前数据库的完整备份。',
      '备份文件会自动附带当日时间戳（例如 `pc-tracker-backup-2026-10-02.json`）。',
      '更换新电脑或重装 Windows 后，点击顶部栏或“系统设置”中的“导入 JSON”。',
      '在导入前预览弹窗中核对数据摘要，确认无误后一键还原全部数据。',
    ],
    tips: [
      '建议将导出的 JSON 备份文件定期同步存放在 U 盘或个人加密存储设备中，防患于未然。',
    ],
    keywords: ['数据备份', '数据恢复', '导入', '导出', '结构校验', '数据安全', 'backup', 'restore', 'JSON'],
    actionLinks: [
      { label: '打开设置与备份', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'ai-hub-and-mcp-bridge',
    title: 'AI 生态与本地实时 MCP 桥接（Antigravity / Claude Code / Codex）',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '3 分钟',
    summary: '如何在严格遵守人工确认（Human-in-the-Loop）安全边界下使用“询问你的 AI”、本地 AI 工作区和实时 MCP 桥接。',
    content: [
      'PC Tracker 提供 3 种渐进式集成方案，无需强制 API Key 或云端账号即可与 ChatGPT、Gemini、Claude 及本地编程代理协作：',
      '• 第 1 阶段 — 询问你的 AI：一键生成包含精简配置状态与实时硬件扫描的上下文提示词，粘贴 AI 回复后通过确定性差异预览（AiChangeSet v1）确认再原子写入 IndexedDB。',
      '• 第 2 阶段 — 本地 AI 工作区：在授权本地文件夹生成 AGENTS.md、CLAUDE.md、JSON Schema、context/*.json 与 inbox/，安全交换 *.pctracker-patch.json 补丁文件。',
      '• 第 3 阶段 — 实时 MCP 桥接（pc-tracker.exe --mcp-server）：通过按 Windows 用户 SID 隔离的本地命名管道直接连接 Antigravity、Claude Code 或 Codex（零 TCP 端口）。5 个 Tier 1 工具严格只读，而 propose_changeset（Tier 2）和 propose_windows_action（Tier 3）始终需要您在 PC Tracker 内明确确认。',
    ],
    steps: [
      '从侧边栏打开“AI 助手与智能体”（或按 Ctrl+K → AI 助手），切换到“实时 MCP”标签页。',
      '确认本地命名管道处于监听状态，一键复制对应 Antigravity、Claude Code 或 Codex 的注册配置代码段。',
      '当代理发送数据库补丁或 Windows 维护操作提议时，务必先核对差异预览或待确认队列再执行。',
    ],
    tips: [
      'AI 补丁绝不会修改收据保险箱中的凭证附件或历史冻结检查点。您可随时在系统设置或“实时 MCP”标签页中关闭本地 MCP 桥接开关。',
    ],
    keywords: ['ai', 'mcp', 'bridge', 'named pipe', 'antigravity', 'claude code', 'codex', 'aichangeset', '命名管道', '人工确认'],
    actionLinks: [
      { label: '打开设置与桥接', targetSection: 'settings', iconName: 'Settings' },
      { label: '打开电脑维护', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- 常见问题解答 (FAQ) ---
  {
    id: 'faq-ram-kit',
    title: '双条或四条内存套条 (RAM Kit) 应该怎么录入？',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 分钟',
    summary: '内存套条是合并记作一个配件，还是把每根内存条分开建档更好？',
    content: [
      '最佳实践是将整套内存套条合并登记为单个配件（例如“Corsair Vengeance DDR5 32GB (2x16GB) 6000MHz CL30”），并填写入手总价。',
      '这样更贴合实际保修与发票管理，因为套条内存通常成套销售、成套质保，申请售后换新时也必须整套寄回。',
      '如果你是在不同时间或不同店铺单独购买的散条内存，则建议分别建档，以便各自记录对应的主板插槽位（例如“Slot DDR5 A2”和“Slot DDR5 B2”）。',
    ],
    tips: [
      '你可以在配件的“备注”栏中记下主时序（tCL、tRCD、tRP、tRAS）以及稳定运行电压，日后进 BIOS 调参一目了然。',
    ],
    keywords: ['内存', '套条', '双通道', '内存条', '时序', 'RAM', 'ddr4', 'ddr5', 'faq'],
    actionLinks: [
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-used-and-free',
    title: '可以记录二手淘来的硬件或 €0 获赠的配件吗？',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 分钟',
    summary: '如何妥善记录二手闲鱼/转转配件、亲友赠品以及老机器拆机利旧件。',
    content: [
      '完全可以！PC Tracker 原生支持各种获取来源的硬件：',
      '• 二手购入配件：在购买事件中将成色选为“二手”，并填入实际支付给卖家的成交价即可。',
      '• 获赠或免费利旧配件：只需将购入价格设为 €0.00，配件即可正常纳入当前配置清单，同时不会虚增你的“历史采购总支出”。',
      '• 转赠他人的配件：如果日后把配件送给朋友或家人，只需登记一条“赠送送人 (GIFT)”事件并写明获赠人即可。',
    ],
    tips: [
      '即便是二手购入的配件，如果上家一并提供了原购机发票，你依然可以录入原始购买日期来继续追踪剩余原厂质保。',
    ],
    keywords: ['二手', '赠品', '零元', '拆机件', '免费', '成色', 'GIFT', 'faq'],
    actionLinks: [
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-wrong-dates',
    title: '之前把购买日期或价格填错了该怎么修正？',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 分钟',
    summary: '安全修改或删除历史事件记录，完全不会破坏数据库一致性。',
    content: [
      '别担心，你随时都可以事后修改任何历史记录！',
      '1. 打开“硬件档案”并点击需要修改的配件。',
      '2. 向下滚动至“生命周期时间线”区域。',
      '3. 点击需要调整的那条事件，直接修改日期、价格、插槽位置或备注（如果是误录，也可以直接删除）。',
      '生命周期引擎与财务引擎会立即重新计算该配件的当前状态、在机服役天数以及全局统计指标。',
    ],
    tips: [
      '得益于事件驱动架构，任何回溯修改都会以确定性的方式干净地同步至整个应用的所有页面。',
    ],
    keywords: ['填错', '修改事件', '删除事件', '日期错误', '价格错误', '修正', 'faq'],
    actionLinks: [
      { label: '打开硬件档案', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'faq-offline-use',
    title: 'PC Tracker 在完全断网的环境下能正常使用吗？',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 分钟',
    summary: '离线运行能力与零网络依赖说明。',
    content: [
      '可以，100% 支持离线！PC Tracker 是一款彻头彻尾的本地桌面软件，所有界面资源、计算引擎与 IndexedDB 数据库全部运行在你的本地计算机上。',
      '浏览配置、新建配件、编辑事件、全局搜索、保存快照乃至运行 Windows 原生维护工具，均无需任何互联网连接。',
      '唯一会可选访问网络的功能只有软件自动更新检查（且仅在你开启或手动检查时触发）。',
    ],
    tips: [
      '无论是出差携带的笔记本电脑，还是完全断网的独立超频测试平台，都能零损耗运行 PC Tracker 的全部功能。',
    ],
    keywords: ['离线', '断网', '单机', '本地运行', '网络', 'offline', 'IndexedDB', 'faq'],
    actionLinks: [
      { label: '打开系统设置', targetSection: 'settings', iconName: 'Settings' },
    ],
  },

  // --- 硬件术语表 ---
  {
    id: 'glossary-tdp-tgp',
    title: 'TDP 与 TGP：功耗指标与散热设计上限解析',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 分钟',
    summary: '读懂 CPU 的热设计功耗（TDP）与 GPU 的整卡功耗（TGP）究竟代表什么。',
    content: [
      'TDP（Thermal Design Power，热设计功耗）表示 CPU 在典型高负载下所产生的热量上限（单位：瓦特），用于指导散热器选型必须具备的最低解热能力。',
      'TGP（Total Graphics Power，整卡总功耗）则衡量整张显卡的实际总耗电：涵盖 GPU 核心芯片、VRAM 显存颗粒、VRM 供电模块、散热风扇以及 RGB 灯效。',
    ],
    tips: [
      '为整机选配电源（PSU）或 CPU 散热器时，切勿只看标称基础 TDP，务必核查实测睿频峰值功耗（Package Power 或 Power Limit）。',
    ],
    keywords: ['TDP', 'TGP', '功耗', '热设计功耗', '整卡功耗', '瓦数', '散热', '电源', 'CPU', 'GPU', 'psu', '术语表'],
    actionLinks: [
      { label: '打开我的电脑', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-undervolt',
    title: '降压优化 (Undervolting)：不损失性能的前提下大幅降温降耗',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 分钟',
    summary: '深受极客玩家喜爱的电压/频率曲线甜点调优技巧。',
    content: [
      '降压（Undervolting）是指在维持原厂默频甚至睿频加速频率不变的前提下，适度下调芯片的工作电压（CPU 的 Vcore 或 GPU 的 VGPU）。',
      '由于芯片发热功耗与电压的平方成正比，哪怕仅微调降低 50–100mV，也能让满载温度直降 5–10°C，彻底避免过热降频并大幅降低风扇噪音。',
    ],
    tips: [
      '每次调整后请务必通过烤机与基准压力测试验证稳定性，并将通过考验的参数记录到“超频调优日志”中妥善保存。',
    ],
    keywords: ['降压', '电压曲线', '降温', '静音', '能效比', 'undervolt', 'vcore', 'CPU', 'GPU', '术语表'],
    actionLinks: [
      { label: '打开电脑维护中心', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-thermal-throttling',
    title: '过热降频 (Thermal Throttling)：硬件自我保护机制',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 分钟',
    summary: '处理器与显卡在触及温度红线时为何以及如何主动降低频率。',
    content: [
      '当芯片核心温度逼近最高安全结温（TjMax，通常位于 90°C 至 105°C 区间）时，片上传感器会立即触发保护指令，强制降低运行频率与电压以防止永久性硬件烧毁。',
      '这种被称为“过热降频（Thermal Throttling）”的现象，在实际体验中表现为游戏突然掉帧卡顿以及渲染导出耗时大幅拉长。',
    ],
    tips: [
      '若发现主机频繁触发过热降频，请优先排查冷排或风冷鳍片积灰情况，并在“电脑维护”中心安排重新涂抹高品质导热硅脂。',
    ],
    keywords: ['过热降频', '高温', '撞温度墙', '卡顿', '掉帧', 'thermal throttling', 'tjmax', '术语表'],
    actionLinks: [
      { label: '打开电脑维护中心', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-coil-whine',
    title: '显卡啸叫 (Coil Whine)：高频电流声的成因与缓解办法',
    category: 'glossary',
    badge: 'FAQ',
    readTime: '1 分钟',
    summary: '为什么高帧率下显卡会发出滋滋高频声，以及如何有效抑制。',
    content: [
      '啸叫（Coil Whine）是大电流流经 GPU 供电电路（VRM）或电源内部的电感线圈时，电磁力引发线圈微幅共振所产生的高频声响。',
      '这是一种完全正常的物理现象，对硬件寿命、稳定性或性能释放没有任何负面影响。',
    ],
    tips: [
      '开启 G-Sync/FreeSync 或手动限制游戏帧率上限（例如锁定在 144 或 165 FPS），可大幅降低电感高频电流波动，从而显著减轻甚至消除啸叫。',
    ],
    keywords: ['啸叫', '电流声', '电感', '噪音', 'coil whine', 'vrm', 'GPU', '术语表'],
    actionLinks: [
      { label: '打开电脑维护中心', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-xmp-expo',
    title: 'XMP 与 EXPO：内存一键超频配置文件详解',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 分钟',
    summary: 'Intel Extreme Memory Profiles 与 AMD Extended Profiles for Overclocking 的核心差异。',
    content: [
      '新装机的内存条默认仅会运行在保守的 JEDEC 基础频率（例如 DDR5 默认 4800MHz）。若想达到包装标称的高频性能（例如 6000MHz），必须进入 BIOS 开启内存超频配置文件。',
      '• XMP：由 Intel 主导制定的内存超频规范，专为 Core 平台优化。',
      '• EXPO：由 AMD 推出的免授权费开放标准，面向 AM5 / Ryzen 平台打造，其小参时序专门针对 Zen 架构做了深度调校。',
    ],
    tips: [
      '如今绝大多数现代主板均已实现双向兼容：在 AMD Ryzen 主板上加载 XMP 内存，或在 Intel 主板上启用 EXPO 内存，均可平稳运行。',
    ],
    keywords: ['XMP', 'EXPO', '内存超频', '内存频率', '配置文件', 'BIOS', 'JEDEC', 'RAM', '术语表'],
    actionLinks: [
      { label: '打开我的电脑', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-cas-latency',
    title: 'CAS 延迟 (CL) 与内存时序',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 分钟',
    summary: '看懂 CL30、CL36、CL40 标号背后的含义，并换算真实纳秒级访问延迟。',
    content: [
      'CAS 延迟（CL，Column Address Strobe Latency）表示 RAM 在收到处理器发出的读取指令后，需要等待多少个时钟周期才能返回数据。',
      '在相同运行频率下（例如同为 6000MHz），更低的 CL 值（如 CL30 对比 CL36）意味着更短的真实响应延迟。',
    ],
    formula: {
      title: '真实内存延迟换算公式（单位：纳秒 ns）',
      equation: '真实延迟 (ns) = (CL * 2000) / 标称等效频率 (MHz)\n示例 DDR5-6000 CL30: (30 * 2000) / 6000 = 10.00 ns\n示例 DDR5-6000 CL36: (36 * 2000) / 6000 = 12.00 ns',
      explanation: '频率略低但时序更紧致的内存，在实际访问延迟上往往优于高频率但松时序的型号。',
    },
    tips: [
      '对于 AMD Ryzen 7000 及 9000 系列处理器而言，DDR5-6000 CL30 是兼顾内存控制器 1:1 同频与极低延迟的黄金甜点规格。',
    ],
    keywords: ['CAS 延迟', 'CL', '内存时序', 'CL30', 'CL36', '纳秒', '内存延迟', 'RAM', '术语表'],
    actionLinks: [
      { label: '打开硬件档案', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-bottleneck',
    title: '硬件瓶颈：CPU 与 GPU 的性能均衡之道',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 分钟',
    summary: '如何准确判断究竟是哪一个硬件限制了整机的帧率上限。',
    content: [
      '当整机性能被整条管线中最慢的那个环节拖住、导致其他硬件无法满载发力时，就出现了所谓的“硬件瓶颈（Bottleneck）”。',
      '• CPU 瓶颈：常见于低分辨率（1080p）高刷电竞网游中。此时 GPU 占用率仅徘徊在 60–70%，因为处理器无法以更快速度向显卡提交帧数据。',
      '• GPU 瓶颈：常见于高分辨率（1440p / 4K）或开启光线追踪的 3A 大作中。此时显卡占用率顶满 99–100%，而 CPU 依然游刃有余。',
    ],
    tips: [
      '任何游戏主机都必然存在某个瓶颈：最理想的健康状态是在你显示器的原生分辨率下，让 GPU 稳定跑满约 99% 负载。',
    ],
    keywords: ['硬件瓶颈', '性能均衡', '帧率', 'CPU', 'GPU', 'bottleneck', '术语表'],
    actionLinks: [
      { label: '查看硬件升级记录', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },
  {
    id: 'glossary-rma',
    title: 'RMA (退货授权)：原厂质保与售后换新流程',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 分钟',
    summary: '什么是 RMA（Return Merchandise Authorization），以及如何走原厂质保维修或换新。',
    content: [
      'RMA 是硬件原厂（如 Corsair、Seasonic、ASUS、MSI 等）签发的唯一售后授权编号，用于核准用户将故障硬件寄回官方中心进行维修或换新。',
      '许多一线品牌会为内存套条、一体式水冷和电源提供长达 3 至 10 年的超长原厂质保，在店铺或经销商质保到期后依然有效。',
    ],
    tips: [
      '务必把每一张购机发票妥善存入 PC Tracker 的“发票与收据保管库”，关键时刻一键导出凭证即可秒速发起 RMA 申请。',
    ],
    keywords: ['RMA', '退货授权', '售后', '原厂质保', '保修', '换新', '维修', '术语表'],
    actionLinks: [
      { label: '打开硬件档案', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-pcie-gen',
    title: 'PCI Express：PCIe 4.0 与 PCIe 5.0 的核心区别',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 分钟',
    summary: '单通道带宽翻倍演进，以及现代 GPU 与 NVMe SSD 的跨代兼容性。',
    content: [
      '每一代 PCI Express 标准都将单条通道（Lane）的理论传输带宽直接翻倍：',
      '• PCIe 4.0：单通道约 2 GB/s（x16 插槽约 32 GB/s），充分满足当下旗舰游戏显卡及读写速度高达 7,500 MB/s 的主流 SSD。',
      '• PCIe 5.0：单通道约 4 GB/s（x16 插槽约 64 GB/s），让新一代旗舰 NVMe SSD 的顺序读取轻松突破 14,000 MB/s。',
      'PCIe 规范具备完善的向前与向后兼容性：PCIe 4.0 设备可以毫无障碍地插在 PCIe 5.0 插槽上运行，反之亦然。',
    ],
    tips: [
      '在当前主流游戏中，显卡运行在 PCIe 4.0 x16 与 PCIe 5.0 x16 下的实际帧率差距不到 1%，完全不必仅为了 PCIe 5.0 显卡插槽而强行更换主板！',
    ],
    keywords: ['PCIe', 'PCI Express', 'PCIe 4.0', 'PCIe 5.0', '带宽', '通道', 'NVMe', 'SSD', 'GPU', '术语表'],
    actionLinks: [
      { label: '打开我的电脑', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-dual-channel',
    title: '双通道内存 (Dual Channel)：为什么两根内存能让带宽翻倍',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 分钟',
    summary: '为什么必须将内存条准确插入主板推荐的配对插槽中。',
    content: [
      '双通道技术允许处理器集成的内存控制器同时通过两条独立的 64-bit 通道读写数据，相比单根内存直接实现理论带宽翻倍。',
      '在常见的 4 插槽主板上，两根内存必须插在厂商指定的配对插槽中（几乎所有现代主板均优先推荐第 2 与第 4 插槽，即 A2 与 B2）。',
    ],
    tips: [
      '切忌在现代游戏主机上只插单根 16GB 或 32GB 内存：单通道不仅让内存带宽腰斩，还会导致游戏 1% Low 帧暴跌与明显卡顿。',
    ],
    keywords: ['双通道', '内存通道', '单通道', '插槽 A2 B2', '内存带宽', 'RAM', 'dual channel', '术语表'],
    actionLinks: [
      { label: '记录新事件', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'glossary-80-plus-atx3',
    title: '80 Plus 认证与 ATX 3.0 电源规范指南',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 分钟',
    summary: '看懂铜牌、金牌、白金牌转换效率分级，以及 12V-2x6 原生接口对瞬时峰值功耗的应对能力。',
    content: [
      '80 Plus 认证用于衡量电源将市电交流电（AC）转换为电脑硬件所需直流电（DC）的能量转换效率：',
      '• 80 Plus 金牌（Gold）：保证在 50% 典型负载下转换效率不低于 90%，显著减少无效发热并节省长期电费。',
      '• ATX 3.0 / 3.1 规范：专为承受高达额定功率 200% 的瞬时峰值功耗冲击而设计，并原生配备适用于高功耗旗舰显卡的 16-pin（12V-2x6 / 12VHPWR）供电线材。',
    ],
    tips: [
      '一颗做工扎实的优质电源（PSU）能为所有昂贵配件提供纯净稳定的供电，往往能够跨越数代平台持续服役，是整机中最保值的长期投资。',
    ],
    keywords: ['电源', '转换效率', '金牌', '白金牌', '瞬时峰值', 'PSU', '80 Plus', 'ATX 3.0', '12VHPWR', '12V-2x6', 'GPU', '术语表'],
    actionLinks: [
      { label: '打开我的电脑', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
];
