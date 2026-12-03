<div class="doc-meta">
<p>债券估值与 DV01/CS01 验证</p>
<p>案例一：国开债 250203（附息固息，票面 1.27%，2025-01-06 → 2030-01-06，估值日 2026-07-27）</p>
<p>案例二：国开债 250213（LPR 1Y 浮息，3M 重设，2025-01-03 → 2028-01-03，估值日 2026-09-16）</p>
<p>估值日：固息债 2026-07-27；浮息债 2026-09-16</p>
</div>

<div class="lead-block">固息债估值本身并不复杂：把未来每笔票息和本金按对应的零息利率贴现回来、加总即可。真正需要处理的是「用哪条曲线贴现」——中债给出的是市场价格，模型算出的是理论价格，两者的差需要一个校正量来消化，这就是市场校正利差。先把这个利差解出来，后续的估值与风险指标都建立在同一条校正后的曲线上。风险指标分三个口径：整条无风险曲线平移、单点平移市场报价后重新拔靴、以及只平移利差本身，三者度量的风险来源完全不同，不能相互替代。</div>
<div class="flow"><div class="node"><b>中债市场价</b><span>外部给定的价格</span></div><div class="link"></div><div class="node"><b>反解校正利差</b><span>令理论价 = 市场价</span></div><div class="link"></div><div class="node"><b>校正后曲线</b><span>用于全部后续计量</span></div><div class="link"></div><div class="node accent"><b>NPV / DV01 / CS01</b><span>三个口径分别度量</span></div></div>

## 一、符号约定

| 符号 | 含义 | 本例取值 |
| --- | --- | --- |
| t₀ | 估值日 | — |
| tᵢ | 第 i 期现金流日（年化时间） | — |
| cᵢ | 第 i 期现金流（前 3 期 = 票息 1.27，第 4 期 = 票息 + 本金 = 101.27） | — |
| r\_d(t) | 无风险曲线在 t 期限的零息折现率（年化，连续复利） | — |
| S\_d | 校正利差（Calibration Spread，常数；本例 ≈ −17.35 bps） | — |
| P\_market | 市场价格（中债估值或自定义价格，反算 Spread 的目标价） | — |
| τᵢ | 第 i 期现金流日到估值日的年化时间（ACT/ACT 下 = 天数 / 实际年天数） | — |
| DF(t) = exp(−r\_d·t) | 折现因子（Zero rate convention，连续复利） | — |
| 1bp | 0.0001（万分之一） | — |

## 二、市场校正方法论（Calibration Spread）

### 1. 市场校正模型

债券不能直接用无风险曲线折现——那样得到的理论价会系统性偏离市场价格，因为无风险曲线只反映基准利率，不包含该债券自身的信用与流动性溢价。

校正目标：求一个常数校正利差 S_d，把它加到无风险曲线 r_d 上，得到债券专用折现曲线 r_d + S_d，使「模型价 = 市场价格」。

### 2. 校正利差的定义与求解

给定市场价格 P_market，债券 NPV 是校正利差 S_d 的单调函数：

$$
\mathrm{NPV}({S}_{d})=\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}
$$

校正方程（关于 S_d 求根）：

$$
\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}={P}_{\mathrm{market}}
$$

该方程关于 S_d 单调，用 Excel规划求解或单变量求解即可。本例 S_d ≈ −17.3491 bps。

### 3. 三步流程（一体化系统落地）

① 由市场报价拔靴得到无风险曲线（本例 1W~10Y 共 12 个期限点）。

② 由市场价格反算校正利差：解 NPV(S_d) = P_market，得 S_d ≈ −17.3491 bps。

③ 把 S_d 加到无风险曲线 r_d 上，得到债券专用折现曲线 r_d + S_d；用它对该债 4 期现金流折现，即得估值 NPV。

本例 NPV = 99.9086 = P_market，市场校正与现金流折现两步结果一致。

## 三、核心公式

### 1. Spread 求解（迭代求 S_d）

$$
\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}={P}_{\mathrm{market}}
$$

把上式视为关于 S_d 的单调方程求解。本例 S_d ≈ −17.3491 bps，与系统结果一致。

### 2. NPV（Zero rate convention，连续复利）

$$
\mathrm{NPV}=\sum\limits_{i=1}^{N} {c}_{i}\cdot \exp {-\left( {r}_{d}\left( {t}_{i} \right)+{S}_{d} \right)\cdot { \tau }_{i}}
$$

本例：4 期现金流 PV 加总 = 1.2617 + 1.2441 + 1.2261 + 96.1767 = 99.9086，与一体化输出一致。

### 3. DV01-zero（无风险曲线整体 ±1bp，Spread 不动）

「无风险曲线整体上/下移 1bp」引起的估值变化，校正利差 S_d 保持不变：

$$
{\mathrm{DV01}}_{\mathrm{zero}}=\frac{\left[ \mathrm{NPV}\left( {r}_{d}+1bp \right)-\mathrm{NPV}\left( {r}_{d}-1bp \right) \right]}{2}
$$

本例：总 DV01-zero = −0.0337（利率上行 → 折现率↑ → 估值↓，故为负）

### 4. DV01-PAR（市场报价 ±1bp 后重拔靴）

把市场报价整体 ±1bp 后重新拔靴得到新曲线，再重算估值：

$$
{\mathrm{DV01}}_{\mathrm{par}}=\frac{\left[ \mathrm{NPV}\left( {r}_{d}′(+1bp) \right)-\mathrm{NPV}\left( {r}_{d}′(-1bp) \right) \right]}{2}
$$

本例：总 DV01-PAR = −0.0362，比 DV01-zero（−0.0337）大 7.4%——重拔靴会放大曲线冲击。

### 5. CS01（校正利差 Spread ±1bp，曲线不动）

「校正利差 S_d 上下 ±1bp」引起的估值变化，无风险曲线保持不变：

$$
\mathrm{CS01}=\frac{\left[ \mathrm{NPV}\left( {S}_{d}+1bp \right)-\mathrm{NPV}\left( {S}_{d}-1bp \right) \right]}{2}
$$

本例：CS01 = −0.0337

注： 本例 CS01 ≈ DV01-zero（差异 ~1e-13 量级）。

### 6. 分段DV01-par（按曲线原始报价点 ±1bp，其他期限不动）

「仅曲线第 k 个期限点 ±1bp、其他期限点保持不变」引起的估值变化：

$$
{{\mathrm{DV01}}_{kr}}_{k}=\frac{\left[ \mathrm{NPV}\left( {r}_{d}(k+1bp) \right)-\mathrm{NPV}\left( {r}_{d}(k-1bp) \right) \right]}{2}
$$

本例 10 个期限点（1W / 1M / 3M / 6M / 9M / 1Y / 2Y / 3Y / 4Y / 5Y）逐点 ±1bp：

- 1W / 1M 段 ≈ 0：现金流日不落入该期限点，不受影响；
- 3M 段 −0.0026：受 2027/2028 付息日所在区间影响；
- 3Y / 4Y 段 −0.0188 / −0.0149：受 2030-01-06 大额还本付息影响，绝对值最大；
- 5Y 段 ≈ 0：最后现金流日 2030-01-06 不落入 5Y 节点，不受影响。
加总性质： 10 个 key rate DV01 加总 ≈ −0.0362 ≈ 总 DV01-PAR（重拔靴存在小残差）

## 常见误区

| 容易误解的地方 | 实际口径 |
| --- | --- |
| DV01-zero 与 DV01-PAR 可以互相替代 | 两者测的不是同一件事。DV01-zero 是整条曲线平行移动；DV01-PAR 是单点移动后重新拔靴，其余期限随插值联动，数值必然不同。 |
| CS01 反映的是信用违约风险 | 这里度量的 CS01 是校正利差变动对价格的影响，属于定价口径，与发行人的违约概率无关。 |
| 校正利差算一次就永久有效 | 利差是「理论价与市场价的差」，市场价每天更新，利差需要随之重算。 |
