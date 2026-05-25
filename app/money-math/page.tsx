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

function pct(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}

function annualPayment(principal: number, annualRate: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0;
  if (annualRate <= 0) return principal / years;
  const r = annualRate / 12;
  const n = years * 12;
  const monthly = principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return monthly * 12;
}

function debtRatioPerMillion(annualRate: number, years: number): number {
  return annualPayment(1_000_000, annualRate, years);
}

/* ── types ────────────────────────────────────────────────── */

type RevenueYear = { year: string; revenue: string; cashFlow: string };

type MoneyMathState = {
  businessName: string;
  employeesFT: string;
  employeesPT: string;
  typeOfBusiness: string;
  needLicense: string;
  revenueYears: RevenueYear[];
  sbaRateNet: string;
  sbaTermNet: string;
  sbaRateBlended: string;
  sbaTermBlended: string;
  convRate: string;
  convTerm: string;
  equityMe: string;
  equityPartner1: string;
  equityPartner2: string;
  includeFFE: boolean;
  sellerFinancePct: string;
  sellerFinanceRate: string;
  sellerFinanceTerm: string;
};

const DEFAULT_STATE: MoneyMathState = {
  businessName: "",
  employeesFT: "",
  employeesPT: "",
  typeOfBusiness: "",
  needLicense: "Yes",
  revenueYears: [
    { year: "2023", revenue: "", cashFlow: "" },
    { year: "2022", revenue: "", cashFlow: "" },
    { year: "2021", revenue: "", cashFlow: "" },
    { year: "2020", revenue: "", cashFlow: "" },
  ],
  sbaRateNet: "11.5",
  sbaTermNet: "10",
  sbaRateBlended: "11.5",
  sbaTermBlended: "15",
  convRate: "11.5",
  convTerm: "30",
  equityMe: "100",
  equityPartner1: "0",
  equityPartner2: "0",
  includeFFE: true,
  sellerFinancePct: "10",
  sellerFinanceRate: "5",
  sellerFinanceTerm: "10",
};

/* ── component ───────────────────────────────────────────── */

export default function MoneyMathPage() {
  const { deals, dark } = useDeals();
  const [selectedId, setSelectedId] = useState<string>(deals[0]?.id ?? "");
  const [state, setState] = useState<MoneyMathState>(DEFAULT_STATE);
  const ds = designSystem(dark);

  const deal = deals.find((d) => d.id === selectedId) ?? deals[0];

  const update = <K extends keyof MoneyMathState>(key: K, val: MoneyMathState[K]) =>
    setState((s) => ({ ...s, [key]: val }));

  const updateRevenue = (idx: number, field: keyof RevenueYear, val: string) =>
    setState((s) => ({
      ...s,
      revenueYears: s.revenueYears.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    }));

  const calc = useMemo(() => {
    if (!deal) return null;

    const askAmount = parseCurrency(deal.askingPrice);
    const ffe = parseCurrency(deal.ffAndE);
    const realEstate = parseCurrency(deal.realEstate);
    const isREIncluded = realEstate > 0;
    const netBusinessPrice = askAmount;
    const yearsInBusiness = deal.yearEstablished
      ? new Date().getFullYear() - Number(deal.yearEstablished)
      : 0;

    const years = state.revenueYears.map((r) => ({
      revenue: parseCurrency(r.revenue),
      cashFlow: parseCurrency(r.cashFlow),
    }));
    const nonZeroYears3 = years.slice(0, 3).filter((y) => y.revenue > 0 || y.cashFlow > 0);
    const nonZeroYears4 = years.filter((y) => y.revenue > 0 || y.cashFlow > 0);

    const avg3Revenue = nonZeroYears3.length > 0
      ? nonZeroYears3.reduce((s, y) => s + y.revenue, 0) / nonZeroYears3.length : 0;
    const avg4Revenue = nonZeroYears4.length > 0
      ? nonZeroYears4.reduce((s, y) => s + y.revenue, 0) / nonZeroYears4.length : 0;
    const avg3Earnings = nonZeroYears3.length > 0
      ? nonZeroYears3.reduce((s, y) => s + y.cashFlow, 0) / nonZeroYears3.length : 0;
    const avg4Earnings = nonZeroYears4.length > 0
      ? nonZeroYears4.reduce((s, y) => s + y.cashFlow, 0) / nonZeroYears4.length : 0;

    const avg3Profit = avg3Revenue > 0 ? avg3Earnings / avg3Revenue : 0;
    const avg4Profit = avg4Revenue > 0 ? avg4Earnings / avg4Revenue : 0;

    const mult3Ask = avg3Earnings > 0 ? askAmount / avg3Earnings : 0;
    const mult4Ask = avg4Earnings > 0 ? askAmount / avg4Earnings : 0;
    const mult3Net = avg3Earnings > 0 ? netBusinessPrice / avg3Earnings : 0;
    const mult4Net = avg4Earnings > 0 ? netBusinessPrice / avg4Earnings : 0;

    const rateNet = Number(state.sbaRateNet) / 100;
    const termNet = Number(state.sbaTermNet);
    const rateBlended = Number(state.sbaRateBlended) / 100;
    const termBlended = Number(state.sbaTermBlended);
    const rateConv = Number(state.convRate) / 100;
    const termConv = Number(state.convTerm);

    const drpm1 = debtRatioPerMillion(rateNet, termNet);
    const annualDebt1 = annualPayment(netBusinessPrice, rateNet, termNet);
    const earnLessDebt1_3 = avg3Earnings - annualDebt1;
    const earnLessDebt1_4 = avg4Earnings - annualDebt1;

    const drpm2 = debtRatioPerMillion(rateBlended, termBlended);
    const annualDebt2 = annualPayment(askAmount, rateBlended, termBlended);
    const earnLessDebt2_3 = avg3Earnings - annualDebt2;
    const earnLessDebt2_4 = avg4Earnings - annualDebt2;

    const sbaDebt3 = annualPayment(netBusinessPrice, rateNet, termNet);
    const reDebt3 = annualPayment(realEstate, rateConv, termConv);
    const annualDebt3 = sbaDebt3 + reDebt3;
    const drpm3 = debtRatioPerMillion(rateNet, termNet);
    const earnLessDebt3_3 = avg3Earnings - annualDebt3;
    const earnLessDebt3_4 = avg4Earnings - annualDebt3;

    const eqMe = Number(state.equityMe) / 100;
    const eqP1 = Number(state.equityPartner1) / 100;
    const eqP2 = Number(state.equityPartner2) / 100;
    const purchaseMe = askAmount * eqMe;
    const purchaseP1 = askAmount * eqP1;
    const purchaseP2 = askAmount * eqP2;

    const sfPct = Number(state.sellerFinancePct) / 100;
    const sfRate = Number(state.sellerFinanceRate) / 100;
    const sfTerm = Number(state.sellerFinanceTerm);
    const sfAmount = askAmount * sfPct;
    const sbaLoanAmount = askAmount - sfAmount;
    const totalDebt = askAmount;

    const sfAnnualPayment = annualPayment(sfAmount, sfRate, sfTerm);
    const sbaAnnualPayment = annualPayment(sbaLoanAmount, rateBlended, termBlended);
    const totalPaymentsNoFreeze = sfAnnualPayment + sbaAnnualPayment;
    const netEarningsNoFreeze = avg3Earnings - totalPaymentsNoFreeze;

    const sfInterestOnlyAnnual = sfAmount * sfRate;
    const sfInterestOnlyMonthly = sfInterestOnlyAnnual / 12;
    const totalPayments2yrIO = sfInterestOnlyAnnual + sbaAnnualPayment;
    const netEarnings2yrIO = avg3Earnings - totalPayments2yrIO;

    const totalPaymentsFrozen = sbaAnnualPayment;
    const netEarningsFrozen = avg3Earnings - totalPaymentsFrozen;

    return {
      askAmount, ffe, realEstate, isREIncluded, netBusinessPrice, yearsInBusiness,
      years, avg3Revenue, avg4Revenue, avg3Earnings, avg4Earnings,
      avg3Profit, avg4Profit,
      mult3Ask, mult4Ask, mult3Net, mult4Net,
      drpm1, annualDebt1, earnLessDebt1_3, earnLessDebt1_4,
      drpm2, annualDebt2, earnLessDebt2_3, earnLessDebt2_4,
      drpm3, annualDebt3, earnLessDebt3_3, earnLessDebt3_4,
      purchaseMe, purchaseP1, purchaseP2,
      sfAmount, sbaLoanAmount, totalDebt,
      sfAnnualPayment, sbaAnnualPayment, totalPaymentsNoFreeze, netEarningsNoFreeze,
      sfInterestOnlyAnnual, sfInterestOnlyMonthly, totalPayments2yrIO, netEarnings2yrIO,
      totalPaymentsFrozen, netEarningsFrozen,
    };
  }, [deal, state]);

  if (!deal || !calc) {
    return (
      <AppShell>
        <div className="flex-1 flex items-center justify-center">
          <div className={`text-center px-8 py-12 rounded-2xl border max-w-md ${ds.card}`}>
            <h3 className={`text-lg font-bold ${ds.heading}`}>No deals yet</h3>
            <p className={`text-sm mt-2 ${ds.emptyText}`}>Add a listing first, then come back to run the math.</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto py-6 px-6 space-y-5">
          {/* Hero — deal picker */}
          <div className={`rounded-2xl border overflow-hidden ${ds.card}`}>
            <div className={`h-1 ${ds.tabIndicator}`} />
            <div className="px-6 py-5 flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] uppercase tracking-wider font-semibold ${ds.accent}`}>Money Math</p>
                <h1 className={`text-2xl font-bold tracking-tight mt-1 truncate ${ds.heading}`}>
                  {state.businessName || deal.listingTitle || "Untitled deal"}
                </h1>
                <p className={`text-sm mt-1 ${ds.headerSubtle}`}>{deal.location || "—"}</p>
              </div>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className={`text-sm px-3 py-2 rounded-lg border outline-none cursor-pointer min-w-[240px] ${ds.input}`}
              >
                {deals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.listingTitle || "(Untitled deal)"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sticky results bar */}
          <div className={`sticky top-0 z-10 rounded-2xl border overflow-hidden backdrop-blur ${dark ? "bg-slate-900/85 border-slate-800/80" : "bg-white/90 border-slate-200"}`}>
            <div className="px-5 py-3 flex items-center gap-2">
              <svg className={`w-4 h-4 ${ds.accent}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <h2 className={`text-[11px] font-semibold uppercase tracking-wider ${ds.cardHeaderText}`}>Live Results</h2>
            </div>
            <div className={`grid grid-cols-2 md:grid-cols-5 border-t ${ds.divider}`}>
              <KpiCell ds={ds} label="Ask" value={fmtCompact(calc.askAmount)} divider />
              <KpiCell ds={ds} label="Avg Earnings (3yr)" value={fmtCompact(calc.avg3Earnings)} divider />
              <KpiCell ds={ds} label="Multiple (3yr)" value={`${calc.mult3Net.toFixed(2)}x`} divider />
              <KpiCell ds={ds} label="Annual Debt (Blended)" value={fmtCompact(calc.annualDebt2)} divider />
              <KpiCell
                ds={ds}
                label="Net After Debt (3yr)"
                value={fmtCompact(calc.earnLessDebt2_3)}
                tone={calc.earnLessDebt2_3 >= 0 ? "positive" : "negative"}
              />
            </div>
          </div>

          {/* Business info */}
          <Section ds={ds} title="Business Info" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          }>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldText ds={ds} label="Business Name" value={state.businessName} placeholder="Enter business name" onChange={(v) => update("businessName", v)} />
              <FieldStatic ds={ds} label="Location" value={deal.location || "—"} />
              <FieldText ds={ds} label="Full-Time Employees" value={state.employeesFT || deal.employees.replace(/\D.*/g, "")} onChange={(v) => update("employeesFT", v)} placeholder="0" />
              <FieldText ds={ds} label="Part-Time Employees" value={state.employeesPT} onChange={(v) => update("employeesPT", v)} placeholder="0" />
              <FieldText ds={ds} label="Type of Business" value={state.typeOfBusiness} onChange={(v) => update("typeOfBusiness", v)} placeholder="e.g. Recreation" />
              <FieldStatic ds={ds} label="Years in Business" value={calc.yearsInBusiness > 0 ? `${calc.yearsInBusiness} years` : "—"} />
              <div>
                <Label ds={ds}>License Required</Label>
                <select
                  value={state.needLicense}
                  onChange={(e) => update("needLicense", e.target.value)}
                  className={`mt-1 w-full text-sm px-3 py-2 rounded-lg border outline-none cursor-pointer ${ds.input}`}
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>
              {deal.url && (
                <div className="flex items-end">
                  <a href={deal.url} target="_blank" rel="noopener noreferrer" className={`text-xs font-semibold inline-flex items-center gap-1 ${ds.link}`}>
                    View original listing
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              )}
            </div>
          </Section>

          {/* Asking & Net Price */}
          <Section ds={ds} title="Pricing Breakdown" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          }>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <FieldStatic ds={ds} label="Ask Amount" value={fmt(calc.askAmount)} emphasis />
              <FieldStatic ds={ds} label="FF&E" value={fmt(calc.ffe)} />
              <FieldStatic ds={ds} label={`Real Estate ${calc.isREIncluded ? "(included)" : "(separate)"}`} value={fmt(calc.realEstate)} />
              <FieldStatic ds={ds} label="Net Business Price" value={fmt(calc.netBusinessPrice)} emphasis />
            </div>
          </Section>

          {/* Revenue History */}
          <Section ds={ds} title="Revenue History" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          }>
            <div className="space-y-2">
              <div className={`hidden sm:grid grid-cols-12 gap-3 px-1 text-[10px] uppercase tracking-wider font-semibold ${ds.label}`}>
                <div className="col-span-2">Year</div>
                <div className="col-span-4">Revenue</div>
                <div className="col-span-4">Cash Flow / Earnings</div>
                <div className="col-span-2 text-right">Profit %</div>
              </div>
              {state.revenueYears.map((ry, idx) => {
                const rev = parseCurrency(ry.revenue);
                const cf = parseCurrency(ry.cashFlow);
                const profitPct = rev > 0 ? `${((cf / rev) * 100).toFixed(0)}%` : "—";
                return (
                  <div key={idx} className="grid grid-cols-12 gap-3 items-center">
                    <div className={`col-span-2 text-sm font-semibold ${ds.value}`}>{ry.year}</div>
                    <div className="col-span-4">
                      <Input ds={ds} value={ry.revenue} placeholder="US$0" onChange={(v) => updateRevenue(idx, "revenue", v)} />
                    </div>
                    <div className="col-span-4">
                      <Input ds={ds} value={ry.cashFlow} placeholder="US$0" onChange={(v) => updateRevenue(idx, "cashFlow", v)} />
                    </div>
                    <div className={`col-span-2 text-right text-sm font-semibold ${profitPct === "—" ? ds.muted : ds.value}`}>{profitPct}</div>
                  </div>
                );
              })}
              <div className={`mt-3 pt-3 border-t grid grid-cols-2 md:grid-cols-4 gap-3 ${ds.divider}`}>
                <Mini ds={ds} label="3yr Avg Revenue" value={fmtCompact(calc.avg3Revenue)} />
                <Mini ds={ds} label="3yr Avg Earnings" value={fmtCompact(calc.avg3Earnings)} />
                <Mini ds={ds} label="4yr Avg Revenue" value={fmtCompact(calc.avg4Revenue)} />
                <Mini ds={ds} label="4yr Avg Earnings" value={fmtCompact(calc.avg4Earnings)} />
              </div>
            </div>
          </Section>

          {/* Multiples */}
          <Section ds={ds} title="Sales Multiples" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          }>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Mini ds={ds} label="3yr × Ask" value={`${calc.mult3Ask.toFixed(2)}x`} />
              <Mini ds={ds} label="3yr × Net" value={`${calc.mult3Net.toFixed(2)}x`} emphasis />
              <Mini ds={ds} label="4yr × Ask" value={`${calc.mult4Ask.toFixed(2)}x`} />
              <Mini ds={ds} label="4yr × Net" value={`${calc.mult4Net.toFixed(2)}x`} />
            </div>
          </Section>

          {/* Loan basis */}
          <Section ds={ds} title="Loan Basis" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          }>
            <div className="space-y-3">
              <LoanRow ds={ds} title="Net Business Price (no real estate)" subtitle="SBA"
                rate={state.sbaRateNet} term={state.sbaTermNet}
                onRate={(v) => update("sbaRateNet", v)} onTerm={(v) => update("sbaTermNet", v)} />
              <LoanRow ds={ds} title="Blended (Ask Price)" subtitle="SBA"
                rate={state.sbaRateBlended} term={state.sbaTermBlended}
                onRate={(v) => update("sbaRateBlended", v)} onTerm={(v) => update("sbaTermBlended", v)} />
              <LoanRow ds={ds} title="Real Estate Only" subtitle="Conventional"
                rate={state.convRate} term={state.convTerm}
                onRate={(v) => update("convRate", v)} onTerm={(v) => update("convTerm", v)} />
            </div>
          </Section>

          {/* Loan scenarios */}
          <Section ds={ds} title="Loan Scenarios" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          }>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <ScenarioCard
                ds={ds} dark={dark}
                title="Buy Net Price"
                subtitle="No real estate"
                drpm={calc.drpm1}
                annualDebt={calc.annualDebt1}
                earn3={calc.avg3Earnings} earn4={calc.avg4Earnings}
                profit3={calc.avg3Profit} profit4={calc.avg4Profit}
                eld3={calc.earnLessDebt1_3} eld4={calc.earnLessDebt1_4}
              />
              <ScenarioCard
                ds={ds} dark={dark}
                title="Buy All Business"
                subtitle="Blended / Ask"
                drpm={calc.drpm2}
                annualDebt={calc.annualDebt2}
                earn3={calc.avg3Earnings} earn4={calc.avg4Earnings}
                profit3={calc.avg3Profit} profit4={calc.avg4Profit}
                eld3={calc.earnLessDebt2_3} eld4={calc.earnLessDebt2_4}
              />
              <ScenarioCard
                ds={ds} dark={dark}
                title="Net SBA + RE Conventional"
                subtitle="Split financing"
                drpm={calc.drpm3}
                annualDebt={calc.annualDebt3}
                earn3={calc.avg3Earnings} earn4={calc.avg4Earnings}
                profit3={calc.avg3Profit} profit4={calc.avg4Profit}
                eld3={calc.earnLessDebt3_3} eld4={calc.earnLessDebt3_4}
              />
            </div>
          </Section>

          {/* Equity split */}
          <Section ds={ds} title="Equity Split" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          }>
            <div className="space-y-2">
              <EquityRow ds={ds} label="Me" value={state.equityMe} purchase={calc.purchaseMe} onChange={(v) => update("equityMe", v)} />
              <EquityRow ds={ds} label="Partner / Investor" value={state.equityPartner1} purchase={calc.purchaseP1} onChange={(v) => update("equityPartner1", v)} />
              <EquityRow ds={ds} label="Partner / Investor 2" value={state.equityPartner2} purchase={calc.purchaseP2} onChange={(v) => update("equityPartner2", v)} />
              <div className={`mt-3 pt-3 border-t flex items-center justify-between ${ds.divider}`}>
                <span className={`text-xs font-semibold ${ds.value}`}>Include FF&amp;E in Purchase?</span>
                <button
                  onClick={() => update("includeFFE", !state.includeFFE)}
                  className={`px-3 py-1 rounded-md text-[11px] font-bold tracking-wide transition-colors ${
                    state.includeFFE
                      ? dark ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : dark ? "bg-slate-800/60 text-slate-500 border border-slate-700/60" : "bg-slate-100 text-slate-500 border border-slate-200"
                  }`}
                >
                  {state.includeFFE ? "Yes" : "No"}
                </button>
              </div>
            </div>
          </Section>

          {/* Seller financing */}
          <Section ds={ds} title="Seller Financing" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          }>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldText ds={ds} label="Seller Finance %" value={state.sellerFinancePct} suffix="%" onChange={(v) => update("sellerFinancePct", v)} />
              <FieldText ds={ds} label="Interest Rate" value={state.sellerFinanceRate} suffix="%" onChange={(v) => update("sellerFinanceRate", v)} />
              <FieldText ds={ds} label="Term (years)" value={state.sellerFinanceTerm} onChange={(v) => update("sellerFinanceTerm", v)} />
            </div>

            {/* Financial split */}
            <div className={`mt-5 pt-4 border-t grid grid-cols-3 gap-3 ${ds.divider}`}>
              <Mini ds={ds} label="Seller Finance Amount" value={fmtCompact(calc.sfAmount)} />
              <Mini ds={ds} label="SBA Loan Amount" value={fmtCompact(calc.sbaLoanAmount)} />
              <Mini ds={ds} label="Total Debt" value={fmtCompact(calc.totalDebt)} emphasis />
            </div>

            {/* 3 sub-scenarios */}
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
              <SubScenario ds={ds} dark={dark} title="No Freeze" rows={[
                ["Seller Finance /yr", calc.sfAnnualPayment],
                ["SBA Loan /yr", calc.sbaAnnualPayment],
                ["Total /yr", calc.totalPaymentsNoFreeze],
              ]} netEarnings={calc.netEarningsNoFreeze} />
              <SubScenario ds={ds} dark={dark} title="2yr Interest Only" rows={[
                ["SF Interest /yr", calc.sfInterestOnlyAnnual],
                ["SF Interest /mo", calc.sfInterestOnlyMonthly],
                ["Total /yr", calc.totalPayments2yrIO],
              ]} netEarnings={calc.netEarnings2yrIO} />
              <SubScenario ds={ds} dark={dark} title="2yr Frozen" rows={[
                ["SF /yr", 0],
                ["SF /mo", 0],
                ["Total /yr", calc.totalPaymentsFrozen],
              ]} netEarnings={calc.netEarningsFrozen} />
            </div>
          </Section>

          {/* Broker + notes */}
          <Section ds={ds} title="Broker &amp; Notes" icon={
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          }>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <Label ds={ds}>Broker Contact</Label>
                <div className={`mt-1.5 rounded-lg border px-3 py-2.5 ${ds.card}`}>
                  <div className={`text-sm font-semibold ${ds.value}`}>{deal.agentName || "—"}</div>
                  <div className={`text-xs mt-0.5 ${ds.headerSubtle}`}>{deal.agentPhone || "—"}</div>
                </div>
              </div>
              <div>
                <Label ds={ds}>Listing Notes</Label>
                <div className={`mt-1.5 rounded-lg border px-3 py-2.5 text-sm whitespace-pre-wrap min-h-[60px] ${ds.card} ${deal.notes ? ds.value : ds.muted}`}>
                  {deal.notes || "No notes."}
                </div>
              </div>
            </div>
          </Section>
        </div>
      </div>
    </AppShell>
  );
}

/* ── shared primitives ─────────────────────────────────────── */

function Section({ ds, title, icon, children }: { ds: DesignSystem; title: ReactNode; icon: ReactNode; children: ReactNode }) {
  return (
    <section className={`rounded-2xl border overflow-hidden ${ds.card}`}>
      <div className={`px-5 py-3 flex items-center gap-2 border-b ${ds.divider}`}>
        <svg className={`w-4 h-4 ${ds.accent}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          {icon}
        </svg>
        <h3 className={`text-[11px] font-semibold uppercase tracking-wider ${ds.cardHeaderText}`}>{title}</h3>
      </div>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

function Label({ ds, children }: { ds: DesignSystem; children: ReactNode }) {
  return <label className={`block text-[10px] uppercase tracking-wider font-semibold ${ds.label}`}>{children}</label>;
}

function Input({ ds, value, onChange, placeholder, suffix }: { ds: DesignSystem; value: string; onChange: (v: string) => void; placeholder?: string; suffix?: string }) {
  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full text-sm px-3 py-2 rounded-lg border outline-none ${ds.input} ${suffix ? "pr-7" : ""}`}
      />
      {suffix && (
        <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs ${ds.muted}`}>{suffix}</span>
      )}
    </div>
  );
}

function FieldText({ ds, label, value, onChange, placeholder, suffix }: { ds: DesignSystem; label: string; value: string; onChange: (v: string) => void; placeholder?: string; suffix?: string }) {
  return (
    <div>
      <Label ds={ds}>{label}</Label>
      <div className="mt-1.5">
        <Input ds={ds} value={value} onChange={onChange} placeholder={placeholder} suffix={suffix} />
      </div>
    </div>
  );
}

function FieldStatic({ ds, label, value, emphasis }: { ds: DesignSystem; label: string; value: string; emphasis?: boolean }) {
  return (
    <div>
      <Label ds={ds}>{label}</Label>
      <div className={`mt-1.5 text-sm font-semibold ${emphasis ? ds.accentStrong + " text-base" : ds.value}`}>{value}</div>
    </div>
  );
}

function Mini({ ds, label, value, emphasis }: { ds: DesignSystem; label: string; value: string; emphasis?: boolean }) {
  return (
    <div>
      <div className={`text-[10px] uppercase tracking-wider font-semibold ${ds.label}`}>{label}</div>
      <div className={`mt-0.5 text-sm font-bold ${emphasis ? ds.accentStrong : ds.value}`}>{value}</div>
    </div>
  );
}

function KpiCell({ ds, label, value, tone, divider }: { ds: DesignSystem; label: string; value: string; tone?: "positive" | "negative"; divider?: boolean }) {
  const toneClass = tone === "positive" ? ds.positive : tone === "negative" ? ds.negative : ds.heading;
  return (
    <div className={`px-4 py-3 ${divider ? `border-r last:border-r-0 ${ds.divider}` : ""}`}>
      <div className={`text-[9.5px] uppercase tracking-wider font-semibold truncate ${ds.label}`}>{label}</div>
      <div className={`text-[15px] mt-0.5 font-bold truncate ${toneClass}`}>{value}</div>
    </div>
  );
}

function LoanRow({ ds, title, subtitle, rate, term, onRate, onTerm }: {
  ds: DesignSystem; title: string; subtitle: string;
  rate: string; term: string;
  onRate: (v: string) => void; onTerm: (v: string) => void;
}) {
  return (
    <div className={`rounded-lg border px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center ${ds.card}`}>
      <div className="sm:col-span-6 min-w-0">
        <div className={`text-sm font-semibold truncate ${ds.value}`}>{title}</div>
        <div className={`text-[11px] ${ds.headerSubtle}`}>{subtitle}</div>
      </div>
      <div className="sm:col-span-3">
        <Label ds={ds}>Rate</Label>
        <div className="mt-1"><Input ds={ds} value={rate} onChange={onRate} suffix="%" /></div>
      </div>
      <div className="sm:col-span-3">
        <Label ds={ds}>Term (yrs)</Label>
        <div className="mt-1"><Input ds={ds} value={term} onChange={onTerm} /></div>
      </div>
    </div>
  );
}

function EquityRow({ ds, label, value, purchase, onChange }: { ds: DesignSystem; label: string; value: string; purchase: number; onChange: (v: string) => void }) {
  return (
    <div className={`grid grid-cols-12 gap-3 items-center rounded-lg border px-4 py-2.5 ${ds.card}`}>
      <div className={`col-span-5 text-sm font-semibold truncate ${ds.value}`}>{label}</div>
      <div className="col-span-3">
        <Input ds={ds} value={value} onChange={onChange} suffix="%" />
      </div>
      <div className={`col-span-4 text-right text-sm font-bold ${ds.value}`}>
        {fmt(Math.round(purchase))}
      </div>
    </div>
  );
}

function ScenarioCard({ ds, dark, title, subtitle, drpm, annualDebt, earn3, earn4, profit3, profit4, eld3, eld4 }: {
  ds: DesignSystem; dark: boolean;
  title: string; subtitle: string;
  drpm: number; annualDebt: number;
  earn3: number; earn4: number;
  profit3: number; profit4: number;
  eld3: number; eld4: number;
}) {
  const cover3 = eld3 >= 0;
  const cover4 = eld4 >= 0;
  return (
    <div className={`rounded-xl border overflow-hidden ${ds.card}`}>
      <div className={`px-4 py-3 border-b ${ds.divider}`}>
        <h4 className={`text-sm font-bold ${ds.heading}`}>{title}</h4>
        <p className={`text-[11px] ${ds.headerSubtle}`}>{subtitle}</p>
      </div>
      <div className={`grid grid-cols-2 ${ds.divider}`}>
        <div className={`px-4 py-3 border-r ${ds.divider}`}>
          <div className={`text-[9.5px] uppercase tracking-wider font-semibold ${ds.label}`}>Debt /$1M</div>
          <div className={`mt-0.5 text-sm font-bold ${ds.value}`}>{fmtCompact(Math.round(drpm))}</div>
        </div>
        <div className="px-4 py-3">
          <div className={`text-[9.5px] uppercase tracking-wider font-semibold ${ds.label}`}>Annual Debt</div>
          <div className={`mt-0.5 text-sm font-bold ${ds.value}`}>{fmtCompact(Math.round(annualDebt))}</div>
        </div>
      </div>
      <div className={`border-t px-4 py-3 space-y-2.5 ${ds.divider}`}>
        <ScenarioRow ds={ds} label="3yr Avg" profit={profit3} earnings={earn3} eld={eld3} cover={cover3} dark={dark} />
        <ScenarioRow ds={ds} label="4yr Avg" profit={profit4} earnings={earn4} eld={eld4} cover={cover4} dark={dark} />
      </div>
    </div>
  );
}

function ScenarioRow({ ds, dark, label, profit, earnings, eld, cover }: { ds: DesignSystem; dark: boolean; label: string; profit: number; earnings: number; eld: number; cover: boolean }) {
  return (
    <div className="grid grid-cols-12 gap-2 items-center text-xs">
      <div className={`col-span-3 font-semibold ${ds.value}`}>{label}</div>
      <div className={`col-span-2 text-right ${ds.headerSubtle}`}>{pct(profit)}</div>
      <div className={`col-span-3 text-right ${ds.value}`}>{fmtCompact(Math.round(earnings))}</div>
      <div className={`col-span-2 text-right font-bold ${cover ? ds.positive : ds.negative}`}>
        {fmtCompact(Math.round(eld))}
      </div>
      <div className="col-span-2 text-right">
        <span className={`inline-block text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded ${
          cover
            ? dark ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            : dark ? "bg-rose-500/15 text-rose-300 border border-rose-500/30" : "bg-rose-50 text-rose-700 border border-rose-200"
        }`}>
          {cover ? "COVERS" : "SHORT"}
        </span>
      </div>
    </div>
  );
}

function SubScenario({ ds, dark, title, rows, netEarnings }: {
  ds: DesignSystem; dark: boolean;
  title: string;
  rows: [string, number][];
  netEarnings: number;
}) {
  const positive = netEarnings >= 0;
  return (
    <div className={`rounded-xl border overflow-hidden ${ds.card}`}>
      <div className={`px-4 py-2.5 border-b ${ds.divider}`}>
        <h4 className={`text-[11px] font-semibold uppercase tracking-wider ${ds.cardHeaderText}`}>{title}</h4>
      </div>
      <div className={`px-4 py-3 space-y-2 ${ds.divider}`}>
        {rows.map(([label, val]) => (
          <div key={label} className="flex items-center justify-between text-xs">
            <span className={ds.headerSubtle}>{label}</span>
            <span className={`font-semibold ${ds.value}`}>{fmtCompact(Math.round(val))}</span>
          </div>
        ))}
      </div>
      <div className={`px-4 py-3 border-t ${dark ? (positive ? "bg-emerald-950/20" : "bg-rose-950/20") : (positive ? "bg-emerald-50/60" : "bg-rose-50/60")} ${ds.divider}`}>
        <div className={`text-[9.5px] uppercase tracking-wider font-semibold ${ds.label}`}>Net Earnings</div>
        <div className={`mt-0.5 text-base font-bold ${positive ? ds.positive : ds.negative}`}>
          {fmtCompact(Math.round(netEarnings))}
        </div>
      </div>
    </div>
  );
}
