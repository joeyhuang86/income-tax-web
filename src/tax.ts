export type Deduction = {
  id: string;
  label: string;
  value: number;
};

export type MonthlyTax = {
  month: number;
  cumulativeTaxableIncome: number;
  tax: number;
  rate: number;
  burdenRatio: number;
  afterTaxIncome: number;
};

export type TaxSummary = {
  monthly: MonthlyTax[];
  annualIncome: number;
  annualDeduction: number;
  annualTaxableIncome: number;
  totalTax: number;
  annualBurdenRatio: number;
};

const monthlyBasicDeduction = 5000;

export const taxBrackets = [
  { upper: 36000, rate: 0.03, quickDeduction: 0 },
  { upper: 144000, rate: 0.1, quickDeduction: 2520 },
  { upper: 300000, rate: 0.2, quickDeduction: 16920 },
  { upper: 420000, rate: 0.25, quickDeduction: 31920 },
  { upper: 660000, rate: 0.3, quickDeduction: 52920 },
  { upper: 960000, rate: 0.35, quickDeduction: 85920 },
  { upper: Number.POSITIVE_INFINITY, rate: 0.45, quickDeduction: 181920 },
];

export const defaultDeductions: Deduction[] = [
  { id: "pension", label: "养老保险", value: 0 },
  { id: "medical", label: "医疗保险", value: 0 },
  { id: "unemployment", label: "失业保险", value: 0 },
  { id: "housingFund", label: "住房公积金", value: 0 },
  { id: "children", label: "子女教育", value: 0 },
  { id: "babyCare", label: "婴幼儿照护", value: 0 },
  { id: "education", label: "继续教育", value: 0 },
  { id: "housingLoan", label: "房贷利息", value: 0 },
  { id: "rent", label: "住房租金", value: 0 },
  { id: "elderlyCare", label: "赡养老人", value: 0 },
  { id: "majorMedical", label: "大病医疗", value: 0 },
  { id: "other", label: "其他扣除", value: 0 },
];

export function calculateTax(monthlySalary: number, deductions: Deduction[]): TaxSummary {
  const safeSalary = Math.max(0, monthlySalary);
  const monthlyExtraDeduction = deductions.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const monthlyDeduction = monthlyBasicDeduction + monthlyExtraDeduction;

  let paidTax = 0;
  const monthly: MonthlyTax[] = [];

  for (let month = 1; month <= 12; month += 1) {
    const cumulativeIncome = safeSalary * month;
    const cumulativeDeduction = monthlyDeduction * month;
    const cumulativeTaxableIncome = Math.max(0, cumulativeIncome - cumulativeDeduction);
    const bracket = taxBrackets.find((item) => cumulativeTaxableIncome <= item.upper) ?? taxBrackets[taxBrackets.length - 1];
    const cumulativeTax = Math.max(
      0,
      cumulativeTaxableIncome * bracket.rate - bracket.quickDeduction,
    );
    const tax = Math.max(0, cumulativeTax - paidTax);

    paidTax += tax;
    monthly.push({
      month,
      cumulativeTaxableIncome,
      tax,
      rate: bracket.rate,
      burdenRatio: safeSalary > 0 ? tax / safeSalary : 0,
      afterTaxIncome: safeSalary - tax,
    });
  }

  const annualIncome = safeSalary * 12;
  const annualDeduction = monthlyDeduction * 12;

  return {
    monthly,
    annualIncome,
    annualDeduction,
    annualTaxableIncome: Math.max(0, annualIncome - annualDeduction),
    totalTax: paidTax,
    annualBurdenRatio: annualIncome > 0 ? paidTax / annualIncome : 0,
  };
}
