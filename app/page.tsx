"use client";

import { useEffect, useState } from "react";
import AppShell from "./app-shell";
import { useDeals, Deal } from "./deals-context";
import { designSystem } from "./theme";

const COLUMNS: { key: keyof Deal; label: string; width: string }[] = [
  { key: "interested",           label: "Interested",                width: "100px" },
  { key: "listingTitle",         label: "Listing Title",             width: "300px" },
  { key: "location",             label: "Location",                  width: "190px" },
  { key: "url",                  label: "URL",                       width: "190px" },
  { key: "askingPrice",          label: "Asking Price",              width: "115px" },
  { key: "cashFlow",             label: "Cash Flow",                 width: "105px" },
  { key: "grossRevenue",         label: "Gross Revenue",             width: "125px" },
  { key: "ebita",                label: "EBITA",                     width: "105px" },
  { key: "ffAndE",               label: "FF&E",                      width: "105px" },
  { key: "inventory",            label: "Inventory",                 width: "105px" },
  { key: "realEstate",           label: "Real Estate",               width: "105px" },
  { key: "yearEstablished",      label: "Established",               width: "90px"  },
  { key: "salesMultiple",        label: "Sales Multiple",            width: "105px" },
  { key: "debtService",          label: "Debt Service",              width: "105px" },
  { key: "netProfit",            label: "Net Profit",                width: "105px" },
  { key: "profitMargin",         label: "Profit Margin",             width: "105px" },
  { key: "cashOnCashReturn",     label: "Cash-on-cash Return",       width: "140px" },
  { key: "ffAndETaxDeduction",   label: "FF&E Tax Deduction",        width: "140px" },
  { key: "realEstateTaxDeduction", label: "Real Estate Tax Deduction", width: "175px" },
  { key: "employees",            label: "Employees",                 width: "100px" },
  { key: "agentName",            label: "Agent Name",                width: "130px" },
  { key: "agentPhone",           label: "Agent Phone",               width: "125px" },
  { key: "notes",                label: "Notes",                     width: "160px" },
];

const TEXT_KEYS: (keyof Deal)[] = [
  "askingPrice", "cashFlow", "grossRevenue", "ebita", "ffAndE",
  "inventory", "realEstate", "yearEstablished", "salesMultiple",
  "debtService", "netProfit", "profitMargin", "cashOnCashReturn",
  "ffAndETaxDeduction", "realEstateTaxDeduction", "employees",
  "agentName", "agentPhone", "notes",
];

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

function tableTheme(dark: boolean) {
  return {
    kbdOuter: dark
      ? "bg-gray-900/60 border-gray-800 text-slate-400"
      : "bg-white border-slate-200 text-slate-600 shadow-sm",
    kbd: dark
      ? "bg-gray-800 text-slate-200 border border-gray-700"
      : "bg-slate-100 text-slate-700 border border-slate-200",
    count: dark ? "text-slate-500" : "text-slate-500",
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
    delBtn: dark ? "text-slate-600 hover:text-rose-400" : "text-slate-400 hover:text-rose-500",
    copyBtn: dark ? "text-slate-600 hover:text-sky-400" : "text-slate-400 hover:text-sky-600",
    headerRow: dark
      ? "bg-gradient-to-r from-slate-900 via-slate-900 to-slate-900 border-b-2 border-emerald-900/40"
      : "bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b-2 border-slate-200",
    headerText: dark ? "text-slate-400" : "text-slate-500",
  };
}

export default function Home() {
  const { deals, setDeals, dark, toast, showToast } = useDeals();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const t = tableTheme(dark);
  const ds = designSystem(dark);

  // Paste to add rows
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
      showToast(`Added ${newDeals.length} row${newDeals.length > 1 ? "s" : ""}!`);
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

  const emptyCount = Math.max(0, 10 - deals.length);

  return (
    <AppShell>
      {/* Paste hint */}
      <div className="px-6 py-4 flex items-center gap-3 shrink-0">
        <p className={`text-xs border rounded-lg px-4 py-2 flex items-center gap-2 ${t.kbdOuter}`}>
          <svg xmlns="http://www.w3.org/2000/svg" className={`w-3.5 h-3.5 ${ds.accent}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Press{" "}
          <kbd className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${t.kbd}`}>⌘V</kbd>
          {" "}or{" "}
          <kbd className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${t.kbd}`}>Ctrl+V</kbd>
          {" "}anywhere to paste deal data
        </p>
      </div>

      {/* Table */}
      <div className="overflow-auto flex-1 px-6 pb-6">
        <div className={`rounded-xl overflow-hidden border ${ds.card}`}>
          <table className="border-collapse text-xs w-full" style={{ minWidth: "max-content" }}>
            <thead>
              <tr className={`sticky top-0 z-10 ${t.headerRow}`}>
                <th className={`px-3 py-3 text-left font-semibold uppercase tracking-wider text-[10px] w-8 ${t.headerText}`}>#</th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-3 text-left font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap ${t.headerText}`}
                    style={{ minWidth: col.width }}
                  >
                    {col.label}
                  </th>
                ))}
                <th className={`px-3 py-3 text-left font-semibold uppercase tracking-wider text-[10px] whitespace-nowrap w-16 ${t.headerText}`}>
                  Actions
                </th>
              </tr>
            </thead>
          <tbody>
            {deals.map((deal, idx) => (
              <tr
                key={deal.id}
                className={`transition-colors ${t.rowHover}`}
                style={{ backgroundColor: idx % 2 === 0 ? t.rowEven : t.rowOdd }}
              >
                <td className={`px-3 py-2 border-r text-center ${t.rowNum} ${t.border}`}>
                  {idx + 1}
                </td>

                {/* Interested toggle */}
                <td className={`px-3 py-2 border-r ${t.border}`}>
                  <button
                    onClick={() => toggleInterested(deal.id)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide transition-all ${
                      deal.interested ? t.toggleTrue : t.toggleFalse
                    }`}
                  >
                    {deal.interested ? "TRUE" : "FALSE"}
                  </button>
                </td>

                {/* Listing Title */}
                <td className={`px-3 py-2 border-r ${t.border}`} style={{ maxWidth: "300px" }}>
                  <span className="block truncate" title={deal.listingTitle}>
                    {deal.listingTitle || <span className={t.cellEmpty}>—</span>}
                  </span>
                </td>

                {/* Location */}
                <td className={`px-3 py-2 border-r whitespace-nowrap ${t.border} ${t.cell}`}>
                  {deal.location || <span className={t.cellEmpty}>—</span>}
                </td>

                {/* URL */}
                <td className={`px-3 py-2 border-r ${t.border}`} style={{ maxWidth: "190px" }}>
                  {deal.url ? (
                    <a
                      href={deal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`underline block truncate ${t.link}`}
                      title={deal.url}
                    >
                      {deal.url}
                    </a>
                  ) : (
                    <span className={t.cellEmpty}>—</span>
                  )}
                </td>

                {/* Plain text fields */}
                {TEXT_KEYS.map((key) => (
                  <td key={key} className={`px-3 py-2 border-r whitespace-nowrap ${t.border} ${t.cell}`}>
                    {(deal[key] as string) || <span className={t.cellEmpty}>N/A</span>}
                  </td>
                ))}

                {/* Actions: Copy + Delete */}
                <td className={`px-3 py-2 border-r ${t.border}`}>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyRow(deal)}
                      className={`transition-colors leading-none ${t.copyBtn}`}
                      title="Copy row as tab-separated text"
                    >
                      {copiedId === deal.id ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      )}
                    </button>
                    <button
                      onClick={() => removeRow(deal.id)}
                      className={`transition-colors leading-none ${t.delBtn}`}
                      title="Remove row"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {/* Empty placeholder rows */}
            {Array.from({ length: emptyCount }).map((_, i) => (
              <tr
                key={`empty-${i}`}
                style={{ backgroundColor: (deals.length + i) % 2 === 0 ? t.rowEven : t.rowOdd }}
              >
                <td className={`px-3 py-2 border-r text-center ${t.border} ${t.placeholder}`}>
                  {deals.length + i + 1}
                </td>
                {COLUMNS.map((col) => (
                  <td key={col.key} className={`px-3 py-2 border-r ${t.border}`}>
                    <span className={t.placeholder}>·</span>
                  </td>
                ))}
                <td />
              </tr>
            ))}
          </tbody>
          </table>
        </div>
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
