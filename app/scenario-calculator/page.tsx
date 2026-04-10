"use client";

import { useState, useMemo } from "react";
import AppShell from "../app-shell";
import { useDeals } from "../deals-context";
import { designSystem } from "../theme";

/* ── helpers ─────────────────────────────────────────────── */

function parseCurrency(val: string): number {
  if (!val || val === "N/A" || val === "-") return 0;
  return Number(val.replace(/[^0-9.\-]/g, "")) || 0;
}

function fmt(n: number): string {
  if (n === 0) return "US$0";
  const abs = Math.abs(n);
  const str = abs.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  return n < 0 ? `-US$${str}` : `US$${str}`;
}

function fmtPct(n: number): string {
  return `${n.toFixed(2)}%`;
}

function monthlyPayment(principal: number, annualRate: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0;
  if (annualRate <= 0) return principal / (years * 12);
  const r = annualRate / 12;
  const n = years * 12;
  return principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

function annualPayment(principal: number, annualRate: number, years: number): number {
  return monthlyPayment(principal, annualRate, years) * 12;
}

/** Balance after N years of interest accrual with NO payments (seller-finance freeze). */
function balanceAfterFreeze(principal: number, annualRate: number, freezeYears: number): number {
  if (principal <= 0 || freezeYears <= 0) return principal;
  const r = annualRate / 12;
  return principal * Math.pow(1 + r, freezeYears * 12);
}

/** Remaining balance on an amortizing loan after `yearsElapsed` years of on-time payments. */
function remainingLoanBalance(
  principal: number,
  annualRate: number,
  totalYears: number,
  yearsElapsed: number
): number {
  if (principal <= 0 || totalYears <= 0) return 0;
  if (yearsElapsed >= totalYears) return 0;
  if (yearsElapsed <= 0) return principal;
  if (annualRate <= 0) return principal * (1 - yearsElapsed / totalYears);
  const r = annualRate / 12;
  const n = totalYears * 12;
  const m = yearsElapsed * 12;
  return principal * (Math.pow(1 + r, n) - Math.pow(1 + r, m)) / (Math.pow(1 + r, n) - 1);
}

/* ── theme ───────────────────────────────────────────────── */

function scTheme(dark: boolean) {
  return {
    card: dark ? "bg-gray-900/50 border-gray-800/60 backdrop-blur-sm" : "bg-white border-slate-200/80 shadow-sm",
    label: dark ? "text-slate-500 text-xs" : "text-slate-500 text-xs",
    value: dark ? "text-slate-200 text-sm" : "text-slate-800 text-sm",
    valueBold: dark ? "text-white text-sm font-bold" : "text-slate-900 text-sm font-bold",
    editable: dark
      ? "bg-amber-950/30 border-amber-800/40 text-amber-100 focus:ring-amber-500/30 focus:border-amber-600/60"
      : "bg-amber-50 border-amber-200 text-amber-900 focus:ring-amber-400/40 focus:border-amber-400",
    tableHead: dark
      ? "bg-gray-800/40 text-slate-400 border-b border-gray-800/60"
      : "bg-slate-50/80 text-slate-500 border-b border-slate-200",
    divider: dark ? "border-gray-800/50" : "border-slate-200/80",
    highlight: dark
      ? "bg-gradient-to-r from-emerald-900/40 via-teal-900/30 to-emerald-900/40 text-emerald-100"
      : "bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 text-emerald-900",
    highlightText: "font-bold text-sm",
    warning: dark ? "text-amber-400" : "text-amber-600",
    negative: dark ? "text-rose-400" : "text-rose-600",
    positive: dark ? "text-emerald-400" : "text-emerald-600",
    note: dark ? "text-slate-600 text-xs italic" : "text-slate-400 text-xs italic",
    purpleBar: dark ? "bg-emerald-900/30 text-emerald-300" : "bg-emerald-50 text-emerald-900",
    sectionDivider: dark ? "border-gray-700/60" : "border-slate-300",
  };
}

/* ── types ────────────────────────────────────────────────── */

type ScenarioInputs = {
  companyValuation: string;
  cashFlow: string;
  sbaGuaranteePct: string;
  sbaGuaranteeFlatFee: string;
  workingCapital: string;
  buyerStockPurchasePct: string;
  sellerRetainedPct: string;
  sellerFinancingPct: string;
  sellerFinancingRate: string;
  sellerFinancingTerm: string;
  investorFundPct: string;
  investorInterestRate: string;
  investorTerm: string;
  sbaInterestRate: string;
  sbaTerm: string;
  // Seller revenue adjustments
  operationalExpenses: string;
  equityDistributions: string;
  // Exit assumptions
  exitYears: string;
  exitMultiple: string;
  exitBrokerFeePct: string;
  exitSharePct: string;
};

const DEFAULT_SCENARIO: ScenarioInputs = {
  companyValuation: "2,500,000",
  cashFlow: "887,681",
  sbaGuaranteePct: "2.75",
  sbaGuaranteeFlatFee: "15000",
  workingCapital: "75,000",
  buyerStockPurchasePct: "100",
  sellerRetainedPct: "15",
  sellerFinancingPct: "0",
  sellerFinancingRate: "5.0",
  sellerFinancingTerm: "10",
  investorFundPct: "10",
  investorInterestRate: "15",
  investorTerm: "5",
  sbaInterestRate: "10.75",
  sbaTerm: "10",
  operationalExpenses: "125,000",
  equityDistributions: "",
  exitYears: "3",
  exitMultiple: "6",
  exitBrokerFeePct: "0",
  exitSharePct: "85",
};

const DEFAULT_SCENARIO_2: ScenarioInputs = {
  companyValuation: "2,825,000",
  cashFlow: "956,000",
  sbaGuaranteePct: "2.75",
  sbaGuaranteeFlatFee: "15000",
  workingCapital: "350,000",
  buyerStockPurchasePct: "100",
  sellerRetainedPct: "0",
  sellerFinancingPct: "10",
  sellerFinancingRate: "7.0",
  sellerFinancingTerm: "10",
  investorFundPct: "0",
  investorInterestRate: "15",
  investorTerm: "5",
  sbaInterestRate: "10.75",
  sbaTerm: "10",
  operationalExpenses: "0",
  equityDistributions: "",
  exitYears: "3",
  exitMultiple: "6",
  exitBrokerFeePct: "10",
  exitSharePct: "100",
};

/* ── calculations ────────────────────────────────────────── */

function calcScenario(s: ScenarioInputs) {
  const valuation = parseCurrency(s.companyValuation);
  const cashFlow = parseCurrency(s.cashFlow);
  const salesMultiple = cashFlow > 0 ? valuation / cashFlow : 0;

  const sbaGuaranteePct = Number(s.sbaGuaranteePct) / 100;
  const sbaGuaranteeFlatFee = parseCurrency(s.sbaGuaranteeFlatFee);
  const sbaGuaranteeCosts = valuation * sbaGuaranteePct + sbaGuaranteeFlatFee;
  const workingCapital = parseCurrency(s.workingCapital);

  const buyerStockPct = Number(s.buyerStockPurchasePct) / 100;
  const sellerRetainedPct = Number(s.sellerRetainedPct) / 100;
  const buyerPurchasePrice = valuation * buyerStockPct + workingCapital;

  // Financing splits
  const sellerFinancingPct = Number(s.sellerFinancingPct) / 100;
  const sellerFinancing = buyerPurchasePrice * sellerFinancingPct;
  const sellerFinancingRate = Number(s.sellerFinancingRate) / 100;
  const sellerFinancingTerm = Number(s.sellerFinancingTerm);

  const investorFundPct = Number(s.investorFundPct) / 100;
  const investorFund = buyerPurchasePrice * investorFundPct;
  const investorInterestRate = Number(s.investorInterestRate) / 100;
  const investorTerm = Number(s.investorTerm);

  const sbaLoan = buyerPurchasePrice - sellerFinancing - investorFund;
  const sbaInterestRate = Number(s.sbaInterestRate) / 100;
  const sbaTerm = Number(s.sbaTerm);

  // Payment calculations — Years 1-2 (seller finance frozen) vs Years 3+
  // Seller finance is frozen for 2 years: no payments made, interest accrues on the
  // principal, and at Year 3 the grown balance is re-amortized over the remaining term.
  const SF_FREEZE_YEARS = 2;
  const sfBalanceAfterFreeze = balanceAfterFreeze(sellerFinancing, sellerFinancingRate, SF_FREEZE_YEARS);
  const sfRemainingTerm = Math.max(sellerFinancingTerm - SF_FREEZE_YEARS, 0);
  const sfAnnualPaymentYr3 = annualPayment(sfBalanceAfterFreeze, sellerFinancingRate, sfRemainingTerm);

  const sbaAnnualPayment = annualPayment(sbaLoan, sbaInterestRate, sbaTerm);
  const investorAnnualPayment = annualPayment(investorFund, investorInterestRate, investorTerm);

  // Years 1-2: seller finance frozen (0 payments), SBA + investor active
  const sfPaymentYr12 = 0;
  const sbaPaymentYr12 = sbaAnnualPayment;
  const investorPaymentYr12 = investorAnnualPayment;
  const totalDebtServiceYr12 = sfPaymentYr12 + sbaPaymentYr12 + investorPaymentYr12;
  const netCashFlowAfterDebtYr12 = cashFlow - totalDebtServiceYr12;

  // Years 3+: seller finance re-amortized after 2yr accrual, all payments active
  const sfPaymentYr3 = sfAnnualPaymentYr3;
  const sbaPaymentYr3 = sbaAnnualPayment;
  const investorPaymentYr3 = investorAnnualPayment;
  const totalDebtServiceYr3 = sfPaymentYr3 + sbaPaymentYr3 + investorPaymentYr3;
  const netCashFlowAfterDebtYr3 = cashFlow - totalDebtServiceYr3;

  // Seller cash in (annual cash received by seller — NOT top-line business revenue)
  const operationalExpenses = parseCurrency(s.operationalExpenses);
  const equityDistributions = parseCurrency(s.equityDistributions);

  const sellerCashInYr12 = operationalExpenses + equityDistributions + sfPaymentYr12;
  const sellerCashInYr3 = operationalExpenses + equityDistributions + sfPaymentYr3;

  // Operating cash flow
  const operatingCashFlowYr12 = netCashFlowAfterDebtYr12;
  const operatingCashFlowYr3 = netCashFlowAfterDebtYr3;

  // Profit projections (sums, not averages)
  const fiveYearNetProfits = operatingCashFlowYr12 * 2 + operatingCashFlowYr3 * 3;
  const tenYearNetProfits = operatingCashFlowYr12 * 2 + operatingCashFlowYr3 * 8;

  // Exit calculations — use true amortization for remaining debt
  const exitYears = Number(s.exitYears);
  const exitMultiple = Number(s.exitMultiple);
  const exitBrokerFeePct = Number(s.exitBrokerFeePct) / 100;
  const exitSharePct = Number(s.exitSharePct) / 100;

  // Remaining balances at exit based on each loan's actual amortization schedule.
  // SBA + investor start paying from Year 1. Seller finance starts paying from Year 3
  // (after the freeze), so it has only `exitYears - freeze` years of elapsed payments,
  // amortizing the post-freeze balance over the remaining term.
  const sbaRemainingAtExit = remainingLoanBalance(sbaLoan, sbaInterestRate, sbaTerm, exitYears);
  const investorRemainingAtExit = remainingLoanBalance(investorFund, investorInterestRate, investorTerm, exitYears);
  const sfYearsPaidAtExit = Math.max(exitYears - SF_FREEZE_YEARS, 0);
  const sfRemainingAtExit = exitYears <= SF_FREEZE_YEARS
    ? sfBalanceAfterFreeze
    : remainingLoanBalance(sfBalanceAfterFreeze, sellerFinancingRate, sfRemainingTerm, sfYearsPaidAtExit);
  const remainingDebt = sbaRemainingAtExit + investorRemainingAtExit + sfRemainingAtExit;

  const exitValuation = cashFlow * exitMultiple;
  const brokerFee = exitValuation * exitBrokerFeePct;
  const buyerExitProfitNoGrowth = (exitValuation - remainingDebt - brokerFee) * exitSharePct;

  const cashFlowDuringExit = operatingCashFlowYr12 * Math.min(exitYears, 2) +
    operatingCashFlowYr3 * Math.max(0, exitYears - 2);
  const buyerExitProfitWithCashflow = buyerExitProfitNoGrowth + cashFlowDuringExit;

  // Cash to seller — at closing + SF payments over the post-freeze term
  const cashToSellerAtClosing = valuation * buyerStockPct;
  const cashFromSellerFinancing = sellerFinancing > 0
    ? sfPaymentYr12 * SF_FREEZE_YEARS + sfPaymentYr3 * sfRemainingTerm
    : 0;
  const totalCashToSeller = cashToSellerAtClosing + cashFromSellerFinancing;

  return {
    valuation, cashFlow, salesMultiple,
    sbaGuaranteeCosts, workingCapital,
    buyerStockPct, sellerRetainedPct, buyerPurchasePrice,
    sellerFinancing, sellerFinancingPct, sellerFinancingRate, sellerFinancingTerm,
    investorFund, investorFundPct, investorInterestRate, investorTerm,
    sbaLoan, sbaInterestRate, sbaTerm,
    sfPaymentYr12, sbaPaymentYr12, investorPaymentYr12, totalDebtServiceYr12, netCashFlowAfterDebtYr12,
    sfPaymentYr3, sbaPaymentYr3, investorPaymentYr3, totalDebtServiceYr3, netCashFlowAfterDebtYr3,
    operationalExpenses, equityDistributions,
    sellerCashInYr12, sellerCashInYr3,
    operatingCashFlowYr12, operatingCashFlowYr3,
    fiveYearNetProfits, tenYearNetProfits,
    remainingDebt, exitValuation, brokerFee,
    buyerExitProfitNoGrowth, buyerExitProfitWithCashflow,
    cashToSellerAtClosing, cashFromSellerFinancing, totalCashToSeller,
  };
}

/* ── component ───────────────────────────────────────────── */

export default function ScenarioCalculatorPage() {
  const { dark } = useDeals();
  const [s1, setS1] = useState<ScenarioInputs>(DEFAULT_SCENARIO);
  const [s2, setS2] = useState<ScenarioInputs>(DEFAULT_SCENARIO_2);
  const t = scTheme(dark);
  const ds = designSystem(dark);

  const calc1 = useMemo(() => calcScenario(s1), [s1]);
  const calc2 = useMemo(() => calcScenario(s2), [s2]);

  const EditableInput = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full text-xs text-right px-2 py-1 rounded border outline-none focus:ring-1 ${t.editable}`}
    />
  );

  function ScenarioColumn({
    label,
    inputs,
    setInputs,
    calc,
  }: {
    label: string;
    inputs: ScenarioInputs;
    setInputs: React.Dispatch<React.SetStateAction<ScenarioInputs>>;
    calc: ReturnType<typeof calcScenario>;
  }) {
    const upd = (key: keyof ScenarioInputs, val: string) =>
      setInputs((prev) => ({ ...prev, [key]: val }));

    return (
      <div className="space-y-4 flex-1 min-w-[420px]">
        <div className="flex items-center gap-2">
          <div className={`w-1 h-6 rounded-full ${ds.tabIndicator}`} />
          <h2 className={`text-xl font-bold tracking-tight ${ds.heading}`}>{label}</h2>
        </div>

        {/* Main inputs table */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <tbody>
              {([
                ["Company Valuation", "companyValuation", fmt(calc.valuation), true],
                ["Cash Flow", "cashFlow", fmt(calc.cashFlow), true],
                ["Sales Multiple", null, calc.salesMultiple.toFixed(2), false],
                ["SBA Guarantee + Closing Costs", null, fmt(Math.round(calc.sbaGuaranteeCosts)), false,
                  `${inputs.sbaGuaranteePct}% + ${fmt(parseCurrency(inputs.sbaGuaranteeFlatFee))} ... NOT IN THE LOAN CALCULATIONS`],
                ["Working Capital", "workingCapital", fmt(calc.workingCapital), true],
                ["Buyer Stock Purchase %", "buyerStockPurchasePct", fmtPct(calc.buyerStockPct * 100), true],
                ["Seller or Investor Retained %", "sellerRetainedPct", fmtPct(calc.sellerRetainedPct * 100), true],
                ["Buyer Purchase Price / Total Loan Amt", null, fmt(Math.round(calc.buyerPurchasePrice)), false],
              ] as [string, keyof ScenarioInputs | null, string, boolean, string?][]).map(([rowLabel, key, display, editable, note]) => (
                <tr key={rowLabel} className={`border-t ${t.divider}`}>
                  <td className={`px-3 py-2 font-semibold ${t.value} w-56`}>{rowLabel}</td>
                  <td className="px-3 py-2 w-32">
                    {editable && key ? (
                      <EditableInput value={inputs[key]} onChange={(v) => upd(key, v)} />
                    ) : (
                      <span className={t.valueBold}>{display}</span>
                    )}
                  </td>
                  <td className={`px-3 py-1 ${t.note}`}>{note ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Seller Financing */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <tbody>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value} w-56`}>Seller Financing</td>
                <td className={`px-3 py-2 ${t.valueBold} w-32`}>{fmt(Math.round(calc.sellerFinancing))}</td>
                <td className={t.note}>{fmtPct(calc.sellerFinancingPct * 100)}</td>
              </tr>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Seller Financing Rate</td>
                <td className="px-3 py-2"><EditableInput value={inputs.sellerFinancingRate} onChange={(v) => upd("sellerFinancingRate", v)} /></td>
                <td />
              </tr>
              <tr>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Seller Financing Term</td>
                <td className="px-3 py-2"><EditableInput value={inputs.sellerFinancingTerm} onChange={(v) => upd("sellerFinancingTerm", v)} /></td>
                <td className={t.note}>2 year freeze</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Investor Fund */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <tbody>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value} w-56`}>Investor Fund</td>
                <td className={`px-3 py-2 ${t.valueBold} w-32`}>{fmt(Math.round(calc.investorFund))}</td>
                <td className={t.note}>{fmtPct(calc.investorFundPct * 100)}</td>
              </tr>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Investor Interest Rate</td>
                <td className="px-3 py-2"><EditableInput value={inputs.investorInterestRate} onChange={(v) => upd("investorInterestRate", v)} /></td>
                <td />
              </tr>
              <tr>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Investor Term</td>
                <td className="px-3 py-2"><EditableInput value={inputs.investorTerm} onChange={(v) => upd("investorTerm", v)} /></td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        {/* SBA Loan */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <tbody>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value} w-56`}>SBA Loan</td>
                <td className={`px-3 py-2 ${t.valueBold} w-32`}>{fmt(Math.round(calc.sbaLoan))}</td>
                <td />
              </tr>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>SBA Interest Rate</td>
                <td className="px-3 py-2"><EditableInput value={inputs.sbaInterestRate} onChange={(v) => upd("sbaInterestRate", v)} /></td>
                <td />
              </tr>
              <tr>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>SBA Term</td>
                <td className="px-3 py-2"><EditableInput value={inputs.sbaTerm} onChange={(v) => upd("sbaTerm", v)} /></td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Payment Breakdown */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <thead>
              <tr className={t.tableHead}>
                <th className="px-3 py-2 text-left w-56" />
                <th className="px-3 py-2 text-right">Annual - Years 1-2</th>
                <th className="px-3 py-2 text-right">Annual - Years 3+</th>
              </tr>
            </thead>
            <tbody>
              {([
                ["Seller Finance Payments", calc.sfPaymentYr12, calc.sfPaymentYr3],
                ["SBA Loan Payments", calc.sbaPaymentYr12, calc.sbaPaymentYr3],
                ["Investor Payments", calc.investorPaymentYr12, calc.investorPaymentYr3],
                ["Total Payments (Debt Service)", calc.totalDebtServiceYr12, calc.totalDebtServiceYr3],
              ] as [string, number, number][]).map(([rowLabel, yr12, yr3], i) => (
                <tr key={rowLabel} className={`border-t ${t.divider}`}>
                  <td className={`px-3 py-2 font-semibold ${t.value}`}>{rowLabel}</td>
                  <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(yr12))}</td>
                  <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(yr3))}</td>
                </tr>
              ))}
              <tr className={`border-t-2 ${t.sectionDivider}`}>
                <td className={`px-3 py-2 font-bold ${ds.heading}`}>Net Cash Flow - After Debt Payments</td>
                <td className={`px-3 py-2 text-right font-bold ${calc.netCashFlowAfterDebtYr12 >= 0 ? t.positive : t.value}`}>
                  {fmt(Math.round(calc.netCashFlowAfterDebtYr12))}
                </td>
                <td className={`px-3 py-2 text-right font-bold ${calc.netCashFlowAfterDebtYr3 >= 0 ? t.positive : t.value}`}>
                  {fmt(Math.round(calc.netCashFlowAfterDebtYr3))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Seller Cash In */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <thead>
              <tr className={t.tableHead}>
                <th className="px-3 py-2 text-left w-56" />
                <th className="px-3 py-2 text-right">Years 1 - 2</th>
                <th className="px-3 py-2 text-right">Years 3+ ...</th>
              </tr>
            </thead>
            <tbody>
              <tr className={`border-t ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Operational Expenses (increases)</td>
                <td className="px-3 py-2 text-right"><EditableInput value={inputs.operationalExpenses} onChange={(v) => upd("operationalExpenses", v)} /></td>
                <td className="px-3 py-2 text-right"><EditableInput value={inputs.operationalExpenses} onChange={(v) => upd("operationalExpenses", v)} /></td>
              </tr>
              <tr className={`border-t ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Equity Distributions (est)</td>
                <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(calc.equityDistributions))}</td>
                <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(calc.equityDistributions))}</td>
              </tr>
              <tr className={`border-t ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Seller Financing Payments</td>
                <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(calc.sfPaymentYr12))}</td>
                <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(calc.sfPaymentYr3))}</td>
              </tr>
              <tr className={`border-t-2 ${t.sectionDivider}`}>
                <td className={`px-3 py-2 font-bold ${t.value}`}>Annual Cash to Seller(s) (est)</td>
                <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(calc.sellerCashInYr12))}</td>
                <td className={`px-3 py-2 text-right ${t.valueBold}`}>{fmt(Math.round(calc.sellerCashInYr3))}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Operating Cash Flow */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <thead>
              <tr className={t.tableHead}>
                <th className="px-3 py-2 text-left w-56" />
                <th className="px-3 py-2 text-right">Years 1 - 2</th>
                <th className="px-3 py-2 text-right">Years 3+ ...</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={`px-3 py-2 font-bold ${ds.heading}`}>Operating Cash Flow</td>
                <td className={`px-3 py-2 text-right font-bold ${calc.operatingCashFlowYr12 >= 0 ? t.positive : t.negative}`}>
                  {fmt(Math.round(calc.operatingCashFlowYr12))}
                </td>
                <td className={`px-3 py-2 text-right font-bold ${calc.operatingCashFlowYr3 >= 0 ? t.positive : t.negative}`}>
                  {fmt(Math.round(calc.operatingCashFlowYr3))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Profit Projections */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <tbody>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-bold ${t.value} w-56`}>5 Years of Net Profits</td>
                <td className={`px-3 py-2 ${t.valueBold}`}>{fmt(Math.round(calc.fiveYearNetProfits))}</td>
              </tr>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-bold ${t.value}`}>10 Years of Net Profits</td>
                <td className={`px-3 py-2 ${t.valueBold}`}>{fmt(Math.round(calc.tenYearNetProfits))}</td>
              </tr>
              <tr className={t.highlight}>
                <td className={`px-3 py-2 ${t.highlightText}`}>BUYER EXIT PROFIT &mdash; NO GROWTH</td>
                <td className={`px-3 py-2 text-right ${t.highlightText}`}>{fmt(Math.round(calc.buyerExitProfitNoGrowth))}</td>
              </tr>
              <tr className={t.highlight}>
                <td className={`px-3 py-2 ${t.highlightText}`}>BUYER EXIT PROFIT + 3 YR CASHFLOW</td>
                <td className={`px-3 py-2 text-right ${t.highlightText}`}>{fmt(Math.round(calc.buyerExitProfitWithCashflow))}</td>
              </tr>
            </tbody>
          </table>
          <p className={`px-3 py-1 ${t.note}`}>
            {inputs.exitYears} Years, debt amortized to {fmt(Math.round(calc.remainingDebt))} remaining, {inputs.exitMultiple}x multiple on cashflow
            {Number(inputs.exitBrokerFeePct) > 0 ? `, ${inputs.exitBrokerFeePct}% broker fee` : ""}
            , {inputs.exitSharePct}% share
          </p>
        </div>

        {/* Cash to Seller */}
        <div className={`border rounded-lg overflow-hidden ${t.card}`}>
          <table className="w-full text-xs">
            <tbody>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value} w-56`}>Cash to Seller(s) at Closing</td>
                <td className={`px-3 py-2 ${t.valueBold}`}>{fmt(Math.round(calc.cashToSellerAtClosing))}</td>
              </tr>
              <tr className={`border-b ${t.divider}`}>
                <td className={`px-3 py-2 font-semibold ${t.value}`}>Cash to Seller(s) from Seller Financing</td>
                <td className={`px-3 py-2 ${t.valueBold}`}>{fmt(Math.round(calc.cashFromSellerFinancing))}</td>
              </tr>
              <tr>
                <td className={`px-3 py-2 font-bold ${t.value}`}>Total Cash to Seller(s)</td>
                <td className={`px-3 py-2 ${t.valueBold}`}>{fmt(Math.round(calc.totalCashToSeller))}</td>
              </tr>
            </tbody>
          </table>
          {calc.cashFromSellerFinancing > 0 && (
            <p className={`px-3 py-1 ${t.note}`}>over a {inputs.sellerFinancingTerm} year period</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto py-6 px-6 space-y-6">

          {/* Hero header card */}
          <div className={`rounded-2xl border overflow-hidden ${ds.card}`}>
            <div className={`h-1 ${ds.tabIndicator}`} />
            <div className="px-6 py-5 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] uppercase tracking-wider font-semibold ${ds.accent}`}>Scenario Calculator</p>
                <h1 className={`text-2xl font-bold tracking-tight mt-1 ${ds.heading}`}>Side-by-side Comparison</h1>
              </div>
            </div>
            <div className={`flex items-start gap-2 text-xs rounded-none px-6 py-3 border-t ${ds.divider} ${dark ? "bg-amber-950/20" : "bg-amber-50/70"}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 mt-0.5 ${t.warning}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className={`italic ${t.warning}`}>
                <strong className="font-semibold not-italic">Note:</strong> Edit only the amber-highlighted fields to avoid breaking formulas in other cells.
              </p>
            </div>
          </div>

          {/* Side by side scenarios */}
          <div className="flex gap-8 overflow-x-auto">
            <ScenarioColumn label="Scenario 1" inputs={s1} setInputs={setS1} calc={calc1} />
            <ScenarioColumn label="Scenario 2" inputs={s2} setInputs={setS2} calc={calc2} />
          </div>

          {/* Notes */}
          <div className="pt-4">
            <h3 className={`text-[11px] font-semibold uppercase tracking-wider mb-2 ${ds.cardHeaderText}`}>Notes</h3>
            <div className={`border rounded-2xl h-32 ${ds.card}`} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
