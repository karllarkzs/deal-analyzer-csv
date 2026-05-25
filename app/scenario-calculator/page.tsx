"use client";

import { useState, useMemo, ReactNode } from "react";
import AppShell from "../app-shell";
import { useDeals } from "../deals-context";
import { designSystem, DesignSystem } from "../theme";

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

function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${n < 0 ? "-" : ""}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${n < 0 ? "-" : ""}$${(abs / 1_000).toFixed(0)}k`;
  return fmt(n);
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

function balanceAfterFreeze(principal: number, annualRate: number, freezeYears: number): number {
  if (principal <= 0 || freezeYears <= 0) return principal;
  const r = annualRate / 12;
  return principal * Math.pow(1 + r, freezeYears * 12);
}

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
  operationalExpenses: string;
  equityDistributions: string;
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

  const SF_FREEZE_YEARS = 2;
  const sfBalanceAfterFreeze = balanceAfterFreeze(sellerFinancing, sellerFinancingRate, SF_FREEZE_YEARS);
  const sfRemainingTerm = Math.max(sellerFinancingTerm - SF_FREEZE_YEARS, 0);
  const sfAnnualPaymentYr3 = annualPayment(sfBalanceAfterFreeze, sellerFinancingRate, sfRemainingTerm);

  const sbaAnnualPayment = annualPayment(sbaLoan, sbaInterestRate, sbaTerm);
  const investorAnnualPayment = annualPayment(investorFund, investorInterestRate, investorTerm);

  const sfPaymentYr12 = 0;
  const sbaPaymentYr12 = sbaAnnualPayment;
  const investorPaymentYr12 = investorAnnualPayment;
  const totalDebtServiceYr12 = sfPaymentYr12 + sbaPaymentYr12 + investorPaymentYr12;
  const netCashFlowAfterDebtYr12 = cashFlow - totalDebtServiceYr12;

  const sfPaymentYr3 = sfAnnualPaymentYr3;
  const sbaPaymentYr3 = sbaAnnualPayment;
  const investorPaymentYr3 = investorAnnualPayment;
  const totalDebtServiceYr3 = sfPaymentYr3 + sbaPaymentYr3 + investorPaymentYr3;
  const netCashFlowAfterDebtYr3 = cashFlow - totalDebtServiceYr3;

  const operationalExpenses = parseCurrency(s.operationalExpenses);
  const equityDistributions = parseCurrency(s.equityDistributions);

  const sellerCashInYr12 = operationalExpenses + equityDistributions + sfPaymentYr12;
  const sellerCashInYr3 = operationalExpenses + equityDistributions + sfPaymentYr3;

  const operatingCashFlowYr12 = netCashFlowAfterDebtYr12;
  const operatingCashFlowYr3 = netCashFlowAfterDebtYr3;

  const fiveYearNetProfits = operatingCashFlowYr12 * 2 + operatingCashFlowYr3 * 3;
  const tenYearNetProfits = operatingCashFlowYr12 * 2 + operatingCashFlowYr3 * 8;

  const exitYears = Number(s.exitYears);
  const exitMultiple = Number(s.exitMultiple);
  const exitBrokerFeePct = Number(s.exitBrokerFeePct) / 100;
  const exitSharePct = Number(s.exitSharePct) / 100;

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

type Calc = ReturnType<typeof calcScenario>;

/* ── component ───────────────────────────────────────────── */

export default function ScenarioCalculatorPage() {
  const { dark } = useDeals();
  const [s1, setS1] = useState<ScenarioInputs>(DEFAULT_SCENARIO);
  const [s2, setS2] = useState<ScenarioInputs>(DEFAULT_SCENARIO_2);
  const ds = designSystem(dark);

  const calc1 = useMemo(() => calcScenario(s1), [s1]);
  const calc2 = useMemo(() => calcScenario(s2), [s2]);

  return (
    <AppShell>
      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto py-6 px-6 space-y-5">
          {/* Hero */}
          <div className={`rounded-2xl border overflow-hidden ${ds.card}`}>
            <div className={`h-1 ${ds.tabIndicator}`} />
            <div className="px-6 py-5">
              <p className={`text-[10px] uppercase tracking-wider font-semibold ${ds.accent}`}>Scenario Calculator</p>
              <h1 className={`text-2xl font-bold tracking-tight mt-1 ${ds.heading}`}>Side-by-side Comparison</h1>
              <p className={`text-sm mt-1 ${ds.headerSubtle}`}>
                Adjust two financing scenarios and compare outcomes. All numbers update live.
              </p>
            </div>
          </div>

          {/* Side-by-side panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ScenarioPanel
              label="Scenario 1"
              inputs={s1}
              setInputs={setS1}
              calc={calc1}
              ds={ds}
              dark={dark}
            />
            <ScenarioPanel
              label="Scenario 2"
              inputs={s2}
              setInputs={setS2}
              calc={calc2}
              ds={ds}
              dark={dark}
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/* ── scenario panel ──────────────────────────────────────── */

type ScenarioPanelProps = {
  label: string;
  inputs: ScenarioInputs;
  setInputs: React.Dispatch<React.SetStateAction<ScenarioInputs>>;
  calc: Calc;
  ds: DesignSystem;
  dark: boolean;
};

function ScenarioPanel({ label, inputs, setInputs, calc, ds, dark }: ScenarioPanelProps) {
  const upd = (key: keyof ScenarioInputs, val: string) =>
    setInputs((prev) => ({ ...prev, [key]: val }));

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center gap-2">
        <div className={`w-1 h-6 rounded-full ${ds.tabIndicator}`} />
        <h2 className={`text-lg font-bold tracking-tight ${ds.heading}`}>{label}</h2>
      </div>

      {/* OUTCOME — emerald highlighted */}
      <div className={`rounded-2xl border overflow-hidden ${dark ? "bg-gradient-to-br from-emerald-950/30 via-teal-950/20 to-emerald-950/30 border-emerald-800/40" : "bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-50 border-emerald-200"}`}>
        <div className={`px-5 py-2.5 flex items-center gap-2 border-b ${dark ? "border-emerald-800/40" : "border-emerald-200"}`}>
          <svg className={`w-4 h-4 ${dark ? "text-emerald-300" : "text-emerald-600"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
          <h3 className={`text-[11px] font-semibold uppercase tracking-wider ${dark ? "text-emerald-200" : "text-emerald-900"}`}>Outcome</h3>
        </div>
        <div className="grid grid-cols-2 gap-px">
          <OutcomeCell ds={ds} dark={dark}
            label="Buyer Exit Profit"
            sub="no growth assumed"
            value={fmtCompact(Math.round(calc.buyerExitProfitNoGrowth))}
            tone="primary"
          />
          <OutcomeCell ds={ds} dark={dark}
            label="Exit + Cashflow"
            sub={`${inputs.exitYears}yr cash flow added`}
            value={fmtCompact(Math.round(calc.buyerExitProfitWithCashflow))}
            tone="primary"
          />
          <OutcomeCell ds={ds} dark={dark}
            label="Net Cash Flow Yr 1-2"
            sub="seller finance frozen"
            value={fmtCompact(Math.round(calc.netCashFlowAfterDebtYr12))}
            tone={calc.netCashFlowAfterDebtYr12 >= 0 ? "positive" : "negative"}
          />
          <OutcomeCell ds={ds} dark={dark}
            label="Net Cash Flow Yr 3+"
            sub="all loans active"
            value={fmtCompact(Math.round(calc.netCashFlowAfterDebtYr3))}
            tone={calc.netCashFlowAfterDebtYr3 >= 0 ? "positive" : "negative"}
          />
        </div>
      </div>

      {/* Deal Terms */}
      <Card ds={ds} title="Deal Terms">
        <Grid>
          <FieldText ds={ds} label="Company Valuation" value={inputs.companyValuation} onChange={(v) => upd("companyValuation", v)} prefix="$" />
          <FieldText ds={ds} label="Cash Flow" value={inputs.cashFlow} onChange={(v) => upd("cashFlow", v)} prefix="$" />
          <FieldStatic ds={ds} label="Sales Multiple" value={`${calc.salesMultiple.toFixed(2)}x`} />
          <FieldText ds={ds} label="Working Capital" value={inputs.workingCapital} onChange={(v) => upd("workingCapital", v)} prefix="$" />
          <FieldText ds={ds} label="Buyer Stock %" value={inputs.buyerStockPurchasePct} onChange={(v) => upd("buyerStockPurchasePct", v)} suffix="%" />
          <FieldText ds={ds} label="Seller Retained %" value={inputs.sellerRetainedPct} onChange={(v) => upd("sellerRetainedPct", v)} suffix="%" />
        </Grid>
        <Divider ds={ds} />
        <Grid cols={2}>
          <Mini ds={ds} label="Buyer Purchase / Total Loan" value={fmtCompact(Math.round(calc.buyerPurchasePrice))} emphasis />
          <Mini ds={ds} label="SBA Guarantee + Closing" value={fmtCompact(Math.round(calc.sbaGuaranteeCosts))} sub={`${inputs.sbaGuaranteePct}% + ${fmtCompact(parseCurrency(inputs.sbaGuaranteeFlatFee))} (not in loan)`} />
        </Grid>
      </Card>

      {/* Financing — three sources */}
      <Card ds={ds} title="Financing Mix">
        <div className="space-y-3">
          <FinancingRow ds={ds} title="Seller Financing" amount={calc.sellerFinancing}
            pctLabel={`${(calc.sellerFinancingPct * 100).toFixed(0)}%`}
            note="2 year payment freeze"
            rate={inputs.sellerFinancingRate}
            term={inputs.sellerFinancingTerm}
            pct={inputs.sellerFinancingPct}
            onRate={(v) => upd("sellerFinancingRate", v)}
            onTerm={(v) => upd("sellerFinancingTerm", v)}
            onPct={(v) => upd("sellerFinancingPct", v)}
          />
          <FinancingRow ds={ds} title="Investor Fund" amount={calc.investorFund}
            pctLabel={`${(calc.investorFundPct * 100).toFixed(0)}%`}
            rate={inputs.investorInterestRate}
            term={inputs.investorTerm}
            pct={inputs.investorFundPct}
            onRate={(v) => upd("investorInterestRate", v)}
            onTerm={(v) => upd("investorTerm", v)}
            onPct={(v) => upd("investorFundPct", v)}
          />
          <FinancingRow ds={ds} title="SBA Loan" amount={calc.sbaLoan}
            pctLabel="balance"
            rate={inputs.sbaInterestRate}
            term={inputs.sbaTerm}
            onRate={(v) => upd("sbaInterestRate", v)}
            onTerm={(v) => upd("sbaTerm", v)}
          />
        </div>
      </Card>

      {/* Annual Payments */}
      <Card ds={ds} title="Annual Payments">
        <div className={`grid grid-cols-3 gap-2 pb-2 mb-2 border-b text-[10px] uppercase tracking-wider font-semibold ${ds.label} ${ds.divider}`}>
          <div />
          <div className="text-right">Yr 1-2</div>
          <div className="text-right">Yr 3+</div>
        </div>
        <div className="space-y-2 text-xs">
          <PaymentRow ds={ds} label="Seller Finance" yr12={calc.sfPaymentYr12} yr3={calc.sfPaymentYr3} />
          <PaymentRow ds={ds} label="SBA Loan" yr12={calc.sbaPaymentYr12} yr3={calc.sbaPaymentYr3} />
          <PaymentRow ds={ds} label="Investor" yr12={calc.investorPaymentYr12} yr3={calc.investorPaymentYr3} />
        </div>
        <Divider ds={ds} strong />
        <PaymentRow ds={ds} label="Total Debt Service" yr12={calc.totalDebtServiceYr12} yr3={calc.totalDebtServiceYr3} emphasis />
        <PaymentRow ds={ds} label="Net Cash Flow" yr12={calc.netCashFlowAfterDebtYr12} yr3={calc.netCashFlowAfterDebtYr3} emphasis tone="auto" />
      </Card>

      {/* Seller Cash In */}
      <Card ds={ds} title="Annual Cash to Seller(s)">
        <Grid cols={2}>
          <FieldText ds={ds} label="Operational Expenses" value={inputs.operationalExpenses} onChange={(v) => upd("operationalExpenses", v)} prefix="$" />
          <FieldText ds={ds} label="Equity Distributions" value={inputs.equityDistributions} onChange={(v) => upd("equityDistributions", v)} prefix="$" placeholder="0" />
        </Grid>
        <Divider ds={ds} />
        <div className={`grid grid-cols-3 gap-2 mb-2 text-[10px] uppercase tracking-wider font-semibold ${ds.label}`}>
          <div />
          <div className="text-right">Yr 1-2</div>
          <div className="text-right">Yr 3+</div>
        </div>
        <PaymentRow ds={ds} label="Seller Cash In (annual)" yr12={calc.sellerCashInYr12} yr3={calc.sellerCashInYr3} emphasis />
      </Card>

      {/* Profit Projections */}
      <Card ds={ds} title="Profit Projections">
        <Grid cols={2}>
          <Mini ds={ds} label="5yr Net Profits" value={fmtCompact(Math.round(calc.fiveYearNetProfits))} />
          <Mini ds={ds} label="10yr Net Profits" value={fmtCompact(Math.round(calc.tenYearNetProfits))} />
        </Grid>
      </Card>

      {/* Exit Assumptions */}
      <Card ds={ds} title="Exit Assumptions">
        <Grid>
          <FieldText ds={ds} label="Exit Years" value={inputs.exitYears} onChange={(v) => upd("exitYears", v)} />
          <FieldText ds={ds} label="Exit Multiple" value={inputs.exitMultiple} onChange={(v) => upd("exitMultiple", v)} suffix="x" />
          <FieldText ds={ds} label="Broker Fee" value={inputs.exitBrokerFeePct} onChange={(v) => upd("exitBrokerFeePct", v)} suffix="%" />
          <FieldText ds={ds} label="Buyer Share" value={inputs.exitSharePct} onChange={(v) => upd("exitSharePct", v)} suffix="%" />
        </Grid>
        <Divider ds={ds} />
        <Grid cols={2}>
          <Mini ds={ds} label="Remaining Debt at Exit" value={fmtCompact(Math.round(calc.remainingDebt))} />
          <Mini ds={ds} label="Exit Valuation" value={fmtCompact(Math.round(calc.exitValuation))} />
        </Grid>
      </Card>

      {/* Cash to Seller */}
      <Card ds={ds} title="Total Cash to Seller(s)">
        <div className="space-y-2 text-xs">
          <SimpleRow ds={ds} label="At closing" value={fmtCompact(Math.round(calc.cashToSellerAtClosing))} />
          <SimpleRow ds={ds} label="From seller financing" value={fmtCompact(Math.round(calc.cashFromSellerFinancing))} />
        </div>
        <Divider ds={ds} strong />
        <SimpleRow ds={ds} label="Total Cash to Seller(s)" value={fmtCompact(Math.round(calc.totalCashToSeller))} emphasis />
        {calc.cashFromSellerFinancing > 0 && (
          <p className={`mt-2 text-[11px] italic ${ds.muted}`}>over a {inputs.sellerFinancingTerm} year period</p>
        )}
      </Card>
    </div>
  );
}

/* ── primitives ──────────────────────────────────────────── */

function Card({ ds, title, children }: { ds: DesignSystem; title: string; children: ReactNode }) {
  return (
    <section className={`rounded-2xl border overflow-hidden ${ds.card}`}>
      <div className={`px-5 py-2.5 border-b ${ds.divider}`}>
        <h3 className={`text-[11px] font-semibold uppercase tracking-wider ${ds.cardHeaderText}`}>{title}</h3>
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function Divider({ ds, strong }: { ds: DesignSystem; strong?: boolean }) {
  return <div className={`border-t my-3 ${strong ? ds.dividerStrong : ds.divider}`} />;
}

function Grid({ cols, children }: { cols?: 2 | 3; children: ReactNode }) {
  const cls = cols === 2 ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "grid grid-cols-2 sm:grid-cols-3 gap-3";
  return <div className={cls}>{children}</div>;
}

function Label({ ds, children }: { ds: DesignSystem; children: ReactNode }) {
  return <label className={`block text-[10px] uppercase tracking-wider font-semibold ${ds.label}`}>{children}</label>;
}

function Input({ ds, value, onChange, placeholder, prefix, suffix }: { ds: DesignSystem; value: string; onChange: (v: string) => void; placeholder?: string; prefix?: string; suffix?: string }) {
  return (
    <div className="relative">
      {prefix && <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-xs ${ds.muted}`}>{prefix}</span>}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full text-sm py-1.5 rounded-lg border outline-none ${ds.input} ${prefix ? "pl-6" : "pl-3"} ${suffix ? "pr-7" : "pr-3"}`}
      />
      {suffix && <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs ${ds.muted}`}>{suffix}</span>}
    </div>
  );
}

function FieldText({ ds, label, value, onChange, placeholder, prefix, suffix }: { ds: DesignSystem; label: string; value: string; onChange: (v: string) => void; placeholder?: string; prefix?: string; suffix?: string }) {
  return (
    <div>
      <Label ds={ds}>{label}</Label>
      <div className="mt-1"><Input ds={ds} value={value} onChange={onChange} placeholder={placeholder} prefix={prefix} suffix={suffix} /></div>
    </div>
  );
}

function FieldStatic({ ds, label, value }: { ds: DesignSystem; label: string; value: string }) {
  return (
    <div>
      <Label ds={ds}>{label}</Label>
      <div className={`mt-1 text-sm font-semibold py-1.5 ${ds.value}`}>{value}</div>
    </div>
  );
}

function Mini({ ds, label, value, sub, emphasis }: { ds: DesignSystem; label: string; value: string; sub?: string; emphasis?: boolean }) {
  return (
    <div>
      <div className={`text-[10px] uppercase tracking-wider font-semibold ${ds.label}`}>{label}</div>
      <div className={`mt-0.5 text-sm font-bold ${emphasis ? ds.accentStrong : ds.value}`}>{value}</div>
      {sub && <div className={`text-[10px] mt-0.5 italic ${ds.muted}`}>{sub}</div>}
    </div>
  );
}

function OutcomeCell({ ds, dark, label, sub, value, tone }: { ds: DesignSystem; dark: boolean; label: string; sub?: string; value: string; tone: "primary" | "positive" | "negative" }) {
  const valueColor = tone === "primary"
    ? (dark ? "text-emerald-200" : "text-emerald-900")
    : tone === "positive"
      ? ds.positive
      : ds.negative;
  return (
    <div className={`px-5 py-3 ${dark ? "bg-slate-950/20" : "bg-white/40"}`}>
      <div className={`text-[10px] uppercase tracking-wider font-semibold ${dark ? "text-emerald-400/80" : "text-emerald-700/80"}`}>{label}</div>
      <div className={`mt-0.5 text-lg font-bold tracking-tight ${valueColor}`}>{value}</div>
      {sub && <div className={`text-[10px] mt-0.5 italic ${ds.muted}`}>{sub}</div>}
    </div>
  );
}

type FinancingRowProps = {
  ds: DesignSystem;
  title: string;
  amount: number;
  pctLabel: string;
  note?: string;
  rate: string;
  term: string;
  pct?: string;
  onRate: (v: string) => void;
  onTerm: (v: string) => void;
  onPct?: (v: string) => void;
};

function FinancingRow({ ds, title, amount, pctLabel, note, rate, term, pct, onRate, onTerm, onPct }: FinancingRowProps) {
  return (
    <div className={`rounded-lg border px-4 py-3 ${ds.card}`}>
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <div className="min-w-0">
          <div className={`text-sm font-semibold ${ds.value}`}>{title}</div>
          {note && <div className={`text-[10px] italic ${ds.muted}`}>{note}</div>}
        </div>
        <div className="text-right shrink-0">
          <div className={`text-sm font-bold ${ds.accentStrong}`}>{fmtCompact(Math.round(amount))}</div>
          <div className={`text-[10px] ${ds.muted}`}>{pctLabel}</div>
        </div>
      </div>
      <div className={`grid ${onPct ? "grid-cols-3" : "grid-cols-2"} gap-2`}>
        {onPct && (
          <div>
            <Label ds={ds}>%</Label>
            <div className="mt-1"><Input ds={ds} value={pct ?? ""} onChange={onPct} suffix="%" /></div>
          </div>
        )}
        <div>
          <Label ds={ds}>Rate</Label>
          <div className="mt-1"><Input ds={ds} value={rate} onChange={onRate} suffix="%" /></div>
        </div>
        <div>
          <Label ds={ds}>Term</Label>
          <div className="mt-1"><Input ds={ds} value={term} onChange={onTerm} suffix="y" /></div>
        </div>
      </div>
    </div>
  );
}

function PaymentRow({ ds, label, yr12, yr3, emphasis, tone }: { ds: DesignSystem; label: string; yr12: number; yr3: number; emphasis?: boolean; tone?: "auto" }) {
  const cls12 = tone === "auto" ? (yr12 >= 0 ? ds.positive : ds.negative) : ds.value;
  const cls3 = tone === "auto" ? (yr3 >= 0 ? ds.positive : ds.negative) : ds.value;
  return (
    <div className="grid grid-cols-3 gap-2 items-center text-xs py-0.5">
      <div className={`${emphasis ? "font-bold " + ds.value : ds.headerSubtle}`}>{label}</div>
      <div className={`text-right ${emphasis ? "font-bold " + cls12 : "font-semibold " + cls12}`}>{fmtCompact(Math.round(yr12))}</div>
      <div className={`text-right ${emphasis ? "font-bold " + cls3 : "font-semibold " + cls3}`}>{fmtCompact(Math.round(yr3))}</div>
    </div>
  );
}

function SimpleRow({ ds, label, value, emphasis }: { ds: DesignSystem; label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className={emphasis ? `font-bold ${ds.value}` : ds.headerSubtle}>{label}</span>
      <span className={emphasis ? `font-bold ${ds.accentStrong}` : `font-semibold ${ds.value}`}>{value}</span>
    </div>
  );
}
