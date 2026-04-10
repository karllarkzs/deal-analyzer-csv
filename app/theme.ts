/**
 * Centralized design system for Deal Analyzer.
 * Palette: slate neutrals + emerald accent (money/finance theme).
 */

export function designSystem(dark: boolean) {
  return {
    /* Page */
    page: dark
      ? "bg-[#0b0d10] text-slate-100"
      : "bg-slate-50 text-slate-800",

    /* Header / chrome */
    header: dark
      ? "bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-slate-800/60"
      : "bg-white/80 backdrop-blur-xl border-slate-200/80",
    headerText: dark ? "text-white" : "text-slate-900",
    headerSubtle: dark ? "text-slate-400" : "text-slate-500",

    /* Brand mark */
    brandMark: "bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 shadow-lg shadow-emerald-500/20",
    brandText: dark ? "text-white" : "text-slate-900",

    /* Toggle button */
    toggleBtn: dark
      ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700 hover:text-white"
      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 shadow-sm",

    /* Tab bar */
    tabBar: dark
      ? "bg-slate-950 border-slate-800/60"
      : "bg-white/60 backdrop-blur-xl border-slate-200/80",
    tab: dark
      ? "text-slate-500 hover:text-slate-200"
      : "text-slate-500 hover:text-slate-900",
    tabActive: dark ? "text-white" : "text-slate-900",
    tabIndicator: "bg-gradient-to-r from-emerald-500 to-teal-500",

    /* Cards */
    card: dark
      ? "bg-slate-900/50 border-slate-800/60 backdrop-blur-sm"
      : "bg-white border-slate-200/80 shadow-sm",
    cardHover: dark
      ? "hover:bg-slate-900/80 hover:border-slate-700"
      : "hover:shadow-md hover:border-slate-300",
    cardHeader: dark
      ? "bg-slate-800/40 border-slate-800/60"
      : "bg-slate-50/80 border-slate-200/80",
    cardHeaderText: dark ? "text-slate-200" : "text-slate-700",

    /* Sections */
    sectionBar: dark
      ? "bg-gradient-to-r from-emerald-900/30 via-teal-900/20 to-transparent border-emerald-800/30"
      : "bg-gradient-to-r from-emerald-50 via-teal-50 to-transparent border-emerald-100",
    sectionBarText: dark ? "text-emerald-200" : "text-emerald-900",

    /* Tables */
    tableHeader: dark
      ? "bg-slate-800/60 text-slate-400 border-slate-800/60"
      : "bg-slate-100/80 text-slate-500 border-slate-200",
    tableRow: dark ? "border-slate-800/40" : "border-slate-200/70",
    tableRowHover: dark ? "hover:bg-slate-800/30" : "hover:bg-slate-50",
    tableRowEven: dark ? "#10141a" : "#ffffff",
    tableRowOdd: dark ? "#0b0e14" : "#f8fafc",

    /* Text hierarchy */
    label: dark ? "text-slate-500" : "text-slate-500",
    labelSmall: "text-slate-500 text-[10px] uppercase tracking-wider font-semibold",
    value: dark ? "text-slate-200" : "text-slate-800",
    valueStrong: dark ? "text-white font-semibold" : "text-slate-900 font-semibold",
    valueBold: dark ? "text-white font-bold" : "text-slate-900 font-bold",
    muted: dark ? "text-slate-600" : "text-slate-400",
    heading: dark ? "text-white font-bold tracking-tight" : "text-slate-900 font-bold tracking-tight",

    /* Dividers */
    divider: dark ? "border-slate-800/60" : "border-slate-200/80",
    dividerStrong: dark ? "border-slate-700" : "border-slate-300",

    /* Editable (amber) inputs */
    editable: dark
      ? "bg-amber-950/30 border-amber-800/40 text-amber-100 focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600/60"
      : "bg-amber-50 border-amber-200 text-amber-900 focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400",
    input: dark
      ? "bg-slate-900 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600/60"
      : "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-400 shadow-sm",

    /* Accents (emerald — money/finance) */
    accent: dark ? "text-emerald-400" : "text-emerald-600",
    accentStrong: dark ? "text-emerald-300" : "text-emerald-700",
    link: dark
      ? "text-emerald-400 hover:text-emerald-300 underline-offset-2"
      : "text-emerald-600 hover:text-emerald-700 underline-offset-2",
    linkBlue: dark
      ? "text-sky-400 hover:text-sky-300"
      : "text-sky-600 hover:text-sky-700",

    /* Status colors */
    positive: dark ? "text-emerald-400" : "text-emerald-600",
    negative: dark ? "text-rose-400" : "text-rose-600",
    warning: dark ? "text-amber-400" : "text-amber-600",

    /* Buttons */
    btnPrimary: "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-500/25 active:shadow-sm active:scale-[0.98]",
    btnSecondary: dark
      ? "bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-sm",

    /* Pill badges */
    pillTrue: dark
      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
      : "bg-emerald-50 text-emerald-700 border border-emerald-200",
    pillFalse: dark
      ? "bg-slate-800/60 text-slate-500 border border-slate-700/60"
      : "bg-slate-100 text-slate-500 border border-slate-200",

    /* Dark chrome (for banner headers that stay dark in both modes) */
    darkChrome: "bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800",
    darkChromeText: "text-white",

    /* Blue accent bar (legacy spreadsheet look) */
    blueBar: "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/20",

    /* Emerald selection bar */
    purpleBar: "bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20",

    /* Empty state */
    empty: dark ? "text-slate-700" : "text-slate-300",
    emptyText: dark ? "text-slate-600" : "text-slate-400",
  };
}

export type DesignSystem = ReturnType<typeof designSystem>;
