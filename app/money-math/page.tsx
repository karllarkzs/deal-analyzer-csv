"use client";

import { useState, useMemo } from "react";
import AppShell from "../app-shell";
import { useDeals } from "../deals-context";
import { designSystem } from "../theme";

/* ── helpers ─────────────────────────────────────────────── */

/** Parse a currency string like "US$825,000" or "$315,000" to a number */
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

function pct(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}

/** SBA / Conventional annual debt payment using standard amortization */
function annualPayment(principal: number, annualRate: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0;
  if (annualRate <= 0) return principal / years;
  const r = annualRate / 12;
  const n = years * 12;
  const monthly = principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return monthly * 12;
}

/** Debt ratio per million (annual payment for $1M at given rate/term) */
function debtRatioPerMillion(annualRate: number, years: number): number {
  return annualPayment(1_000_000, annualRate, years);
}

/** Balance after N years of interest accrual with NO payments (seller-finance freeze). */
function balanceAfterFreeze(principal: number, annualRate: number, freezeYears: number): number {
  if (principal <= 0 || freezeYears <= 0) return principal;
  const r = annualRate / 12;
  return principal * Math.pow(1 + r, freezeYears * 12);
}

/* ── theme ───────────────────────────────────────────────── */

function mmTheme(dark: boolean) {
  return {
    card: dark
      ? "bg-gray-900/50 border-gray-800/60 backdrop-blur-sm"
      : "bg-white border-slate-200/80 shadow-sm",
    sectionHeader: "bg-gradient-to-r from-gray-900 via-slate-900 to-gray-950 text-white border border-gray-800",
    blueHeader: "bg-gradient-to-r from-sky-500 to-blue-600 text-white",
    label: dark ? "text-slate-500 text-xs" : "text-slate-500 text-xs",
    value: dark ? "text-slate-200 text-sm" : "text-slate-800 text-sm",
    valueBold: dark ? "text-white text-sm font-bold" : "text-slate-900 text-sm font-bold",
    editable: dark
      ? "bg-amber-950/30 border-amber-800/40 text-amber-100 focus:ring-amber-500/30 focus:border-amber-600/60"
      : "bg-amber-50 border-amber-200 text-amber-900 focus:ring-amber-400/40 focus:border-amber-400",
    inputBase: dark
      ? "bg-slate-900 border-slate-800 text-slate-200 focus:ring-emerald-500/30 focus:border-emerald-600/60"
      : "bg-white border-slate-200 text-slate-800 focus:ring-emerald-400/30 focus:border-emerald-400",
    tableHead: dark
      ? "bg-gray-800/40 text-slate-400 border-b border-gray-800/60"
      : "bg-slate-50 text-slate-500 border-b border-slate-200",
    tableCell: dark ? "border-gray-800/50 text-slate-300" : "border-slate-200/80 text-slate-700",
    tableCellBold: dark
      ? "border-gray-800/50 text-white font-semibold"
      : "border-slate-200/80 text-slate-900 font-semibold",
    warning: dark ? "text-amber-400" : "text-amber-600",
    link: dark ? "text-emerald-400 hover:text-emerald-300" : "text-emerald-600 hover:text-emerald-700",
    divider: dark ? "border-gray-800/50" : "border-slate-200/80",
    negative: dark ? "text-rose-400" : "text-rose-600",
    positive: dark ? "text-emerald-400" : "text-emerald-600",
    neutral: dark ? "text-slate-500" : "text-slate-500",
    selectBar: "bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 text-white",
    beige: dark
      ? "bg-amber-950/20 border-amber-900/40"
      : "bg-amber-50 border-amber-200",
    resultBox: dark
      ? "bg-gray-800/40 border-gray-800/60"
      : "bg-slate-50 border-slate-200",
  };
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
  // Loan config
  sbaRateNet: string;
  sbaTermNet: string;
  sbaRateBlended: string;
  sbaTermBlended: string;
  convRate: string;
  convTerm: string;
  // Equity split
  equityMe: string;
  equityPartner1: string;
  equityPartner2: string;
  // FF&E
  includeFFE: boolean;
  // Seller finance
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
  const t = mmTheme(dark);
  const ds = designSystem(dark);

  const deal = deals.find((d) => d.id === selectedId) ?? deals[0];

  const update = <K extends keyof MoneyMathState>(key: K, val: MoneyMathState[K]) =>
    setState((s) => ({ ...s, [key]: val }));

  const updateRevenue = (idx: number, field: keyof RevenueYear, val: string) =>
    setState((s) => ({
      ...s,
      revenueYears: s.revenueYears.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    }));

  /* ── derived calculations ─────────────────────────────── */

  const calc = useMemo(() => {
    if (!deal) return null;

    const askAmount = parseCurrency(deal.askingPrice);
    const ffe = parseCurrency(deal.ffAndE);
    const realEstate = parseCurrency(deal.realEstate);
    const isREIncluded = realEstate > 0;
    const netBusinessPrice = askAmount - (isREIncluded ? 0 : 0); // Net = Ask (RE is separate)
    const yearsInBusiness = deal.yearEstablished
      ? new Date().getFullYear() - Number(deal.yearEstablished)
      : 0;

    // Revenue / earnings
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

    // Multiples
    const mult3Ask = avg3Earnings > 0 ? askAmount / avg3Earnings : 0;
    const mult4Ask = avg4Earnings > 0 ? askAmount / avg4Earnings : 0;
    const mult3Net = avg3Earnings > 0 ? netBusinessPrice / avg3Earnings : 0;
    const mult4Net = avg4Earnings > 0 ? netBusinessPrice / avg4Earnings : 0;

    // Loan scenarios
    const rateNet = Number(state.sbaRateNet) / 100;
    const termNet = Number(state.sbaTermNet);
    const rateBlended = Number(state.sbaRateBlended) / 100;
    const termBlended = Number(state.sbaTermBlended);
    const rateConv = Number(state.convRate) / 100;
    const termConv = Number(state.convTerm);

    // Scenario 1: Buy Net Business Price (no real estate)
    const drpm1 = debtRatioPerMillion(rateNet, termNet);
    const annualDebt1 = annualPayment(netBusinessPrice, rateNet, termNet);
    const earnLessDebt1_3 = avg3Earnings - annualDebt1;
    const earnLessDebt1_4 = avg4Earnings - annualDebt1;

    // Scenario 2: Buy All Business (Blended or Ask Price)
    const drpm2 = debtRatioPerMillion(rateBlended, termBlended);
    const annualDebt2 = annualPayment(askAmount, rateBlended, termBlended);
    const earnLessDebt2_3 = avg3Earnings - annualDebt2;
    const earnLessDebt2_4 = avg4Earnings - annualDebt2;

    // Scenario 3: Buy All, Net Business Price SBA + RE Conventional
    const sbaDebt3 = annualPayment(netBusinessPrice, rateNet, termNet);
    const reDebt3 = annualPayment(realEstate, rateConv, termConv);
    const annualDebt3 = sbaDebt3 + reDebt3;
    const drpm3 = debtRatioPerMillion(rateNet, termNet); // primary
    const earnLessDebt3_3 = avg3Earnings - annualDebt3;
    const earnLessDebt3_4 = avg4Earnings - annualDebt3;

    // Equity split
    const eqMe = Number(state.equityMe) / 100;
    const eqP1 = Number(state.equityPartner1) / 100;
    const eqP2 = Number(state.equityPartner2) / 100;
    const purchaseMe = askAmount * eqMe;
    const purchaseP1 = askAmount * eqP1;
    const purchaseP2 = askAmount * eqP2;

    // Seller finance
    const sfPct = Number(state.sellerFinancePct) / 100;
    const sfRate = Number(state.sellerFinanceRate) / 100;
    const sfTerm = Number(state.sellerFinanceTerm);
    const sfAmount = askAmount * sfPct;
    const sbaLoanAmount = askAmount - sfAmount;
    const totalDebt = askAmount;

    // SF + SBA (no freeze)
    const sfAnnualPayment = annualPayment(sfAmount, sfRate, sfTerm);
    const sbaAnnualPayment = annualPayment(sbaLoanAmount, rateBlended, termBlended);
    const totalPaymentsNoFreeze = sfAnnualPayment + sbaAnnualPayment;
    const netEarningsNoFreeze = avg3Earnings - totalPaymentsNoFreeze;

    // SF 2yr interest only + SBA
    const sfInterestOnlyAnnual = sfAmount * sfRate;
    const sfInterestOnlyMonthly = sfInterestOnlyAnnual / 12;
    const totalPayments2yrIO = sfInterestOnlyAnnual + sbaAnnualPayment;
    const netEarnings2yrIO = avg3Earnings - totalPayments2yrIO;

    // SF 2yr frozen + SBA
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
      purchaseMe, purchaseP1, purchaseP2, eqMe, eqP1, eqP2,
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
          <p className={`text-sm ${t.neutral}`}>No deals available.</p>
        </div>
      </AppShell>
    );
  }

  const InputField = ({ value, onChange, placeholder, className }: {
    value: string; onChange: (v: string) => void; placeholder?: string; className?: string;
  }) => (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full text-xs px-2 py-1.5 rounded border outline-none focus:ring-1 ${t.editable} ${className ?? ""}`}
    />
  );

  const ResultCell = ({ val, isCurrency = true }: { val: number; isCurrency?: boolean }) => (
    <span className={`text-sm font-semibold ${val < 0 ? t.negative : val > 0 ? t.positive : t.value}`}>
      {isCurrency ? fmt(val) : val.toFixed(1)}
    </span>
  );

  return (
    <AppShell>
      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto py-6 px-6 space-y-6">

          {/* Hero header card */}
          <div className={`rounded-2xl border overflow-hidden ${ds.card}`}>
            <div className={`h-1 ${ds.tabIndicator}`} />
            <div className="px-6 py-5 flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] uppercase tracking-wider font-semibold ${ds.accent}`}>Money Math</p>
                <h1 className={`text-2xl font-bold tracking-tight mt-1 ${ds.heading}`}>Master Deal Template</h1>
              </div>
              <div className={`shrink-0 flex items-center gap-1.5 text-[11px] italic ${t.warning}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Duplicate before editing
              </div>
            </div>
            <div className={`px-6 py-3 border-t ${ds.divider}`}>
              <label className={`block text-[10px] uppercase tracking-wider font-semibold mb-1.5 ${ds.label}`}>Select Deal</label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className={`w-full text-sm px-3 py-2 rounded-lg border outline-none cursor-pointer ${ds.input}`}
              >
                {deals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.listingTitle || "(Untitled deal)"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {deal.url && (
            <a href={deal.url} target="_blank" rel="noopener noreferrer" className={`text-xs underline ${t.link}`}>
              VIEW WEBSITE
            </a>
          )}

          <p className="text-sm font-bold">Edit the Cells Highlighted in Orange</p>

          {/* ── MAIN GRID: left = inputs, right = calculated ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* ══ LEFT COLUMN ══ */}
            <div className="space-y-5">

              {/* Business Info */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <table className="w-full text-xs">
                  <tbody>
                    <tr className={`border-b ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold w-44">Business Name</td>
                      <td className="px-3 py-2" colSpan={2}>
                        <InputField value={state.businessName} onChange={(v) => update("businessName", v)} placeholder="Enter business name" />
                      </td>
                    </tr>
                    <tr className={`border-b ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Location</td>
                      <td className={`px-3 py-2 ${t.value}`} colSpan={2}>{deal.location || "—"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Employees / Business details */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="px-3 py-1.5 text-left w-44" />
                      <th className="px-3 py-1.5 text-center font-semibold w-28">Full Time</th>
                      <th className="px-3 py-1.5 text-center font-semibold w-28">Part Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Number of Employees</td>
                      <td className="px-3 py-2 text-center">
                        <InputField value={state.employeesFT || deal.employees.replace(/\D.*/g, "")} onChange={(v) => update("employeesFT", v)} />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <InputField value={state.employeesPT} onChange={(v) => update("employeesPT", v)} />
                      </td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Years in Business</td>
                      <td className={`px-3 py-2 text-center ${t.value}`} colSpan={2}>{calc.yearsInBusiness || "—"}</td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Type of Business</td>
                      <td className="px-3 py-2" colSpan={2}>
                        <InputField value={state.typeOfBusiness} onChange={(v) => update("typeOfBusiness", v)} placeholder="Enter type" />
                      </td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Need License to Operate</td>
                      <td className="px-3 py-2" colSpan={2}>
                        <select value={state.needLicense} onChange={(e) => update("needLicense", e.target.value)}
                          className={`text-xs px-2 py-1.5 rounded border outline-none focus:ring-1 ${t.editable}`}>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Ask / FF&E / RE / Net */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <table className="w-full text-xs">
                  <tbody>
                    {([
                      ["Ask Amount", fmt(calc.askAmount)],
                      ["FF&E", fmt(calc.ffe)],
                      ["Real Estate", fmt(calc.realEstate)],
                      ["Net Business Price", fmt(calc.netBusinessPrice)],
                    ] as [string, string][]).map(([label, val], i) => (
                      <tr key={label} className={i > 0 ? `border-t ${t.divider}` : ""}>
                        <td className="px-3 py-2 font-semibold w-44">{label}</td>
                        <td className={`px-3 py-2 font-bold ${t.value}`}>{val}</td>
                        {label === "Real Estate" && (
                          <td className={`px-3 py-2 ${t.label}`}>
                            Is the Real Estate Included? {calc.isREIncluded ? "Yes" : "No"}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Revenue History */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={t.tableHead}>
                      <th className="px-3 py-2 text-left font-semibold w-20">Years</th>
                      <th className="px-3 py-2 text-left font-semibold">Revenue</th>
                      <th className="px-3 py-2 text-left font-semibold">Cash Flow/Earnings</th>
                      <th className="px-3 py-2 text-left font-semibold">Annual % Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.revenueYears.map((ry, idx) => {
                      const rev = parseCurrency(ry.revenue);
                      const cf = parseCurrency(ry.cashFlow);
                      const profitPct = rev > 0 ? ((cf / rev) * 100).toFixed(0) + "%" : "0%";
                      return (
                        <tr key={idx} className={`border-t ${t.divider}`}>
                          <td className={`px-3 py-2 font-semibold ${t.value}`}>{ry.year}</td>
                          <td className="px-3 py-2">
                            <InputField value={ry.revenue} onChange={(v) => updateRevenue(idx, "revenue", v)} placeholder="US$0" />
                          </td>
                          <td className="px-3 py-2">
                            <InputField value={ry.cashFlow} onChange={(v) => updateRevenue(idx, "cashFlow", v)} placeholder="US$0" />
                          </td>
                          <td className={`px-3 py-2 ${t.value}`}>{profitPct}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Loan Basis */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={t.tableHead}>
                      <th className="px-3 py-2 text-left font-semibold">Loan Basis</th>
                      <th className="px-3 py-2 text-left font-semibold">Type</th>
                      <th className="px-3 py-2 text-left font-semibold">Annual Interest Rate</th>
                      <th className="px-3 py-2 text-left font-semibold">Loan Term (yrs)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className={`border-t ${t.divider}`}>
                      <td className={`px-3 py-2 font-semibold ${t.value}`}>Net Business Price (no real estate)</td>
                      <td className={`px-3 py-2 ${t.value}`}>SBA</td>
                      <td className="px-3 py-2"><InputField value={state.sbaRateNet} onChange={(v) => update("sbaRateNet", v)} /></td>
                      <td className="px-3 py-2"><InputField value={state.sbaTermNet} onChange={(v) => update("sbaTermNet", v)} /></td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className={`px-3 py-2 font-semibold ${t.value}`}>Blended (Ask Price)</td>
                      <td className={`px-3 py-2 ${t.value}`}>SBA</td>
                      <td className="px-3 py-2"><InputField value={state.sbaRateBlended} onChange={(v) => update("sbaRateBlended", v)} /></td>
                      <td className="px-3 py-2"><InputField value={state.sbaTermBlended} onChange={(v) => update("sbaTermBlended", v)} /></td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className={`px-3 py-2 font-semibold ${t.value}`}>Real estate only</td>
                      <td className={`px-3 py-2 ${t.value}`}>Conventional</td>
                      <td className="px-3 py-2"><InputField value={state.convRate} onChange={(v) => update("convRate", v)} /></td>
                      <td className="px-3 py-2"><InputField value={state.convTerm} onChange={(v) => update("convTerm", v)} /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ══ RIGHT COLUMN ══ */}
            <div className="space-y-5">

              {/* Multiples */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={t.tableHead}>
                      <th className="px-3 py-2 text-left font-semibold">Multiples</th>
                      <th className="px-3 py-2 text-right font-semibold">Ask Amount</th>
                      <th className="px-3 py-2 text-right font-semibold">Net Business Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className={`border-t ${t.divider}`}>
                      <td className={`px-3 py-2 font-semibold ${t.value}`}>3 Year Avg</td>
                      <td className={`px-3 py-2 text-right ${t.value}`}>{calc.mult3Ask.toFixed(1)}</td>
                      <td className={`px-3 py-2 text-right ${t.value}`}>{calc.mult3Net.toFixed(1)}</td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className={`px-3 py-2 font-semibold ${t.value}`}>4 Year Avg</td>
                      <td className={`px-3 py-2 text-right ${t.value}`}>{calc.mult4Ask.toFixed(1)}</td>
                      <td className={`px-3 py-2 text-right ${t.value}`}>{calc.mult4Net.toFixed(1)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Debt Scenario cards */}
              {([
                {
                  title: "Buy Net Business Price (no real estate)",
                  drpm: calc.drpm1, annualDebt: calc.annualDebt1,
                  e3: calc.avg3Earnings, e4: calc.avg4Earnings,
                  eld3: calc.earnLessDebt1_3, eld4: calc.earnLessDebt1_4,
                  p3: calc.avg3Profit, p4: calc.avg4Profit,
                },
                {
                  title: "Buy All Business (Blended or Ask Price)",
                  drpm: calc.drpm2, annualDebt: calc.annualDebt2,
                  e3: calc.avg3Earnings, e4: calc.avg4Earnings,
                  eld3: calc.earnLessDebt2_3, eld4: calc.earnLessDebt2_4,
                  p3: calc.avg3Profit, p4: calc.avg4Profit,
                },
                {
                  title: "Buy All, Net Business Price SBA + Real Estate Conventional",
                  drpm: calc.drpm3, annualDebt: calc.annualDebt3,
                  e3: calc.avg3Earnings, e4: calc.avg4Earnings,
                  eld3: calc.earnLessDebt3_3, eld4: calc.earnLessDebt3_4,
                  p3: calc.avg3Profit, p4: calc.avg4Profit,
                },
              ]).map((scenario) => (
                <div key={scenario.title} className={`border rounded-lg overflow-hidden ${t.card}`}>
                  <div className="bg-gray-700 px-3 py-2">
                    <p className="text-xs font-bold text-white">{scenario.title}</p>
                  </div>
                  <div className="px-3 py-2 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className={t.label}>Debt Ratio per Million</span>
                      <span className={t.valueBold}>{fmt(Math.round(scenario.drpm))}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className={t.label}>Annual Debt Payment</span>
                      <span className={t.valueBold}>{fmt(Math.round(scenario.annualDebt))}</span>
                    </div>
                    <table className="w-full text-xs mt-2">
                      <thead>
                        <tr className={t.tableHead}>
                          <th className="px-2 py-1 text-left" />
                          <th className="px-2 py-1 text-right">Profit</th>
                          <th className="px-2 py-1 text-right">Earnings</th>
                          <th className="px-2 py-1 text-right">Earnings less Debt</th>
                          <th className="px-2 py-1 text-right">Covers Debt?</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          ["3 Year Avg", scenario.p3, scenario.e3, scenario.eld3],
                          ["4 Year Avg", scenario.p4, scenario.e4, scenario.eld4],
                        ] as [string, number, number, number][]).map(([label, profit, earnings, eld]) => (
                          <tr key={label} className={`border-t ${t.divider}`}>
                            <td className={`px-2 py-1 font-semibold ${t.value}`}>{label}</td>
                            <td className={`px-2 py-1 text-right ${t.value}`}>{pct(profit)}</td>
                            <td className={`px-2 py-1 text-right ${t.value}`}>{fmt(Math.round(earnings))}</td>
                            <td className={`px-2 py-1 text-right font-semibold ${eld < 0 ? t.negative : t.positive}`}>{fmt(Math.round(eld))}</td>
                            <td className={`px-2 py-1 text-right font-bold ${eld >= 0 ? t.positive : t.negative}`}>{eld >= 0 ? "Yes" : "No"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ══════ DEAL STRUCTURE MATH & SELLER FINANCING ══════ */}
          <div className="bg-blue-500 px-6 py-3 rounded-lg">
            <h2 className="text-lg font-bold text-white">Deal Structure Math & Seller Financing Breakdown</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* LEFT: Equity, FF&E, Seller Config, Broker */}
            <div className="space-y-5">

              {/* Equity Split */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">Equity Split Calculations</p>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className={t.tableHead}>
                      <th className="px-3 py-1.5 text-right font-semibold">Purchase Price</th>
                      <th className="px-3 py-1.5 text-right font-semibold">Equity</th>
                      <th className="px-3 py-1.5 text-left font-semibold">Holder</th>
                    </tr>
                  </thead>
                  <tbody>
                    {([
                      [calc.purchaseMe, state.equityMe, "Me", "equityMe"],
                      [calc.purchaseP1, state.equityPartner1, "Partner / Investor", "equityPartner1"],
                      [calc.purchaseP2, state.equityPartner2, "Partner / Investor 2", "equityPartner2"],
                    ] as [number, string, string, keyof MoneyMathState][]).map(([price, eqVal, holder, key]) => (
                      <tr key={holder} className={`border-t ${t.divider}`}>
                        <td className={`px-3 py-2 text-right font-semibold ${t.value}`}>{fmt(Math.round(price as number))}</td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <input
                              type="text"
                              value={eqVal as string}
                              onChange={(e) => update(key, e.target.value)}
                              className={`w-12 text-xs text-right px-1 py-1 rounded border outline-none focus:ring-1 ${t.editable}`}
                            />
                            <span className={t.value}>%</span>
                          </div>
                        </td>
                        <td className={`px-3 py-2 ${t.value}`}>{holder}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* FF&E Included */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">FF&E Included?</p>
                </div>
                <div className="px-3 py-3 flex items-center gap-3">
                  <span className={`text-xs font-semibold ${t.value}`}>Include Equipment in Purchase?</span>
                  <button
                    onClick={() => update("includeFFE", !state.includeFFE)}
                    className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                      state.includeFFE ? "bg-green-700/80 text-green-100" : "bg-gray-600 text-gray-300"
                    }`}
                  >
                    {state.includeFFE ? "TRUE" : "FALSE"}
                  </button>
                </div>
              </div>

              {/* Seller Finance Config */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">Seller Finance Configuration</p>
                </div>
                <table className="w-full text-xs">
                  <tbody>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Seller Finance Amount:</td>
                      <td className="px-3 py-2 w-20">
                        <div className="flex items-center gap-1">
                          <InputField value={state.sellerFinancePct} onChange={(v) => update("sellerFinancePct", v)} />
                          <span className={t.value}>%</span>
                        </div>
                      </td>
                      <td className={`px-3 py-2 font-bold ${t.value}`}>{fmt(Math.round(calc.sfAmount))}</td>
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Seller Finance Interest Rate:</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1">
                          <InputField value={state.sellerFinanceRate} onChange={(v) => update("sellerFinanceRate", v)} />
                          <span className={t.value}>%</span>
                        </div>
                      </td>
                      <td />
                    </tr>
                    <tr className={`border-t ${t.divider}`}>
                      <td className="px-3 py-2 font-semibold">Seller Finance Term (yrs):</td>
                      <td className="px-3 py-2">
                        <InputField value={state.sellerFinanceTerm} onChange={(v) => update("sellerFinanceTerm", v)} />
                      </td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Broker Contact */}
              <div className="space-y-1 px-1">
                <p className={`text-sm font-bold ${t.value}`}>Broker Contact</p>
                <p className={`text-sm ${t.value}`}>{deal.agentName || "—"}</p>
                <p className={`text-sm ${t.value}`}>{deal.agentPhone || "—"}</p>
              </div>
            </div>

            {/* RIGHT: Financial Split + 3 scenarios */}
            <div className="space-y-5">

              {/* Financial Split Overview */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">Financial Split Overview</p>
                </div>
                <div className="grid grid-cols-3 gap-0 text-xs">
                  {([
                    ["Seller Finance Amount", calc.sfAmount],
                    ["SBA Loan Amount", calc.sbaLoanAmount],
                    ["Total Debt", calc.totalDebt],
                  ] as [string, number][]).map(([label, val]) => (
                    <div key={label} className={`px-3 py-3 border-r last:border-r-0 ${t.divider}`}>
                      <p className={t.label}>{label}</p>
                      <p className={`text-sm font-bold mt-1 ${t.value}`}>{fmt(Math.round(val))}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Seller Finance + SBA (No Freeze) */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">Seller Finance + SBA (No Freeze)</p>
                </div>
                <div className="grid grid-cols-3 text-xs">
                  {([
                    ["Seller Finance Payments", calc.sfAnnualPayment],
                    ["SBA Loan Payments", calc.sbaAnnualPayment],
                    ["Total Payments (Annual)", calc.totalPaymentsNoFreeze],
                  ] as [string, number][]).map(([label, val]) => (
                    <div key={label} className={`px-3 py-3 border-r last:border-r-0 ${t.divider}`}>
                      <p className={t.label}>{label}</p>
                      <p className={`text-sm font-bold mt-1 ${t.value}`}>{fmt(Math.round(val))}</p>
                    </div>
                  ))}
                </div>
                <div className={`grid grid-cols-2 text-xs border-t ${t.divider}`}>
                  <div className={`px-3 py-3 border-r ${t.divider}`}>
                    <p className={t.label}>SBA 10% Seller Down Payment</p>
                    <p className={`text-sm font-bold mt-1 ${t.value}`}>{fmt(0)}</p>
                  </div>
                  <div className="px-3 py-3">
                    <p className={t.label}>Net Earnings (Annual)</p>
                    <p className={`text-sm font-bold mt-1 ${calc.netEarningsNoFreeze < 0 ? t.negative : t.positive}`}>
                      {fmt(Math.round(calc.netEarningsNoFreeze))}
                    </p>
                  </div>
                </div>
              </div>

              {/* Seller Finance 2yr Interest Only + SBA */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">Seller Finance with 2-Years Interest Only + SBA</p>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 text-xs">
                  {([
                    ["Annual Interest Only Payments on Seller Finance for 2 years", calc.sfInterestOnlyAnnual],
                    ["Monthly Interest Only Payments on Seller Finance for 2 years", calc.sfInterestOnlyMonthly],
                    ["Total Payments (Annual)", calc.totalPayments2yrIO],
                    ["Net Earnings (Annual)", calc.netEarnings2yrIO],
                  ] as [string, number][]).map(([label, val], i) => (
                    <div key={label} className={`px-3 py-3 border-r last:border-r-0 ${t.divider}`}>
                      <p className={t.label}>{label}</p>
                      <p className={`text-sm font-bold mt-1 ${i >= 3 && val < 0 ? t.negative : t.value}`}>
                        {fmt(Math.round(val))}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Seller Finance 2yr Frozen + SBA */}
              <div className={`border rounded-lg overflow-hidden ${t.card}`}>
                <div className="bg-gray-700 px-3 py-2">
                  <p className="text-xs font-bold text-white underline">Seller Finance with 2-Years Frozen Payments + SBA</p>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 text-xs">
                  {([
                    ["Annual Frozen Payments on Seller Finance for 2 years", 0],
                    ["Monthly Frozen Payments on Seller Finance for 2 years", 0],
                    ["Total Payments (Annual)", calc.totalPaymentsFrozen],
                    ["Net Earnings (Annual)", calc.netEarningsFrozen],
                  ] as [string, number][]).map(([label, val], i) => (
                    <div key={label} className={`px-3 py-3 border-r last:border-r-0 ${t.divider}`}>
                      <p className={t.label}>{label}</p>
                      <p className={`text-sm font-bold mt-1 ${i >= 3 && val < 0 ? t.negative : t.value}`}>
                        {fmt(Math.round(val))}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="bg-blue-500 px-6 py-3 rounded-lg">
            <h2 className="text-lg font-bold text-white">NOTES</h2>
          </div>
          <div className={`border rounded-lg px-4 py-3 ${t.card}`}>
            <p className={`text-xs font-bold mb-1 ${t.label}`}>LISTING NOTES</p>
            <p className={`text-sm ${t.value}`}>{deal.notes || "—"}</p>
          </div>

        </div>
      </div>
    </AppShell>
  );
}
