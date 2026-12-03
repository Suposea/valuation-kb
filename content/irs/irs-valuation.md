<div class="case-box">
<div class="case-title">案例要素</div>
<dl class="case-grid"><div><dt>品种</dt><dd>利率互换（IRS）</dd></div><div><dt>参考利率</dt><dd>FR007 / SHIBOR3M</dd></div><div><dt>名义本金</dt><dd>1,000,000</dd></div><div><dt>固定端利率</dt><dd>3.00%</dd></div><div><dt>付息频率</dt><dd>3M</dd></div><div><dt>计息基准</dt><dd>ACT/365</dd></div><div><dt>估值口径</dt><dd>固定端现值 − 浮动端现值</dd></div><div><dt>风险计量</dt><dd>中心差分（±1bp）</dd></div></dl>
</div>

<div class="lead-block">利率互换的价值等于固定端现值与浮动端现值之差，两端的差异在于现金流的确定方式：固定端各期票息已知，直接贴现求和；浮动端已定盘区间采用定盘利率，未定盘区间依据远期利率推算后贴现。风险计量采用中心差分法——将曲线平移正负一个基点后分别重算现值，取差值之半。该方法较解析求导更为稳健：现金流时点与计息天数均随曲线变动，解析式易产生偏差，数值差分可规避此类误差。</div>

<div class="flow"><div class="node"><b>两端现金流</b><span>固定端已知、浮动端按远期推算</span></div><div class="link"></div><div class="node"><b>分别贴现</b><span>同一套曲线</span></div><div class="link"></div><div class="node"><b>相减得 NPV</b><span>固定端 − 浮动端</span></div><div class="link"></div><div class="node accent"><b>中心差分求 DV01</b><span>曲线平移 ±1bp 重算</span></div></div>

## 一、符号约定

| 符号 | 含义 | 本例取值 |
| --- | --- | --- |
| y | 曲线平行移动量（小数），1bp = 0.0001 | 1bp = 0.0001 |
| tᵢ | 第 i 期付息日（年化时间） | 见现金流表 |
| τᵢ | 第 i 期计息天数 / 365（本例 ACT/365） | 天数/365 |
| N | 名义本金（1,000,000） | 1,000,000 |
| r\_fix | 固定端利率（0.03） | 3.00% |
| DF(tᵢ) | 到 tᵢ 的折现因子 | 见现金流表 |
| fᵢ | 第 i 期浮动利率（已定盘 = 定盘利率；未定盘 = 曲线隐含远期 3M 利率） | 已定盘取定盘价，未定盘取远期 |
| C | 基准曲线；C⁺¹ᵇᵖ、C⁻¹ᵇᵖ：上/下移 1bp 的曲线 | FR007 |
| r′ⱼ | 浮动端第 j 个远期周期的远期利率 | 见远期表 |
| Zⱼ₋₁ / Zⱼ | 第 j 个远期周期起始日 / 结束日的折现因子 | 见远期表 |
| aⱼ | 第 j 个远期周期的年化长度（ACT/365 即 天数/365） | 天数/365 |

## 二、远期利率公式（浮动端定息逻辑）

浮动端的每个计息周期内可能包含多个重置周期（sub-period）。第 j 个重置周期对应的利率 r′ⱼ 取值规则如下：

- 若利率确定日 ≤ 估值日：r′ⱼ 直接取利率确定日的参考利率（reference index）水平（即已定盘）。
- 若利率确定日 > 估值日：r′ⱼ 需由参考曲线（reference curve）计算远期利率：
$$
{r′}_{j}=\left( \frac{1}{{a}_{j}} \right)\cdot \left( \frac{{Z}_{j-1}}{{Z}_{j}}-1 \right)
$$

其中：

- Zⱼ₋₁：该计息周期内第 j 个远期周期起始日的折现因子
- Zⱼ：该计息周期内第 j 个远期周期结束日的折现因子
- aⱼ：该远期周期的年化长度（ACT/365 下即 天数/365）
注：利率互换产品的即期曲线构造采用传统的息票剥离（bootstrap）方法：先由短端货币市场工具得到贴现因子，再迭代拔靴得到 par swap rate 对应的折现曲线。

与 DV01 的关系：Forward DV01（公式 6）就是对该远期利率 r′ⱼ 平移 ±1bp 后重算浮动端 NPV。

## 三、六个理论公式

### （一）NPV（收固定 / 付浮动）

$$
\mathrm{NPV}=\sum_{i} N\cdot {r}_{\mathrm{fix}}\cdot { \tau }_{i}\cdot \mathrm{DF}\left( {t}_{i} \right)-\sum_{i} N\cdot {f}_{i}\cdot { \tau }_{i}\cdot \mathrm{DF}\left( {t}_{i} \right)
$$

= PV_fixed − PV_float

本例：PV_fixed = 29,731.27 − PV_float = 15,957.18 = 13,774.09，与一体化 13,774.10 一致。

### （二）DV01（总，中心差分）

$$
\mathrm{DV01}=\frac{\left( \mathrm{NPV}\left( {C}^{+1bp} \right)-\mathrm{NPV}\left( {C}^{-1bp} \right) \right)}{2}
$$

按腿归因（关键约定）：交易 DV01 = 固定端 DV01 − 浮动端 DV01，每条腿的 DV01 = 该腿自身 PV 对利率的敏感度。

DV01_fixed = [PV_fixed(⁺) − PV_fixed(⁻)] / 2 = −1.643 （利率上行→折现↓→收固定PV↓，为负）

DV01_float = [PV_float(⁺) − PV_float(⁻)] / 2 = +72.845 （付浮动端自身PV随利率上行而↑，为正）

交易 DV01 = −1.643 − 72.845 = −74.488 ✓

### （三）Zero DV01（平移拔靴后曲线）

对已由市场报价拔靴得到的零息/折现曲线 C_zero 整体上/下移 1bp（即所有折现因子同时变动），重算 NPV：

$$
{\mathrm{DV01}}_{\mathrm{zero}}=\frac{\left( \mathrm{NPV}\left( {C}_{\mathrm{zero}}^{+1bp} \right)-\mathrm{NPV}\left( {C}_{\mathrm{zero}}^{-1bp} \right) \right)}{2}
$$

拔靴后曲线同时决定折现与远期，故 Zero DV01 包含折现 + 远期全部效应。本例总 DV01-Zero = −74.488。

### （四）Par DV01（平移拔靴前曲线）

先把市场报价（par rates）整体上/下移 1bp，再重新拔靴得到新零息曲线，再定价：

$$
{C′}_{\mathrm{zero}}=Bootstrap\left( MarketQuotes \pm  1bp \right)
$$

$$
{\mathrm{DV01}}_{\mathrm{par}}=\frac{\left( \mathrm{NPV}\left( Bootstrap\left( {Quotes}^{+1bp} \right) \right)-\mathrm{NPV}\left( Bootstrap\left( {Quotes}^{-1bp} \right) \right) \right)}{2}
$$

直觉：模拟「整条市场曲线平移 1bp 后重估」，比直接平移零息曲线更贴近真实市场冲击。本例浮动端 Par DV01 = +98.006（比 Zero 的 +72.845 大，重拔靴放大了远期暴露）。

### （五）Discount DV01（仅折现影响）

保持远期利率 fᵢ 不变（用基准曲线隐含远期），只平移折现曲线 ±1bp：

$$
{\mathrm{DV01}}_{\mathrm{float},\mathrm{disc}}=\frac{\left( {\mathrm{PV}}_{\mathrm{float}}\left( {C}_{\mathrm{disc}}^{+1bp} \right)-{\mathrm{PV}}_{\mathrm{float}}\left( {C}_{\mathrm{disc}}^{-1bp} \right) \right)}{2}
$$

C_disc⁺¹ᵇᵖ = 折现曲线 DF 整体上移 1bp、远期曲线 fᵢ 不变后的整组参数。本例为负（−0.877）。即「只动折现曲线、远期不动」时的固定端+浮动端的敏感度。

### （六）Forward DV01（仅浮动端，仅远期影响）

保持折现曲线不变，只平移未定盘期的远期利率 ±1bp（已定盘期用原定盘利率不动），仅对浮动端重算：

$$
{\mathrm{DV01}}_{\mathrm{float},\mathrm{fwd}}=\frac{\left( {\mathrm{PV}}_{\mathrm{float}}\left( {C}_{\mathrm{fwd}}^{+1bp} \right)-{\mathrm{PV}}_{\mathrm{float}}\left( {C}_{\mathrm{fwd}}^{-1bp} \right) \right)}{2}
$$

C_fwd⁺¹ᵇᵖ = 远期曲线 fᵢ 上移 1bp、折现曲线不变后的整组参数。本例为正（+73.721）。即「只动远期、折现不动」时的浮动端敏感度。远期利率本身按第三节公式 r′ⱼ = (1/aⱼ)·(Zⱼ₋₁/Zⱼ − 1) 由折现因子导出。

## 四、分段 DV01（Key Rate DV01，按曲线期限点平移）

整体 vs 分段的核心区别（重要）：

- 整体 DV01（parallel shift）：把曲线上所有期限点一起平移 1bp → 公式 2~4。
- 分段 DV01（Key Rate DV01）：只把曲线上某一个期限点平移 1bp，其他期限点保持不变，重算 NPV。
注：例：曲线由 1W、1M、3M、6M、1Y 等离散点组成。整体 DV01 = 全部点 ±1bp；分段 DV01 = 只动 1M（或只动 3M、6M、1Y），其他期限不动。

按曲线对象，Excel 验证文档给出两种分段口径：

A. Zero 分段（按现金流/付息日分）

- zero 曲线每个期限点独立。平移某一点只改该点对应的折现率/折现因子，其他点不变。
- Excel 中 3.1（固定端）/ 3.2~3.3（浮动端）即按 4 个付息日（2026-10-03、2027-01-04、2027-04-01、2027-07-01）分段。
B. Par 分段（按市场报价点分）

- par 曲线由 1W/1M/3M/6M/1Y 等离散市场报价组成。平移其中某一点后重新拔靴，会连锁影响该点之后的所有期限。
- Excel 中 3.4~3.6 即按 1M/3M/6M/1Y 四个市场报价点分段。
统一公式（以 Zero 曲线第 k 个期限点为例）：

$$
{\mathrm{DV01}}_{\mathrm{zero},kr}=\frac{\left( \mathrm{NPV}\left( {C}_{\mathrm{zero}}, {\text{第k点}}^{+1bp}\text{, 其他点不变} \right)-\mathrm{NPV}\left( {C}_{\mathrm{zero}}, {\text{第k点}}^{-1bp}\text{, 其他点不变} \right) \right)}{2}
$$

Par 曲线同理，只是先做 C′_zero = Bootstrap(MarketQuotes_k ± 1bp, 其他报价不变)，再重算 NPV。

加总性质：

- Zero 分段（线性）：所有 key rate DV01 之和 = 整体 Zero DV01。差异表 3.1 验证：分段1+2+3+4 = −0.1435 − 0.3348 − 0.4804 − 0.6843 = −1.6430 ≈ 固定端总 Zero DV01 −1.6430 ✓
- Par 分段（非线性）：因重拔靴交叉项，key rate DV01 之和 ≠ 整体 Par DV01。差异表 3.4 中 1M+3M+6M+1Y = −0.0572 − 0.6793 − 0.3925 − 0.4808 = −1.6098，而固定端总 Par DV01 = −2.1458，差 −0.5360 为重拔靴二阶项（正常）。
注：关键区分：「分段 DV01 = 按曲线上的期限点（1M/3M/6M/1Y）平移某一个点」与「Discount / Forward DV01 = 按风险来源（折现 vs 远期）拆分浮动端」是两个正交维度。前者是 key rate（按期限点），后者是 risk source（按风险来源），可以同时套用（如：浮动端 Par 1M-forward = 1M 点平移后的远期部分 DV01）。

## 五、Excel 计算方法回顾

· NPV 验证：逐期列出现金流（固定 4 期、浮动 4 期），利息 = N·r·τ（ACT/365），乘以折现因子得 PV，两端相减得 NPV。

· DV01 总验证：对曲线 ±1bp 重算 NPV，取中心差分 ÷2；并分别按固定端、浮动端各算一条腿的 DV01，再加总校验。

· DV01 分段验证（key rate）：把曲线按期限点拆开（zero 按现金流，par 按市场报价点 1M/3M/6M/1Y），分别只动一个点 ±1bp 重算，与整条平移结果对照。

· DV01 风险来源拆分（仅浮动端）：把浮动端 DV01 进一步拆成 discount（仅折现因子动）与 forward（仅未定盘远期动）两段，分别 ±1bp 重算后求和。

· 市场数据：「市场数据_parshift」给出拔靴前市场报价及其 ±1bp；「市场数据_zeroshift」给出拔靴后的折现率/折现因子及其 ±1bp，供重定价使用。

## 常见误区

| 容易误解的地方 | 实际口径 |
| --- | --- |
| DV01 可以直接对公式解析求导 | 现金流时点、计息天数会随曲线变动，解析式容易写错。数值中心差分（平移 ±1bp 重算）更稳，也是系统实际采用的做法。 |
| 固定端与浮动端用各自的曲线贴现 | 同一笔 IRS 的两端使用同一条贴现曲线，否则现值相减没有意义。 |
| 浮动端每期现金流就是本金 × 浮动利率 × 天数 | 还要考虑复利方式与计息区间生成规则（区间频率、残端处理、定息日偏移），这些都会影响最终金额。 |
