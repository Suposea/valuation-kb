<div class="doc-meta">
<p>文档口径</p>
<p>依据：《债券估值与 DV01 验证_公式与结论_v1.6》 ｜ 数据快照：估值日 2026-07-27 ｜ 曲线/环境：中债国开债到期收益率曲线（1W~10Y 共 12 个期限点）+ 校正利差 S_d</p>
</div>

<div class="case-box">
<div class="case-title">案例要素</div>
<dl class="case-grid"><div><dt>标的品种</dt><dd>国开债 250203（附息固息）</dd></div><div><dt>票面利率</dt><dd>1.27%</dd></div><div><dt>起息日</dt><dd>2025-01-06</dd></div><div><dt>到期日</dt><dd>2030-01-06</dd></div><div><dt>估值日</dt><dd>2026-07-27</dd></div><div><dt>计息基准</dt><dd>ACT/ACT</dd></div><div><dt>付息频率</dt><dd>每年一次</dd></div><div><dt>价格来源</dt><dd>中债估值（市场价格校正）</dd></div></dl>
</div>

<div class="lead-block">固息债估值采用现金流贴现法：将存续期内各期票息与到期本金，按对应期限的零息利率贴现至估值日，求和即为理论价格。定价的关键在于贴现曲线的选取。中债提供的是市场价格，模型计算的是理论价格，二者的差异通过市场校正利差（Calibration Spread）消化。利差一经反解确定，后续估值与风险计量均建立在该条校正曲线上。风险指标按三种口径分别计量：整条无风险曲线平行移动、单点移动市场报价后重新拔靴、以及仅移动校正利差。三者对应的风险来源不同，不具备相互替代性。</div>

<div class="flow"><div class="node"><b>中债市场价</b><span>外部给定的价格</span></div>

<div class="link"></div><div class="node"><b>反解校正利差</b><span>令理论价 = 市场价</span></div><div class="link"></div><div class="node"><b>校正后曲线</b><span>用于全部后续计量</span></div><div class="link"></div><div class="node accent"><b>NPV / DV01 / CS01</b><span>三个口径分别度量</span></div></div>

<div class="cf-timeline" data-slug="bond/bond-fixed"></div>

## 一、符号约定

| 符号 | 含义 | 本例取值 |
| --- | --- | --- |
| t₀ | 估值日 | 2026-07-27 |
| tᵢ | 第 i 期现金流日（年化时间） | 2027/2028/2029/2030-01-06 |
| cᵢ | 第 i 期现金流（前 3 期 = 票息 1.27，第 4 期 = 票息 + 本金 = 101.27） | 1.27（前三期）/ 101.27（末期） |
| r\_d(t) | 无风险曲线在 t 期限的零息折现率（年化，连续复利） | 见曲线表 |
| S\_d | 校正利差（Calibration Spread，常数；本例 ≈ −17.35 bps） | ≈ −17.35 bp |
| P\_market | 市场价格（中债估值或自定义价格，反算 Spread 的目标价） | 见案例 |
| τᵢ | 第 i 期现金流日到估值日的年化时间（ACT/ACT 下 = 天数 / 实际年天数） | 天数 / 实际年天数 |
| DF(t) = exp(−r\_d·t) | 折现因子（Zero rate convention，连续复利） | 按公式计算 |
| 1bp | 0.0001（万分之一） | 0.0001 |

## 二、市场校正方法论（Calibration Spread）

### （一）市场校正模型

债券不可直接以无风险曲线折现。无风险曲线仅反映基准利率，不含该债券自身的信用与流动性溢价，据此得到的理论价将系统性偏离市场价格。

校正目标：求一个常数校正利差 S_d，把它加到无风险曲线 r_d 上，得到债券专用折现曲线 r_d + S_d，使「模型价 = 市场价格」。

### （二）校正利差的定义与求解

给定市场价格 P_market，债券 NPV 是校正利差 S_d 的单调函数：

$$
\mathrm{NPV}({S}_{d})=\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}
$$

校正方程（关于 S_d 求根）：

$$
\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}={P}_{\mathrm{market}}
$$

该方程关于 S_d 单调，用 Excel可通过规划求解或单变量求解得出。本例 S_d ≈ −17.3491 bps。

### （三）三步流程（一体化系统落地）

① 由市场报价拔靴得到无风险曲线（本例 1W~10Y 共 12 个期限点）。

② 由市场价格反算校正利差：解 NPV(S_d) = P_market，得 S_d ≈ −17.3491 bps。

③ 把 S_d 加到无风险曲线 r_d 上，得到债券专用折现曲线 r_d + S_d；用它对该债 4 期现金流折现，即得估值 NPV。

本例 NPV = 99.9086 = P_market，市场校正与现金流折现两步结果一致。

## 三、核心公式

### （一）Spread 求解（迭代求 S_d）

$$
\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}={P}_{\mathrm{market}}
$$

把上式视为关于 S_d 的单调方程求解。本例 S_d ≈ −17.3491 bps，与系统结果一致。

### （二）NPV（Zero rate convention，连续复利）

$$
\mathrm{NPV}=\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}
$$

本例：4 期现金流 PV 加总 = 1.2617 + 1.2441 + 1.2261 + 96.1767 = 99.9086，与一体化输出一致。

### （三）DV01-zero（无风险曲线整体 ±1bp，Spread 不动）

「无风险曲线整体上/下移 1bp」引起的估值变化，校正利差 S_d 保持不变：

$$
{\mathrm{DV01}}_{\mathrm{zero}}=\frac{\left[ \mathrm{NPV}\left( {r}_{d}+1bp \right)-\mathrm{NPV}\left( {r}_{d}-1bp \right) \right]}{2}
$$

本例：总 DV01-zero = −0.0337（利率上行 → 折现率↑ → 估值↓，故为负）

### （四）DV01-PAR（市场报价 ±1bp 后重拔靴）

把市场报价整体 ±1bp 后重新拔靴得到新曲线，再重算估值：

$$
{\mathrm{DV01}}_{\mathrm{par}}=\frac{\left[ \mathrm{NPV}\left( {r}_{d}′(+1bp) \right)-\mathrm{NPV}\left( {r}_{d}′(-1bp) \right) \right]}{2}
$$

本例：总 DV01-PAR = −0.0362，较 DV01-zero（−0.0337）高 7.4%，原因在于重拔靴会放大曲线冲击。

### （五）CS01（校正利差 Spread ±1bp，曲线不动）

「校正利差 S_d 上下 ±1bp」引起的估值变化，无风险曲线保持不变：

$$
\mathrm{CS01}=\frac{\left[ \mathrm{NPV}\left( {S}_{d}+1bp \right)-\mathrm{NPV}\left( {S}_{d}-1bp \right) \right]}{2}
$$

本例：CS01 = −0.0337

注： 本例 CS01 ≈ DV01-zero（差异 ~1e-13 量级）。

### （六）分段DV01-par（按曲线原始报价点 ±1bp，其他期限不动）

「仅曲线第 k 个期限点 ±1bp、其他期限点保持不变」引起的估值变化：

$$
{\mathrm{DV01}}_{\mathrm{par},k}=\frac{\left[ \mathrm{NPV}\left( {r}_{d}(k+1bp) \right)-\mathrm{NPV}\left( {r}_{d}(k-1bp) \right) \right]}{2}
$$

本例 10 个期限点（1W / 1M / 3M / 6M / 9M / 1Y / 2Y / 3Y / 4Y / 5Y）逐点 ±1bp（基准曲线共 12 个期限点，未列示的 7Y、10Y 期限点位于本券最后现金流日 2030-01-06 之后，对估值无影响）：

- 1W / 1M 段 ≈ 0：现金流日不落入该期限点，不受影响；
- 3M 段 −0.0026：受 2027/2028 付息日所在区间影响；
- 3Y / 4Y 段 −0.0188 / −0.0149：受 2030-01-06 大额还本付息影响，绝对值最大；
- 5Y 段 ≈ 0：最后现金流日 2030-01-06 不落入 5Y 节点，不受影响。
加总性质：本例 10 个 key rate DV01 加总 −0.0362，与总 DV01-PAR −0.0362 数值一致；但 Par 口径下逐点扰动会经重拔靴产生交叉项，两者理论上不保证相等，差额属重拔靴二阶项而非计算误差（同 IRS 估值篇第四节口径）。

## 常见误区

| 容易误解的地方 | 实际口径 |
| --- | --- |
| DV01-zero 与 DV01-PAR 可以互相替代 | 两者测的不是同一件事。DV01-zero 是整条曲线平行移动；DV01-PAR 是单点移动后重新拔靴，其余期限随插值联动，数值必然不同。 |
| CS01 反映的是信用违约风险 | 这里度量的 CS01 是校正利差变动对价格的影响，属于定价口径，与发行人的违约概率无关。 |
| 校正利差算一次就永久有效 | 利差是「理论价与市场价的差」，市场价每天更新，利差需要随之重算。 |
