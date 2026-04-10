"use client";

import { useState } from "react";
import AppShell from "../app-shell";
import {
  useDeals,
  DEAL_FLOW_STAGES,
  DealFlowStage,
  createEmptyFlowEntry,
} from "../deals-context";
import { designSystem } from "../theme";

function flowTheme(dark: boolean) {
  return {
    rowEven: dark ? "#0f1117" : "#ffffff",
    rowOdd: dark ? "#0a0d13" : "#f8fafc",
    rowHover: dark ? "hover:bg-emerald-950/20" : "hover:bg-emerald-50/50",
    rowNum: dark ? "text-slate-600" : "text-slate-400",
    border: dark ? "border-gray-800/50" : "border-slate-200/80",
    cell: dark ? "text-slate-300" : "text-slate-700",
    cellEmpty: dark ? "text-slate-700" : "text-slate-300",
    placeholder: dark ? "text-slate-800" : "text-slate-300",
    link: dark ? "text-sky-400 hover:text-sky-300" : "text-sky-600 hover:text-sky-700",
    toggleFalse: dark
      ? "bg-gray-800/60 text-slate-500 border border-gray-700/60 hover:bg-gray-800"
      : "bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200",
    toggleTrue: dark
      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20"
      : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100",
    note: dark ? "text-amber-400/70" : "text-amber-600/80",
    inputBg: dark
      ? "bg-slate-900 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600/60"
      : "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-400 shadow-sm",
    sectionHeader: dark
      ? "bg-gradient-to-r from-slate-900 via-slate-900 to-slate-900 text-slate-300 border-b border-slate-800"
      : "bg-gradient-to-r from-slate-100 via-slate-50 to-slate-50 text-slate-700 border-b border-slate-200",
    stageHeader: dark
      ? "bg-gradient-to-r from-amber-950/50 via-orange-950/30 to-gray-900 text-amber-300 border-b border-amber-900/40"
      : "bg-gradient-to-r from-amber-50 via-orange-50 to-slate-50 text-amber-800 border-b border-amber-100",
  };
}

export default function DealFlowPage() {
  const { deals, dealFlow, setDealFlow, dark, toast } = useDeals();
  const t = flowTheme(dark);
  const ds = designSystem(dark);

  // Ensure every deal has a flow entry
  const flowMap = new Map(dealFlow.map((f) => [f.dealId, f]));
  const rows = deals.map((deal) => {
    const entry = flowMap.get(deal.id) ?? createEmptyFlowEntry(deal.id);
    return { deal, entry };
  });

  const toggleStage = (dealId: string, stage: DealFlowStage) => {
    setDealFlow((prev) => {
      const existing = prev.find((f) => f.dealId === dealId);
      if (existing) {
        return prev.map((f) =>
          f.dealId === dealId
            ? { ...f, stages: { ...f.stages, [stage]: !f.stages[stage] } }
            : f
        );
      }
      const newEntry = createEmptyFlowEntry(dealId);
      newEntry.stages[stage] = true;
      return [...prev, newEntry];
    });
  };

  const updateBusinessName = (dealId: string, name: string) => {
    setDealFlow((prev) => {
      const existing = prev.find((f) => f.dealId === dealId);
      if (existing) {
        return prev.map((f) =>
          f.dealId === dealId ? { ...f, businessName: name } : f
        );
      }
      return [...prev, { ...createEmptyFlowEntry(dealId), businessName: name }];
    });
  };

  const emptyCount = Math.max(0, 10 - rows.length);

  return (
    <AppShell>
      {/* Note banner */}
      <div className="px-6 py-4 shrink-0">
        <div className={`flex items-start gap-2 text-xs rounded-lg px-3 py-2 border ${dark ? "bg-amber-950/20 border-amber-900/40" : "bg-amber-50 border-amber-200"}`}>
          <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 mt-0.5 ${t.note}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className={`italic ${t.note}`}>
            <strong className="font-semibold not-italic">Note:</strong> Listing Title and Net Profit / SDE are dynamic fields pulled from Saved Listings. Business Name is added manually at the CIM stage.
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-auto flex-1 px-6 pb-6">
        <div className={`rounded-xl overflow-hidden border ${ds.card}`}>
          <table className="border-collapse text-xs w-full" style={{ minWidth: "max-content" }}>
            <thead>
              <tr className="sticky top-0 z-10">
                {/* Row number */}
                <th className={`px-3 py-3 text-left font-semibold uppercase tracking-wider text-[10px] w-8 ${t.sectionHeader}`}>#</th>

                {/* Dynamic columns */}
                <th className={`px-3 py-3 text-left font-semibold whitespace-nowrap ${t.sectionHeader}`} style={{ minWidth: "280px" }}>
                  <div className="flex items-center gap-1.5">
                    <span className="uppercase tracking-wider text-[10px]">Listing Title</span>
                    <span className="text-[9px] font-normal opacity-60 normal-case">Dynamic</span>
                  </div>
                </th>
                <th className={`px-3 py-3 text-left font-semibold whitespace-nowrap ${t.sectionHeader}`} style={{ minWidth: "180px" }}>
                  <div className="flex items-center gap-1.5">
                    <span className="uppercase tracking-wider text-[10px]">Business Name</span>
                    <span className="text-[9px] font-normal opacity-60 normal-case">at CIM</span>
                  </div>
                </th>
                <th className={`px-3 py-3 text-left font-semibold whitespace-nowrap ${t.sectionHeader}`} style={{ minWidth: "120px" }}>
                  <div className="flex items-center gap-1.5">
                    <span className="uppercase tracking-wider text-[10px]">Net Profit / SDE</span>
                    <span className="text-[9px] font-normal opacity-60 normal-case">Dynamic</span>
                  </div>
                </th>

                {/* Stage columns (amber header) */}
                {DEAL_FLOW_STAGES.map((stage) => (
                  <th
                    key={stage.key}
                    className={`px-3 py-3 text-center font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap ${t.stageHeader}`}
                    style={{ minWidth: "110px" }}
                  >
                    {stage.label}
                  </th>
                ))}
              </tr>
            </thead>
          <tbody>
            {rows.map(({ deal, entry }, idx) => (
              <tr
                key={deal.id}
                className={`transition-colors ${t.rowHover}`}
                style={{ backgroundColor: idx % 2 === 0 ? t.rowEven : t.rowOdd }}
              >
                {/* Row number */}
                <td className={`px-3 py-1.5 border-r text-center ${t.rowNum} ${t.border}`}>
                  {idx + 1}
                </td>

                {/* Listing Title (dynamic from deal) */}
                <td className={`px-3 py-1.5 border-r ${t.border}`} style={{ maxWidth: "280px" }}>
                  {deal.url ? (
                    <a
                      href={deal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`block truncate underline ${t.link}`}
                      title={deal.listingTitle}
                    >
                      {deal.listingTitle}
                    </a>
                  ) : (
                    <span className="block truncate" title={deal.listingTitle}>
                      {deal.listingTitle || <span className={t.cellEmpty}>—</span>}
                    </span>
                  )}
                </td>

                {/* Business Name (manual) */}
                <td className={`px-3 py-1.5 border-r ${t.border}`}>
                  <input
                    type="text"
                    value={entry.businessName}
                    onChange={(e) => updateBusinessName(deal.id, e.target.value)}
                    placeholder="Enter at CIM..."
                    className={`w-full text-xs px-2 py-1 rounded border outline-none focus:ring-1 focus:ring-emerald-500 ${t.inputBg}`}
                  />
                </td>

                {/* Net Profit / SDE (dynamic from deal) */}
                <td className={`px-3 py-1.5 border-r whitespace-nowrap ${t.border} ${t.cell}`}>
                  {deal.netProfit || <span className={t.cellEmpty}>N/A</span>}
                </td>

                {/* Pipeline stage toggles */}
                {DEAL_FLOW_STAGES.map((stage) => (
                  <td key={stage.key} className={`px-3 py-1.5 border-r text-center ${t.border}`}>
                    <button
                      onClick={() => toggleStage(deal.id, stage.key)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide transition-all ${
                        entry.stages[stage.key] ? t.toggleTrue : t.toggleFalse
                      }`}
                    >
                      {entry.stages[stage.key] ? "TRUE" : "FALSE"}
                    </button>
                  </td>
                ))}
              </tr>
            ))}

            {/* Empty placeholder rows */}
            {Array.from({ length: emptyCount }).map((_, i) => (
              <tr
                key={`empty-${i}`}
                style={{ backgroundColor: (rows.length + i) % 2 === 0 ? t.rowEven : t.rowOdd }}
              >
                <td className={`px-3 py-1.5 border-r text-center ${t.border} ${t.placeholder}`}>
                  {rows.length + i + 1}
                </td>
                {/* 3 info cols + 8 stage cols = 11 */}
                {Array.from({ length: 11 }).map((_, j) => (
                  <td key={j} className={`px-3 py-1.5 border-r ${t.border}`}>
                    <span className={t.placeholder}>·</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-green-700 text-white px-5 py-3 rounded-lg shadow-2xl text-sm font-medium z-50">
          {toast}
        </div>
      )}
    </AppShell>
  );
}
