"use client";

import { useState } from "react";
import AppShell from "../app-shell";
import {
  useDeals,
  DEAL_FLOW_STAGES,
  DealFlowStage,
  DealFlowEntry,
  Deal,
  createEmptyFlowEntry,
} from "../deals-context";
import { designSystem, DesignSystem } from "../theme";

const STAGE_ACCENTS: Record<DealFlowStage, { dot: string; chip: string; chipDark: string; bar: string }> = {
  prospect:     { dot: "bg-slate-400",   chip: "bg-slate-100 text-slate-700 border-slate-200",       chipDark: "bg-slate-800/60 text-slate-300 border-slate-700",       bar: "from-slate-400 to-slate-500" },
  ndaRequested: { dot: "bg-sky-400",     chip: "bg-sky-50 text-sky-700 border-sky-200",              chipDark: "bg-sky-950/40 text-sky-300 border-sky-900/60",          bar: "from-sky-400 to-sky-500" },
  cimReview:    { dot: "bg-indigo-400",  chip: "bg-indigo-50 text-indigo-700 border-indigo-200",     chipDark: "bg-indigo-950/40 text-indigo-300 border-indigo-900/60", bar: "from-indigo-400 to-indigo-500" },
  loiSubmitted: { dot: "bg-violet-400",  chip: "bg-violet-50 text-violet-700 border-violet-200",     chipDark: "bg-violet-950/40 text-violet-300 border-violet-900/60", bar: "from-violet-400 to-violet-500" },
  dueDiligence: { dot: "bg-amber-400",   chip: "bg-amber-50 text-amber-800 border-amber-200",        chipDark: "bg-amber-950/40 text-amber-300 border-amber-900/60",    bar: "from-amber-400 to-amber-500" },
  won:          { dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700 border-emerald-200",  chipDark: "bg-emerald-950/40 text-emerald-300 border-emerald-900/60", bar: "from-emerald-500 to-teal-500" },
  onHoldPause:  { dot: "bg-orange-400",  chip: "bg-orange-50 text-orange-700 border-orange-200",     chipDark: "bg-orange-950/40 text-orange-300 border-orange-900/60", bar: "from-orange-400 to-orange-500" },
  lostArchive:  { dot: "bg-rose-400",    chip: "bg-rose-50 text-rose-700 border-rose-200",           chipDark: "bg-rose-950/40 text-rose-300 border-rose-900/60",       bar: "from-rose-400 to-rose-500" },
};

const STAGE_ORDER: DealFlowStage[] = DEAL_FLOW_STAGES.map((s) => s.key);
const BACKLOG_KEY = "__backlog__" as const;
type ColumnKey = DealFlowStage | typeof BACKLOG_KEY;

function primaryStage(stages: Record<DealFlowStage, boolean>): ColumnKey {
  // Terminal stages take priority
  if (stages.lostArchive) return "lostArchive";
  if (stages.won) return "won";
  if (stages.onHoldPause) return "onHoldPause";
  // Otherwise, highest in linear progression
  const linear: DealFlowStage[] = ["dueDiligence", "loiSubmitted", "cimReview", "ndaRequested", "prospect"];
  for (const k of linear) if (stages[k]) return k;
  return BACKLOG_KEY;
}

export default function DealFlowPage() {
  const { deals, dealFlow, setDealFlow, dark, toast } = useDeals();
  const ds = designSystem(dark);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnKey | null>(null);

  const flowMap = new Map(dealFlow.map((f) => [f.dealId, f]));
  const rows = deals.map((deal) => {
    const entry = flowMap.get(deal.id) ?? createEmptyFlowEntry(deal.id);
    return { deal, entry };
  });

  // Group rows by their primary column
  const columns: Record<ColumnKey, { deal: Deal; entry: DealFlowEntry }[]> = {
    [BACKLOG_KEY]: [],
    prospect: [],
    ndaRequested: [],
    cimReview: [],
    loiSubmitted: [],
    dueDiligence: [],
    won: [],
    onHoldPause: [],
    lostArchive: [],
  };
  for (const row of rows) {
    columns[primaryStage(row.entry.stages)].push(row);
  }

  const moveDeal = (dealId: string, target: ColumnKey) => {
    setDealFlow((prev) => {
      const existing = prev.find((f) => f.dealId === dealId);
      const base = existing ?? createEmptyFlowEntry(dealId);
      const stages = {
        prospect: false,
        ndaRequested: false,
        cimReview: false,
        loiSubmitted: false,
        dueDiligence: false,
        won: false,
        onHoldPause: false,
        lostArchive: false,
      };
      if (target !== BACKLOG_KEY) stages[target] = true;
      const next: DealFlowEntry = { ...base, stages };
      return existing ? prev.map((f) => (f.dealId === dealId ? next : f)) : [...prev, next];
    });
  };

  const updateBusinessName = (dealId: string, name: string) => {
    setDealFlow((prev) => {
      const existing = prev.find((f) => f.dealId === dealId);
      if (existing) {
        return prev.map((f) => (f.dealId === dealId ? { ...f, businessName: name } : f));
      }
      return [...prev, { ...createEmptyFlowEntry(dealId), businessName: name }];
    });
  };

  const COLUMN_DEFS: { key: ColumnKey; label: string; subtitle?: string }[] = [
    { key: BACKLOG_KEY,   label: "Backlog",       subtitle: "Unassigned" },
    { key: "prospect",     label: "Prospect" },
    { key: "ndaRequested", label: "NDA Requested" },
    { key: "cimReview",    label: "CIM Review",    subtitle: "Add business name" },
    { key: "loiSubmitted", label: "LOI Submitted" },
    { key: "dueDiligence", label: "Due Diligence" },
    { key: "won",          label: "Won" },
    { key: "onHoldPause",  label: "On Hold" },
    { key: "lostArchive",  label: "Lost / Archive" },
  ];

  return (
    <AppShell>
      {/* Header bar */}
      <div className="px-6 py-4 shrink-0 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <h2 className={`text-base font-semibold ${ds.heading}`}>Deal Flow</h2>
          <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${ds.pillFalse}`}>
            {deals.length} deal{deals.length === 1 ? "" : "s"} in pipeline
          </span>
        </div>
        <p className={`text-[11px] italic flex items-center gap-1.5 ${ds.headerSubtle}`}>
          <svg className={`w-3.5 h-3.5 ${ds.accent}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Title &amp; Net Profit pulled from Saved Listings. Click a stage badge on a card to move it.
        </p>
      </div>

      {/* Kanban board */}
      <div className="overflow-x-auto overflow-y-hidden flex-1 px-6 pb-6">
        {deals.length === 0 ? (
          <EmptyState ds={ds} />
        ) : (
          <div className="flex gap-4 h-full min-w-min">
            {COLUMN_DEFS.map((col) => (
              <KanbanColumn
                key={col.key}
                colKey={col.key}
                label={col.label}
                subtitle={col.subtitle}
                rows={columns[col.key]}
                ds={ds}
                dark={dark}
                onMove={moveDeal}
                onBusinessName={updateBusinessName}
                draggingId={draggingId}
                dragOverColumn={dragOverColumn}
                onDragStart={setDraggingId}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOverColumn(null);
                }}
                onDragEnterColumn={setDragOverColumn}
                onDragLeaveColumn={() => setDragOverColumn(null)}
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

function EmptyState({ ds }: { ds: DesignSystem }) {
  return (
    <div className="flex items-center justify-center h-full min-h-[50vh]">
      <div className={`text-center px-10 py-12 rounded-2xl border max-w-md ${ds.card}`}>
        <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${ds.brandMark}`}>
          <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
        </div>
        <h3 className={`text-lg font-bold ${ds.heading}`}>No deals to flow yet</h3>
        <p className={`text-sm mt-2 ${ds.emptyText}`}>
          Add listings in Saved Listings — they&apos;ll appear here ready to push through the pipeline.
        </p>
      </div>
    </div>
  );
}

type KanbanColumnProps = {
  colKey: ColumnKey;
  label: string;
  subtitle?: string;
  rows: { deal: Deal; entry: DealFlowEntry }[];
  ds: DesignSystem;
  dark: boolean;
  onMove: (dealId: string, target: ColumnKey) => void;
  onBusinessName: (dealId: string, name: string) => void;
  draggingId: string | null;
  dragOverColumn: ColumnKey | null;
  onDragStart: (dealId: string) => void;
  onDragEnd: () => void;
  onDragEnterColumn: (colKey: ColumnKey) => void;
  onDragLeaveColumn: () => void;
};

function KanbanColumn({
  colKey, label, subtitle, rows, ds, dark, onMove, onBusinessName,
  draggingId, dragOverColumn, onDragStart, onDragEnd, onDragEnterColumn, onDragLeaveColumn,
}: KanbanColumnProps) {
  const accent = colKey === BACKLOG_KEY ? null : STAGE_ACCENTS[colKey];
  const showBusinessName = colKey === "cimReview" || colKey === "loiSubmitted" || colKey === "dueDiligence" || colKey === "won";
  const isDropTarget = dragOverColumn === colKey && draggingId !== null;

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!draggingId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== colKey) onDragEnterColumn(colKey);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData("text/plain") || draggingId;
    if (dealId) onMove(dealId, colKey);
    onDragEnd();
  };

  return (
    <div className="flex flex-col w-[280px] shrink-0 h-full">
      {/* Column header */}
      <div className={`rounded-t-xl px-4 py-3 border border-b-0 transition-colors ${ds.card} ${isDropTarget ? (dark ? "border-emerald-500/50" : "border-emerald-400") : ""}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {accent ? (
              <span className={`w-2 h-2 rounded-full shrink-0 ${accent.dot}`} />
            ) : (
              <span className={`w-2 h-2 rounded-full shrink-0 ${dark ? "bg-slate-700" : "bg-slate-300"}`} />
            )}
            <h3 className={`text-[12px] font-semibold uppercase tracking-wider truncate ${ds.cardHeaderText}`}>
              {label}
            </h3>
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ds.pillFalse}`}>
            {rows.length}
          </span>
        </div>
        {subtitle && (
          <p className={`text-[10px] mt-1 ${ds.muted}`}>{subtitle}</p>
        )}
      </div>

      {/* Column body — accent strip + cards */}
      {accent && (
        <div className={`h-1 bg-gradient-to-r ${accent.bar}`} />
      )}
      {!accent && (
        <div className={`h-1 ${dark ? "bg-slate-800/60" : "bg-slate-200"}`} />
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={(e) => {
          // Only clear if we actually left the column (not just moved over a child)
          if (e.currentTarget.contains(e.relatedTarget as Node)) return;
          onDragLeaveColumn();
        }}
        onDrop={handleDrop}
        className={`flex-1 overflow-y-auto rounded-b-xl border border-t-0 p-2.5 space-y-2.5 transition-colors ${ds.card} ${
          isDropTarget
            ? dark
              ? "ring-2 ring-inset ring-emerald-500/40 bg-emerald-950/10 border-emerald-500/50"
              : "ring-2 ring-inset ring-emerald-400/40 bg-emerald-50/40 border-emerald-400"
            : ""
        }`}
      >
        {rows.length === 0 ? (
          <div className={`flex items-center justify-center py-8 text-center rounded-lg border border-dashed transition-colors ${
            isDropTarget
              ? dark ? "border-emerald-500/60 text-emerald-300" : "border-emerald-400 text-emerald-700"
              : dark ? "border-slate-800 text-slate-700" : "border-slate-200 text-slate-300"
          }`}>
            <span className="text-[11px] italic">{isDropTarget ? "Drop here" : "Empty"}</span>
          </div>
        ) : (
          rows.map(({ deal, entry }) => (
            <DealKanbanCard
              key={deal.id}
              deal={deal}
              entry={entry}
              currentColumn={colKey}
              ds={ds}
              dark={dark}
              showBusinessName={showBusinessName}
              isDragging={draggingId === deal.id}
              onMove={onMove}
              onBusinessName={onBusinessName}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            />
          ))
        )}
      </div>
    </div>
  );
}

type CardProps = {
  deal: Deal;
  entry: DealFlowEntry;
  currentColumn: ColumnKey;
  ds: DesignSystem;
  dark: boolean;
  showBusinessName: boolean;
  isDragging: boolean;
  onMove: (dealId: string, target: ColumnKey) => void;
  onBusinessName: (dealId: string, name: string) => void;
  onDragStart: (dealId: string) => void;
  onDragEnd: () => void;
};

function DealKanbanCard({
  deal, entry, currentColumn, ds, dark, showBusinessName, isDragging,
  onMove, onBusinessName, onDragStart, onDragEnd,
}: CardProps) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", deal.id);
        onDragStart(deal.id);
      }}
      onDragEnd={onDragEnd}
      className={`group/card rounded-lg border p-3 transition-all cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-40 scale-[0.98] rotate-1" : ""
      } ${dark ? "bg-slate-900/70 border-slate-800 hover:border-slate-700" : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm"}`}
    >
      {/* Title + link */}
      <div className="flex items-start gap-1.5">
        <h4 className={`text-[12.5px] leading-snug font-semibold line-clamp-2 flex-1 ${ds.heading}`} title={deal.listingTitle}>
          {deal.listingTitle || <span className={ds.muted}>(Untitled)</span>}
        </h4>
        {deal.url && (
          <a
            href={deal.url}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            className={`shrink-0 p-1 -m-1 rounded ${ds.link}`}
            title="View listing"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        )}
      </div>

      {/* Location */}
      {deal.location && (
        <p className={`text-[11px] mt-1 truncate ${ds.headerSubtle}`} title={deal.location}>
          {deal.location}
        </p>
      )}

      {/* Asking + Net Profit / SDE */}
      <div className={`mt-2.5 grid grid-cols-2 gap-2 pt-2.5 border-t ${ds.divider}`}>
        <div>
          <div className={`text-[9px] uppercase tracking-wider font-semibold ${ds.label}`}>Asking</div>
          <div className={`text-[12px] font-bold mt-0.5 truncate ${deal.askingPrice ? ds.accentStrong : ds.muted}`} title={deal.askingPrice}>
            {deal.askingPrice || "—"}
          </div>
        </div>
        <div>
          <div className={`text-[9px] uppercase tracking-wider font-semibold ${ds.label}`}>Net Profit / SDE</div>
          <div className={`text-[12px] font-bold mt-0.5 truncate ${deal.netProfit ? ds.value : ds.muted}`} title={deal.netProfit}>
            {deal.netProfit || "—"}
          </div>
        </div>
      </div>

      {/* Business name (shown for CIM+ stages) */}
      {showBusinessName && (
        <div className={`mt-2.5 pt-2.5 border-t ${ds.divider}`}>
          <label className={`block text-[9px] uppercase tracking-wider font-semibold mb-1 ${ds.label}`}>
            Business Name
          </label>
          <input
            type="text"
            value={entry.businessName}
            onChange={(e) => onBusinessName(deal.id, e.target.value)}
            placeholder="Enter at CIM…"
            className={`w-full text-[11.5px] px-2 py-1 rounded border outline-none ${ds.input}`}
          />
        </div>
      )}

      {/* Move to: stage chips */}
      <div className={`mt-2.5 pt-2.5 border-t ${ds.divider}`}>
        <div className={`text-[9px] uppercase tracking-wider font-semibold mb-1.5 ${ds.label}`}>Move to</div>
        <div className="flex flex-wrap gap-1">
          {DEAL_FLOW_STAGES.map((stage) => {
            const active = currentColumn === stage.key;
            const accent = STAGE_ACCENTS[stage.key];
            return (
              <button
                key={stage.key}
                onClick={() => !active && onMove(deal.id, stage.key)}
                disabled={active}
                className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border tracking-wide transition-all ${
                  active
                    ? `${dark ? accent.chipDark : accent.chip} ring-2 ring-offset-1 ${dark ? "ring-offset-slate-900 ring-emerald-500/40" : "ring-offset-white ring-emerald-400/40"} cursor-default`
                    : dark
                      ? "bg-slate-800/40 text-slate-500 border-slate-700/60 hover:text-slate-200 hover:bg-slate-800 hover:border-slate-600"
                      : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800 hover:bg-white hover:border-slate-400"
                }`}
                title={active ? `Currently in ${stage.label}` : `Move to ${stage.label}`}
              >
                {stage.label}
              </button>
            );
          })}
          {currentColumn !== BACKLOG_KEY && (
            <button
              onClick={() => onMove(deal.id, BACKLOG_KEY)}
              className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border tracking-wide transition-all ${dark ? "bg-slate-800/40 text-slate-500 border-slate-700/60 hover:text-rose-300 hover:border-rose-900/60" : "bg-slate-50 text-slate-500 border-slate-200 hover:text-rose-600 hover:border-rose-300"}`}
              title="Reset to backlog"
            >
              ↺ Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
