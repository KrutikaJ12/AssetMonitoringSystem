
import React, { memo } from "react";

export interface TabItem {
  key: string;
  label: string;
}

interface TabsProps {
  tabs: TabItem[];
  active: string;
  onChange: (key: string) => void;
}

// UPDATED: memo prevents unnecessary parent-driven re-renders
export const Tabs = memo(function Tabs({
  tabs,
  active,
  onChange,
}: TabsProps) {
  return (
    <div
      role="tablist"
      className="flex gap-8 border-b border-slate-300"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === active;

        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            // UPDATED: added focus-visible styles
            className={`-mb-px border-b-2 pb-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isActive
                ? "border-slate-900 font-bold text-slate-900"
                : "border-transparent font-medium text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
});
