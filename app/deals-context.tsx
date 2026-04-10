"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

export type Deal = {
  id: string;
  interested: boolean;
  listingTitle: string;
  location: string;
  url: string;
  askingPrice: string;
  cashFlow: string;
  grossRevenue: string;
  ebita: string;
  ffAndE: string;
  inventory: string;
  realEstate: string;
  yearEstablished: string;
  salesMultiple: string;
  debtService: string;
  netProfit: string;
  profitMargin: string;
  cashOnCashReturn: string;
  ffAndETaxDeduction: string;
  realEstateTaxDeduction: string;
  employees: string;
  agentName: string;
  agentPhone: string;
  notes: string;
};

export type DealFlowStage =
  | "prospect"
  | "ndaRequested"
  | "cimReview"
  | "loiSubmitted"
  | "dueDiligence"
  | "won"
  | "onHoldPause"
  | "lostArchive";

export const DEAL_FLOW_STAGES: { key: DealFlowStage; label: string }[] = [
  { key: "prospect", label: "Prospect" },
  { key: "ndaRequested", label: "NDA Requested" },
  { key: "cimReview", label: "CIM Review" },
  { key: "loiSubmitted", label: "LOI Submitted" },
  { key: "dueDiligence", label: "Due Diligence" },
  { key: "won", label: "Won" },
  { key: "onHoldPause", label: "On Hold/Pause" },
  { key: "lostArchive", label: "Lost / Archive" },
];

export type DealFlowEntry = {
  dealId: string; // links to Deal.id
  businessName: string; // manual field, added at CIM stage
  stages: Record<DealFlowStage, boolean>;
};

function createEmptyStages(): Record<DealFlowStage, boolean> {
  return {
    prospect: false,
    ndaRequested: false,
    cimReview: false,
    loiSubmitted: false,
    dueDiligence: false,
    won: false,
    onHoldPause: false,
    lostArchive: false,
  };
}

export const SAMPLE_DATA: Deal[] = [
  {
    id: "1",
    interested: false,
    listingTitle: "Winter Park Area Ski & Snowboard Rental Business w 3 Locations.",
    location: "Winter Park, CO (Grand County)",
    url: "https://www.bizbuysell.com/Business-Opportunity/",
    askingPrice: "US$2,200,000",
    cashFlow: "US$880,624",
    grossRevenue: "US$2,042,122",
    ebita: "N/A",
    ffAndE: "US$275,000",
    inventory: "US$175,000",
    realEstate: "N/A",
    yearEstablished: "1995",
    salesMultiple: "2.50x",
    debtService: "US$349,008",
    netProfit: "US$531,616",
    profitMargin: "N/A",
    cashOnCashReturn: "242%",
    ffAndETaxDeduction: "US$275,000",
    realEstateTaxDeduction: "N/A",
    employees: "15",
    agentName: "John Sanderson",
    agentPhone: "970-531-9926",
    notes: "",
  },
  {
    id: "2",
    interested: true,
    listingTitle: "Medical Courier Business in Miami Under Contract",
    location: "Miami, FL (Miami-Dade County)",
    url: "https://www.bizbuysell.com/Business-Opportunity/",
    askingPrice: "US$2,500,000",
    cashFlow: "US$696,457",
    grossRevenue: "US$2,393,576",
    ebita: "N/A",
    ffAndE: "N/A",
    inventory: "N/A",
    realEstate: "N/A",
    yearEstablished: "1994",
    salesMultiple: "3.59x",
    debtService: "US$396,600",
    netProfit: "US$299,857",
    profitMargin: "N/A",
    cashOnCashReturn: "120%",
    ffAndETaxDeduction: "N/A",
    realEstateTaxDeduction: "N/A",
    employees: "66",
    agentName: "Josias Senior",
    agentPhone: "754-233-1785",
    notes: "",
  },
  {
    id: "3",
    interested: false,
    listingTitle: "High-Growth Women's Boutique | 24K Customers + Strong E-Comm Presence",
    location: "Alexandria, KY (Campbell County)",
    url: "https://www.bizbuysell.com/business-opportunity/high-growth-women-s-boutique-24k-customers-strong-e-comm-presence/2488036/",
    askingPrice: "$315,000",
    cashFlow: "$124,838",
    grossRevenue: "$604,333",
    ebita: "$124,838",
    ffAndE: "$23,035",
    inventory: "N/A",
    realEstate: "N/A",
    yearEstablished: "2016",
    salesMultiple: "2.52x",
    debtService: "$49,953",
    netProfit: "$74,885",
    profitMargin: "21%",
    cashOnCashReturn: "238%",
    ffAndETaxDeduction: "$23,035",
    realEstateTaxDeduction: "N/A",
    employees: "6 Part-time",
    agentName: "Dara Smith",
    agentPhone: "256-342-9792",
    notes: "",
  },
];

const SAMPLE_FLOW: DealFlowEntry[] = [
  { dealId: "1", businessName: "", stages: { ...createEmptyStages(), prospect: true } },
  { dealId: "2", businessName: "", stages: { ...createEmptyStages(), loiSubmitted: true } },
  { dealId: "3", businessName: "", stages: createEmptyStages() },
];

type DealsContextType = {
  deals: Deal[];
  setDeals: React.Dispatch<React.SetStateAction<Deal[]>>;
  dealFlow: DealFlowEntry[];
  setDealFlow: React.Dispatch<React.SetStateAction<DealFlowEntry[]>>;
  dark: boolean;
  setDark: React.Dispatch<React.SetStateAction<boolean>>;
  toast: string | null;
  showToast: (msg: string) => void;
};

const DealsContext = createContext<DealsContextType | null>(null);

export function DealsProvider({ children }: { children: ReactNode }) {
  const [deals, setDeals] = useState<Deal[]>(SAMPLE_DATA);
  const [dealFlow, setDealFlow] = useState<DealFlowEntry[]>(SAMPLE_FLOW);
  const [dark, setDark] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  return (
    <DealsContext value={{
      deals,
      setDeals,
      dealFlow,
      setDealFlow,
      dark,
      setDark,
      toast,
      showToast,
    }}>
      {children}
    </DealsContext>
  );
}

export function useDeals() {
  const ctx = useContext(DealsContext);
  if (!ctx) throw new Error("useDeals must be used within DealsProvider");
  return ctx;
}

export function createEmptyFlowEntry(dealId: string): DealFlowEntry {
  return { dealId, businessName: "", stages: createEmptyStages() };
}
