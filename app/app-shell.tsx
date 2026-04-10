"use client";

import { ReactNode, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDeals } from "./deals-context";
import { designSystem } from "./theme";

const TABS = [
  { href: "/", label: "Saved Listings" },
  { href: "/deal-flow", label: "Deal Flow" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/money-math", label: "Money Math" },
  { href: "/scenario-calculator", label: "Scenario Calculator" },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const { dark, setDark, deals } = useDeals();
  const pathname = usePathname();
  const ds = designSystem(dark);

  // Toggle dark-mode class on body for scrollbar theming
  useEffect(() => {
    if (dark) document.body.classList.add("dark-mode");
    else document.body.classList.remove("dark-mode");
  }, [dark]);

  return (
    <div className={`min-h-screen flex flex-col ${ds.page}`}>
      {/* Ambient gradient backdrop (subtle, fixed) */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: dark
            ? "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(16, 185, 129, 0.08), transparent 60%)"
            : "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(16, 185, 129, 0.06), transparent 60%)",
        }}
      />

      {/* Header */}
      <header className={`relative z-20 border-b px-6 py-3.5 flex items-center justify-between shrink-0 ${ds.header}`}>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${ds.brandMark}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className={`text-[15px] font-bold tracking-tight ${ds.brandText}`}>Deal Analyzer</h1>
            <p className={`text-[11px] ${ds.headerSubtle}`}>
              <span className={ds.accent}>{deals.length}</span> listings tracked
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDark((d) => !d)}
            className={`flex items-center gap-2 text-xs font-medium rounded-lg px-3 py-2 border transition-all ${ds.toggleBtn}`}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m8.66-9h-1M4.34 12h-1m15.07-6.07-.71.71M6.34 17.66l-.71.71m12.02 0-.71-.71M6.34 6.34l-.71-.71M12 7a5 5 0 100 10A5 5 0 0012 7z" />
                </svg>
                Light
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
                </svg>
                Dark
              </>
            )}
          </button>
        </div>
      </header>

      {/* Tab bar */}
      <nav className={`relative z-10 border-b px-6 flex gap-1 shrink-0 overflow-x-auto ${ds.tabBar}`}>
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative px-4 py-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                active ? ds.tabActive : ds.tab
              }`}
            >
              {tab.label}
              {active && (
                <span
                  className={`absolute bottom-0 left-3 right-3 h-[2px] rounded-full ${ds.tabIndicator}`}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Page content */}
      <div className="relative z-0 flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
