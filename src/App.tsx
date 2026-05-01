import { useEffect, useMemo, useState } from "react";
import { Calculator, CircleDollarSign, Info, RotateCcw, TrendingDown, X } from "lucide-react";
import { calculateTax, defaultDeductions, taxBrackets, type Deduction, type MonthlyTax } from "./tax";

const currencyFormatter = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("zh-CN", {
  style: "percent",
  maximumFractionDigits: 2,
});

const savedInputsKey = "income-tax-calculator-inputs-v1";

type SavedInputs = {
  salary: string;
  deductions: Deduction[];
};

function parseAmount(value: string) {
  return Number(value.replaceAll(",", "")) || 0;
}

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

function formatPercent(value: number) {
  return percentFormatter.format(value);
}

function getSavedInputs(): SavedInputs {
  if (typeof window === "undefined") {
    return {
      salary: "30000",
      deductions: defaultDeductions,
    };
  }

  try {
    const saved = window.localStorage.getItem(savedInputsKey);
    if (!saved) {
      return {
        salary: "30000",
        deductions: defaultDeductions,
      };
    }

    const parsed = JSON.parse(saved) as Partial<SavedInputs>;
    const savedDeductions = Array.isArray(parsed.deductions) ? parsed.deductions : [];
    const deductions = defaultDeductions.map((item) => {
      const savedItem = savedDeductions.find((deduction) => deduction.id === item.id);
      return {
        ...item,
        value: Number(savedItem?.value) || 0,
      };
    });

    return {
      salary: typeof parsed.salary === "string" ? parsed.salary : "30000",
      deductions,
    };
  } catch {
    return {
      salary: "30000",
      deductions: defaultDeductions,
    };
  }
}

export default function App() {
  const savedInputs = useMemo(() => getSavedInputs(), []);
  const [salary, setSalary] = useState(savedInputs.salary);
  const [deductions, setDeductions] = useState<Deduction[]>(savedInputs.deductions);
  const [showRules, setShowRules] = useState(false);
  const monthlySalary = parseAmount(salary);
  const summary = useMemo(
    () => calculateTax(monthlySalary, deductions),
    [monthlySalary, deductions],
  );

  useEffect(() => {
    window.localStorage.setItem(
      savedInputsKey,
      JSON.stringify({
        salary,
        deductions,
      }),
    );
  }, [salary, deductions]);

  function updateDeduction(id: string, value: string) {
    const amount = parseAmount(value);
    setDeductions((items) =>
      items.map((item) => (item.id === id ? { ...item, value: amount } : item)),
    );
  }

  function resetDeductions() {
    setDeductions(defaultDeductions);
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">累计预扣预缴</p>
            <h1>个税计算器</h1>
          </div>
          <div className="topbar-badge">
            <Calculator size={18} />
            <span>2026 口径估算</span>
          </div>
        </header>

        <div className="layout-grid">
          <section className="input-panel" aria-label="输入">
            <div className="salary-card">
              <label htmlFor="salary">平均月薪</label>
              <div className="salary-input">
                <span>¥</span>
                <input
                  id="salary"
                  inputMode="decimal"
                  value={salary}
                  onChange={(event) => setSalary(event.target.value)}
                  aria-label="平均月薪"
                />
              </div>
              <p>基本减除费用默认按每月 ¥5,000 计入。</p>
            </div>

            <button className="rules-button" type="button" onClick={() => setShowRules(true)}>
              <Info size={18} />
              <span>查看工资累进税率规则</span>
            </button>

            <div className="panel-block">
              <div className="section-heading">
                <div>
                  <h2>专项扣除</h2>
                  <p>填写每月金额</p>
                </div>
                <button className="icon-button" type="button" onClick={resetDeductions} aria-label="重置扣除项">
                  <RotateCcw size={17} />
                </button>
              </div>

              <div className="deduction-list">
                {deductions.map((item) => (
                  <label className="deduction-row" key={item.id}>
                    <span>{item.label}</span>
                    <div className="deduction-input">
                      <span>¥</span>
                      <input
                        inputMode="decimal"
                        value={item.value || ""}
                        placeholder="0"
                        onChange={(event) => updateDeduction(item.id, event.target.value)}
                        aria-label={item.label}
                      />
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="result-panel" aria-label="计算结果">
            <div className="summary-grid">
              <MetricCard
                icon={<CircleDollarSign size={20} />}
                label="全年纳税"
                value={formatCurrency(summary.totalTax)}
                featured
              />
              <MetricCard
                icon={<TrendingDown size={20} />}
                label="综合税负"
                value={formatPercent(summary.annualBurdenRatio)}
              />
              <MetricCard label="全年收入" value={formatCurrency(summary.annualIncome)} />
              <MetricCard label="全年扣除" value={formatCurrency(summary.annualDeduction)} />
            </div>

            <div className="month-section">
              <div className="section-heading">
                <div>
                  <h2>每月扣税</h2>
                  <p>当月应扣税额和税负比例</p>
                </div>
                <span className="taxable-pill">
                  应纳税所得额 {formatCurrency(summary.annualTaxableIncome)}
                </span>
              </div>

              <div className="table-card">
                <div className="month-table month-table-head">
                  <span>月份</span>
                  <span>当月扣税</span>
                  <span>税负</span>
                  <span>税率</span>
                </div>
                {summary.monthly.map((item) => (
                  <MonthRow key={item.month} item={item} />
                ))}
              </div>
            </div>
          </section>
        </div>
      </section>

      {showRules ? <RulesDialog onClose={() => setShowRules(false)} /> : null}
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  featured = false,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  featured?: boolean;
}) {
  return (
    <article className={featured ? "metric-card featured" : "metric-card"}>
      <div className="metric-label">
        {icon}
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
    </article>
  );
}

function MonthRow({ item }: { item: MonthlyTax }) {
  return (
    <div className="month-table month-row">
      <span>{item.month}月</span>
      <strong>{formatCurrency(item.tax)}</strong>
      <span>{formatPercent(item.burdenRatio)}</span>
      <span>{Math.round(item.rate * 100)}%</span>
    </div>
  );
}

function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="rules-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="rules-header">
          <div>
            <p className="eyebrow">居民个人工资薪金</p>
            <h2 id="rules-title">累计预扣税率规则</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="关闭税率规则">
            <X size={18} />
          </button>
        </div>

        <div className="formula-card">
          <strong>当月应预扣税额</strong>
          <span>= 累计应纳税所得额 x 预扣率 - 速算扣除数 - 累计已预扣税额</span>
        </div>

        <div className="rules-copy">
          <p>累计应纳税所得额 = 累计收入 - 累计基本减除费用 - 累计专项扣除 - 累计专项附加扣除 - 依法确定的其他扣除。</p>
          <p>本工具默认基本减除费用为每月 ¥5,000，各项扣除按你填写的每月金额累计。</p>
        </div>

        <div className="rules-table">
          <div className="rules-table-row rules-table-head">
            <span>级数</span>
            <span>累计应纳税所得额</span>
            <span>预扣率</span>
            <span>速算扣除数</span>
          </div>
          {taxBrackets.map((bracket, index) => (
            <div className="rules-table-row" key={bracket.upper}>
              <span>{index + 1}</span>
              <span>{formatRange(index, bracket.upper)}</span>
              <span>{Math.round(bracket.rate * 100)}%</span>
              <span>{formatCurrency(bracket.quickDeduction)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function formatRange(index: number, upper: number) {
  if (index === 0) {
    return `不超过 ${formatCurrency(upper)}`;
  }

  const previousUpper = taxBrackets[index - 1].upper;
  if (!Number.isFinite(upper)) {
    return `超过 ${formatCurrency(previousUpper)}`;
  }

  return `${formatCurrency(previousUpper)} 至 ${formatCurrency(upper)}`;
}
