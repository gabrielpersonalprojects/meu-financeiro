import { useSyncExternalStore } from "react";
import type { TabType } from "../types";

let activeTab: TabType = "transacoes";
const listeners = new Set<() => void>();

export const getActiveTab = (): TabType => activeTab;

export const setActiveTab = (nextTab: TabType) => {
  if (nextTab === activeTab) return;

  activeTab = nextTab;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useActiveTab = (): TabType =>
  useSyncExternalStore(subscribe, getActiveTab, getActiveTab);
