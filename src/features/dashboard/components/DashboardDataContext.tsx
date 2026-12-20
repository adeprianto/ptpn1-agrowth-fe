"use client";

import { createContext, useContext } from "react";
import type { DashboardModel } from "../model/buildDashboard";

const DashboardDataContext = createContext<DashboardModel | null>(null);

export const DashboardDataProvider = DashboardDataContext.Provider;

/** Data dashboard tahun terpilih; hanya dipakai di dalam DashboardOverview */
export function useDashboard(): DashboardModel {
  const value = useContext(DashboardDataContext);
  if (!value) throw new Error("useDashboard dipakai di luar DashboardDataProvider");
  return value;
}
