"use client";

import { useState } from "react";
import AppShell from "../app-shell";
import { useDeals } from "../deals-context";
import { designSystem } from "../theme";

export default function DashboardPage() {
  const { deals, dark } = useDeals();
  const [selectedId, setSelectedId] = useState<string>(deals[0]?.id ?? "");
  const ds = designSystem(dark);

  const deal = deals.find((d) => d.id === selectedId) ?? deals[0];

  if (!deal) {
    return (
      <AppShell>
        <div className="flex-1 flex items-center justify-center">
          <div className={`text-center px-8 py-12 rounded-2xl border ${ds.card}`}>
            <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${ds.brandMark}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-6h13M9 11V5a2 2 0 012-2h9a2 2 0 012 2v14a2 2 0 01-2 2h-9a2 2 0 01-2-2v-2" />
              </svg>
            </div>
            <h3 className={`text-lg font-bold ${ds.heading}`}>No deals yet</h3>
            <p className={`text-sm mt-1 ${ds.emptyText}`}>Add deals in Saved Listings to see them here.</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto py-8 px-6 space-y-6">
          {/* Hero card */}
          <div className={`relative overflow-hidden rounded-2xl border ${ds.card}`}>
            {/* Gradient accent strip */}
            <div className={`h-1 ${ds.tabIndicator}`} />

            {/* Hero header */}
            <div className="px-7 py-6 flex items-start justify-between gap-6">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[10px] uppercase tracking-wider font-semibold ${ds.accent}`}>Deal Analyzer</span>
                  <span className={`text-[10px] ${ds.muted}`}>&middot;</span>
                  <span className={`text-[10px] uppercase tracking-wider ${ds.muted}`}>Read-only view</span>
                </div>
                <h1 className={`text-2xl font-bold tracking-tight truncate ${ds.heading}`}>{deal.listingTitle || "(Untitled)"}</h1>
                <p className={`text-sm mt-1 ${ds.headerSubtle}`}>{deal.location || "—"}</p>
              </div>
              {deal.url && (
                <a
                  href={deal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`shrink-0 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${ds.btnSecondary}`}
                >
                  View Listing
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              )}
            </div>

            {/* Selector */}
            <div className={`px-7 py-3 border-t ${ds.divider}`}>
              <label className={`block text-[10px] uppercase tracking-wider font-semibold mb-1.5 ${ds.label}`}>
                Switch Deal
              </label>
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

            {/* Hero KPIs */}
            <div className={`grid grid-cols-2 border-t ${ds.divider}`}>
              <div className={`px-7 py-5 border-r ${ds.divider}`}>
                <p className={ds.labelSmall}>Asking Price</p>
                <p className={`text-2xl mt-1 ${ds.accentStrong} font-bold`}>{deal.askingPrice || "N/A"}</p>
              </div>
              <div className="px-7 py-5">
                <p className={ds.labelSmall}>Cash Flow</p>
                <p className={`text-2xl mt-1 ${ds.accentStrong} font-bold`}>{deal.cashFlow || "N/A"}</p>
              </div>
            </div>
          </div>

          {/* Financials grid */}
          <div className={`rounded-2xl border overflow-hidden ${ds.card}`}>
            <div className={`px-6 py-3 border-b ${ds.cardHeader}`}>
              <h3 className={`text-[11px] font-semibold uppercase tracking-wider ${ds.cardHeaderText}`}>Financial Summary</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-transparent">
              {[
                ["Gross Revenue", deal.grossRevenue],
                ["EBITDA", deal.ebita],
                ["FF&E", deal.ffAndE],
                ["Inventory", deal.inventory],
                ["Real Estate", deal.realEstate],
                ["Established", deal.yearEstablished],
                ["Sales Multiple", deal.salesMultiple],
                ["Debt Service /yr", deal.debtService],
                ["Net Profit /yr", deal.netProfit],
                ["Profit Margin", deal.profitMargin],
                ["Cash-on-Cash", deal.cashOnCashReturn],
                ["Employees", deal.employees],
                ["FF&E Tax Deduction", deal.ffAndETaxDeduction],
                ["Real Estate Tax Deduction", deal.realEstateTaxDeduction],
              ].map(([label, value]) => (
                <div key={label} className={`px-5 py-4 border-b border-r ${ds.divider}`}>
                  <p className={ds.labelSmall}>{label}</p>
                  <p className={`text-sm mt-1 font-semibold ${value ? ds.value : ds.muted}`}>
                    {value || "N/A"}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Agent & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`rounded-2xl border p-6 ${ds.card}`}>
              <h3 className={`text-[11px] font-semibold uppercase tracking-wider mb-3 ${ds.cardHeaderText}`}>Agent Info</h3>
              <div className="space-y-3">
                <div>
                  <p className={ds.labelSmall}>Name</p>
                  <p className={`text-sm mt-0.5 ${ds.value}`}>{deal.agentName || "N/A"}</p>
                </div>
                <div>
                  <p className={ds.labelSmall}>Phone</p>
                  <p className={`text-sm mt-0.5 ${ds.value}`}>{deal.agentPhone || "N/A"}</p>
                </div>
              </div>
            </div>

            <div className={`rounded-2xl border p-6 ${ds.card}`}>
              <h3 className={`text-[11px] font-semibold uppercase tracking-wider mb-3 ${ds.cardHeaderText}`}>Notes</h3>
              <p className={`text-sm whitespace-pre-wrap ${deal.notes ? ds.value : ds.muted}`}>
                {deal.notes || "No notes for this listing."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
