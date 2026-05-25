"use client";

import { useEffect, useState } from "react";
import AppShell from "./app-shell";
import { useDeals, Deal } from "./deals-context";
import { designSystem, DesignSystem } from "./theme";

function parsePastedText(text: string): Deal | null {
  const fields = text.split("\t").map((f) => f.trim());
  if (fields.length < 3) return null;
  return {
    id: crypto.randomUUID(),
    interested: false,
    listingTitle:            fields[0]  ?? "",
    location:                fields[1]  ?? "",
    url:                     fields[2]  ?? "",
    askingPrice:             fields[3]  ?? "",
    cashFlow:                fields[4]  ?? "",
    grossRevenue:            fields[5]  ?? "",
    ebita:                   fields[6]  ?? "",
    ffAndE:                  fields[7]  ?? "",
    inventory:               fields[8]  ?? "",
    realEstate:              fields[9]  ?? "",
    yearEstablished:         fields[10] ?? "",
    salesMultiple:           fields[11] ?? "",
    debtService:             fields[12] ?? "",
    netProfit:               fields[13] ?? "",
    profitMargin:            fields[14] ?? "",
    cashOnCashReturn:        fields[15] ?? "",
    ffAndETaxDeduction:      fields[16] ?? "",
    realEstateTaxDeduction:  fields[17] ?? "",
    employees:               fields[18] ?? "",
    agentName:               fields[19] ?? "",
    agentPhone:              fields[20] ?? "",
    notes:                   fields[21] ?? "",
  };
}

function dealToTabString(deal: Deal): string {
  return [
    deal.listingTitle, deal.location, deal.url, deal.askingPrice, deal.cashFlow,
    deal.grossRevenue, deal.ebita, deal.ffAndE, deal.inventory, deal.realEstate,
    deal.yearEstablished, deal.salesMultiple, deal.debtService, deal.netProfit,
    deal.profitMargin, deal.cashOnCashReturn, deal.ffAndETaxDeduction,
    deal.realEstateTaxDeduction, deal.employees, deal.agentName, deal.agentPhone,
    deal.notes,
  ].join("\t");
}

const isEmptyValue = (v: string) => !v || v.trim() === "" || v.trim().toUpperCase() === "N/A";

export default function Home() {
  const { deals, setDeals, dark, toast, showToast } = useDeals();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const ds = designSystem(dark);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement) return;

      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (!text.trim()) return;

      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      const newDeals: Deal[] = [];
      for (const line of lines) {
        const deal = parsePastedText(line);
        if (deal) newDeals.push(deal);
      }

      if (newDeals.length === 0) {
        showToast("No valid data found. Copy tab-separated deal data.");
        return;
      }

      setDeals((prev) => [...prev, ...newDeals]);
      showToast(`Added ${newDeals.length} listing${newDeals.length > 1 ? "s" : ""}!`);
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [showToast, setDeals]);

  const toggleInterested = (id: string) =>
    setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, interested: !d.interested } : d)));

  const removeRow = (id: string) =>
    setDeals((prev) => prev.filter((d) => d.id !== id));

  const copyRow = async (deal: Deal) => {
    const text = dealToTabString(deal);
    await navigator.clipboard.writeText(text);
    setCopiedId(deal.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const starredCount = deals.filter((d) => d.interested).length;

  return (
    <AppShell>
      {/* Toolbar */}
      <div className="px-6 py-4 flex items-center justify-between gap-3 shrink-0 flex-wrap">
        <div className="flex items-center gap-2.5">
          <h2 className={`text-base font-semibold ${ds.heading}`}>Saved Listings</h2>
          <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${ds.pillFalse}`}>
            {deals.length} total
          </span>
          {starredCount > 0 && (
            <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${ds.pillTrue}`}>
              <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.364 1.118l1.286 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.447a1 1 0 00-1.176 0l-3.368 2.447c-.784.57-1.838-.197-1.539-1.118l1.286-3.957a1 1 0 00-.364-1.118L2.052 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
              </svg>
              {starredCount} starred
            </span>
          )}
        </div>
        <div className={`text-[11px] border rounded-lg px-3 py-1.5 flex items-center gap-2 ${ds.btnSecondary}`}>
          <svg className={`w-3.5 h-3.5 ${ds.accent}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          <span>Paste tab-separated data anywhere</span>
          <kbd className={`px-1.5 py-0.5 rounded font-mono text-[10px] ml-1 ${dark ? "bg-slate-800 border border-slate-700 text-slate-300" : "bg-slate-100 border border-slate-200 text-slate-600"}`}>⌘V</kbd>
        </div>
      </div>

      {/* Cards or empty state */}
      <div className="overflow-auto flex-1 px-6 pb-8">
        {deals.length === 0 ? (
          <EmptyState ds={ds} dark={dark} />
        ) : (
          <div className="grid gap-5 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {deals.map((deal) => (
              <DealCard
                key={deal.id}
                deal={deal}
                ds={ds}
                dark={dark}
                copied={copiedId === deal.id}
                onToggleInterested={() => toggleInterested(deal.id)}
                onCopy={() => copyRow(deal)}
                onRemove={() => removeRow(deal.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white px-5 py-3 rounded-xl shadow-2xl shadow-emerald-500/30 text-sm font-medium z-50 border border-emerald-400/30">
          {toast}
        </div>
      )}
    </AppShell>
  );
}

function EmptyState({ ds, dark }: { ds: DesignSystem; dark: boolean }) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className={`text-center px-10 py-14 rounded-2xl border max-w-md ${ds.card}`}>
        <div className={`w-16 h-16 mx-auto mb-5 rounded-2xl flex items-center justify-center ${ds.brandMark}`}>
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
        <h3 className={`text-lg font-bold ${ds.heading}`}>No listings yet</h3>
        <p className={`text-sm mt-2 ${ds.emptyText}`}>
          Copy tab-separated deal data from a spreadsheet and paste anywhere on this page.
        </p>
        <div className={`mt-5 inline-flex items-center gap-2 text-[11px] px-3 py-1.5 rounded-lg border ${ds.btnSecondary}`}>
          <kbd className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${dark ? "bg-slate-800 border border-slate-700 text-slate-300" : "bg-slate-100 border border-slate-200 text-slate-600"}`}>⌘V</kbd>
          <span>or</span>
          <kbd className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${dark ? "bg-slate-800 border border-slate-700 text-slate-300" : "bg-slate-100 border border-slate-200 text-slate-600"}`}>Ctrl+V</kbd>
        </div>
      </div>
    </div>
  );
}

type DealCardProps = {
  deal: Deal;
  ds: DesignSystem;
  dark: boolean;
  copied: boolean;
  onToggleInterested: () => void;
  onCopy: () => void;
  onRemove: () => void;
};

function DealCard({ deal, ds, dark, copied, onToggleInterested, onCopy, onRemove }: DealCardProps) {
  const Stat = ({ label, value }: { label: string; value: string }) => {
    const empty = isEmptyValue(value);
    return (
      <div className="min-w-0">
        <div className={`text-[9px] uppercase tracking-wider font-semibold ${ds.label}`}>{label}</div>
        <div className={`text-[12.5px] mt-0.5 font-semibold truncate ${empty ? ds.muted : ds.value}`} title={value}>
          {empty ? "—" : value}
        </div>
      </div>
    );
  };

  return (
    <article className={`group relative rounded-2xl border overflow-hidden transition-all flex flex-col ${ds.card} ${ds.cardHover}`}>
      {/* Top accent — emerald when starred */}
      <div className={`h-1 transition-opacity ${deal.interested ? ds.tabIndicator : "opacity-0"}`} />

      {/* Header */}
      <div className="px-5 pt-4 pb-3 flex gap-3 items-start">
        <button
          onClick={onToggleInterested}
          className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
            deal.interested
              ? dark
                ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                : "bg-emerald-100 text-emerald-600 hover:bg-emerald-200"
              : dark
                ? "bg-slate-800/60 text-slate-500 hover:text-emerald-400 hover:bg-slate-800"
                : "bg-slate-100 text-slate-400 hover:text-emerald-500 hover:bg-slate-200"
          }`}
          title={deal.interested ? "Starred" : "Star this listing"}
          aria-label={deal.interested ? "Remove star" : "Star listing"}
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill={deal.interested ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.364 1.118l1.286 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.447a1 1 0 00-1.176 0l-3.368 2.447c-.784.57-1.838-.197-1.539-1.118l1.286-3.957a1 1 0 00-.364-1.118L2.052 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <h3 className={`text-[14px] leading-snug font-bold line-clamp-2 ${ds.heading}`} title={deal.listingTitle}>
            {deal.listingTitle || <span className={ds.muted}>(Untitled deal)</span>}
          </h3>
          <div className={`text-[11.5px] mt-1 flex items-center gap-1 ${ds.headerSubtle}`}>
            <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="truncate" title={deal.location}>
              {deal.location || <span className={ds.muted}>—</span>}
            </span>
          </div>
        </div>
      </div>

      {/* Hero stats: asking + cash flow */}
      <div className={`grid grid-cols-2 border-y ${ds.divider}`}>
        <div className={`px-5 py-3 border-r ${ds.divider}`}>
          <div className={ds.labelSmall}>Asking Price</div>
          <div className={`text-[17px] mt-0.5 font-bold tracking-tight ${isEmptyValue(deal.askingPrice) ? ds.muted : ds.accentStrong}`}>
            {isEmptyValue(deal.askingPrice) ? "—" : deal.askingPrice}
          </div>
        </div>
        <div className="px-5 py-3">
          <div className={ds.labelSmall}>Cash Flow</div>
          <div className={`text-[17px] mt-0.5 font-bold tracking-tight ${isEmptyValue(deal.cashFlow) ? ds.muted : ds.accentStrong}`}>
            {isEmptyValue(deal.cashFlow) ? "—" : deal.cashFlow}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="px-5 py-4 grid grid-cols-3 gap-x-3 gap-y-3">
        <Stat label="Gross Rev." value={deal.grossRevenue} />
        <Stat label="EBITDA" value={deal.ebita} />
        <Stat label="Multiple" value={deal.salesMultiple} />
        <Stat label="Net Profit" value={deal.netProfit} />
        <Stat label="Margin" value={deal.profitMargin} />
        <Stat label="CoC Return" value={deal.cashOnCashReturn} />
        <Stat label="Debt /yr" value={deal.debtService} />
        <Stat label="Established" value={deal.yearEstablished} />
        <Stat label="Employees" value={deal.employees} />
        <Stat label="FF&E" value={deal.ffAndE} />
        <Stat label="Inventory" value={deal.inventory} />
        <Stat label="Real Estate" value={deal.realEstate} />
        <Stat label="FF&E Deduction" value={deal.ffAndETaxDeduction} />
        <div className="col-span-2">
          <Stat label="Real Estate Deduction" value={deal.realEstateTaxDeduction} />
        </div>
      </div>

      {/* Agent + notes block */}
      <div className={`px-5 py-3 border-t space-y-2.5 ${ds.divider}`}>
        <div className="flex items-start gap-2">
          <svg className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${ds.muted}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <div className="text-[12px] min-w-0 flex-1">
            <div className={`font-medium truncate ${isEmptyValue(deal.agentName) ? ds.muted : ds.value}`}>
              {isEmptyValue(deal.agentName) ? "No agent" : deal.agentName}
            </div>
            {!isEmptyValue(deal.agentPhone) && (
              <div className={`text-[11px] truncate ${ds.headerSubtle}`}>{deal.agentPhone}</div>
            )}
          </div>
        </div>
        {!isEmptyValue(deal.notes) && (
          <div className="flex items-start gap-2">
            <svg className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${ds.muted}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className={`text-[11.5px] line-clamp-2 ${ds.headerSubtle}`}>{deal.notes}</p>
          </div>
        )}
      </div>

      {/* Footer: link + actions */}
      <div className={`mt-auto px-5 py-2.5 border-t flex items-center justify-between ${ds.cardHeader}`}>
        {!isEmptyValue(deal.url) ? (
          <a
            href={deal.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`text-[11px] font-semibold inline-flex items-center gap-1 ${ds.link}`}
          >
            View listing
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        ) : (
          <span className={`text-[11px] ${ds.muted}`}>No link</span>
        )}
        <div className="flex items-center gap-0.5">
          <button
            onClick={onCopy}
            className={`p-1.5 rounded-md transition-colors ${dark ? "text-slate-500 hover:text-sky-400 hover:bg-slate-800" : "text-slate-400 hover:text-sky-600 hover:bg-slate-100"}`}
            title="Copy as tab-separated row"
            aria-label="Copy"
          >
            {copied ? (
              <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
          <button
            onClick={onRemove}
            className={`p-1.5 rounded-md transition-colors ${dark ? "text-slate-500 hover:text-rose-400 hover:bg-slate-800" : "text-slate-400 hover:text-rose-500 hover:bg-slate-100"}`}
            title="Remove listing"
            aria-label="Remove"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
