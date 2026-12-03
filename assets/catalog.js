/**
 * 知识库目录配置
 * ==================================================================
 * 新增品种只需在 CATALOG 里加一项，并在 content/<分组>/<slug>.md 放内容。
 * 前端会自动生成侧栏与路由，无需改其他代码。
 */
const CATALOG = [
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
        desc: '由到期收益率曲线推导即期利率曲线',
        tags: ['拔靴', '即期曲线', '到期转即期']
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
        desc: '市场校正、NPV、DV01-zero / PAR、CS01 全链路',
        tags: ['固息债', 'NPV', 'DV01', 'CS01', '市场校正']
      },
      {
        slug: 'bond/bond-floating',
        title: '浮息债',
        sub: 'Floating-Rate Bond',
        desc: '定盘与远期预估、二维风险拆分',
        tags: ['浮息债', 'LPR', '重设', 'forward DV01']
      },
      {
        slug: 'bond/bond-option',
        title: '含权债',
        sub: 'Callable Bond',
        desc: '行权设定、价格类型取值、按行权日重构现金流',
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
        title: 'IRS 估值与 DV01',
        sub: 'IRS Valuation',
        desc: '固定端与浮动端定价、中心差分风险计量',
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
        desc: '远期交割价、折现与风险计量',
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
        title: '套期估值与信用点差剥离',
        sub: 'Hedge Valuation',
        desc: 'IRS 套期工具、被套期项目虚拟券、Brent 法求信用点差',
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
