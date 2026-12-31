/**
 * 知识库目录配置
 * ==================================================================
 * 新增品种只需在 CATALOG 里加一项，并在 content/<分组>/<slug>.md 放内容。
 * 前端会自动生成侧栏与路由，无需改其他代码。
 */
const CATALOG = [
  {
    id: 'guide',
    title: '总纲',
    en: 'Overview',
    icon: 'trend',
    items: [
      {
        slug: 'guide/valuation-priority',
        title: '估值来源与优先级',
        sub: 'Valuation Source Priority',
        desc: '取价三级优先级、市场校正与含权债口径总则',
        tags: ['总纲', '估值优先级', '中债估值', '发行价', '含权债']
      },
      {
        slug: 'guide/verification-ledger',
        title: '验证台账',
        sub: 'Verification Ledger',
        desc: '8 篇文档验证项汇总、最大绝对差异与数据快照',
        tags: ['验证台账', '验证项', '最大差异', '数据快照']
      }
    ]
  },
  {
    id: 'curve',
    title: '曲线构建',
    en: 'Curve Construction',
    icon: 'trend',
    items: [
      {
        slug: 'curve/bootstrapping',
        title: '债券曲线拔靴',
        sub: 'Bond Bootstrapping',
        desc: '由到期收益率推导即期利率曲线',
        tags: ['拔靴', '即期曲线', '到期转即期']
      },
      {
        slug: 'irs/irs-bootstrapping',
        title: 'IRS 曲线拔靴',
        sub: 'IRS Bootstrapping',
        desc: '由 SHIBOR3M 报价推导即期曲线，含日程处理与弦截法',
        tags: ['拔靴', 'SHIBOR3M', '弦截法', 'IRS']
      }
    ]
  },
  {
    id: 'bond',
    title: '债券',
    en: 'Bond',
    icon: 'bond',
    items: [
      {
        slug: 'bond/bond-fixed',
        title: '固息债',
        sub: 'Fixed-Rate Bond',
        desc: '市场校正利差求解与三类风险口径',
        tags: ['固息债', 'NPV', 'DV01', 'CS01', '市场校正']
      },
      {
        slug: 'bond/bond-floating',
        title: '浮息债',
        sub: 'Floating-Rate Bond',
        desc: '票息确定与二维风险拆分',
        tags: ['浮息债', 'LPR', '重设', 'forward DV01']
      },
      {
        slug: 'bond/bond-option',
        title: '含权债',
        sub: 'Callable Bond',
        desc: '行权判断与现金流终点重构',
        tags: ['含权债', '行权设定', '推荐价', '到期价']
      }
    ]
  },
  {
    id: 'irs',
    title: '利率互换',
    en: 'Interest Rate Swap',
    icon: 'swap',
    items: [
      {
        slug: 'irs/irs-valuation',
        title: 'IRS 估值',
        sub: 'IRS Valuation',
        desc: '两端现金流定价与中心差分计量',
        tags: ['IRS', 'FR007', 'SHIBOR3M', 'DV01']
      }
    ]
  },
  {
    id: 'fwd',
    title: '债券远期',
    en: 'Bond Forward',
    icon: 'forward',
    items: [
      {
        slug: 'fwd/bond-forward',
        title: '债券远期估值',
        sub: 'Forward Valuation',
        desc: '现金持有法定价与交割价比较',
        tags: ['债券远期', '远期价', 'DV01']
      }
    ]
  },
  {
    id: 'hedge',
    title: '套期',
    en: 'Hedge Accounting',
    icon: 'hedge',
    items: [
      {
        slug: 'hedge/hedge-valuation',
        title: '套期估值',
        sub: 'Hedge Valuation',
        desc: '信用点差剥离与虚拟券构造',
        tags: ['套期', '虚拟券', '信用点差', 'Brent', '错期']
      }
    ]
  }
];

// 首页统计与简介
const SITE = {
  title: '估值知识库',
  subtitle: '债券与利率衍生品 · 估值方法学',
  owner: '苏坡慢',
  footer: '内部学习资料 · 仅供交流使用'
};
