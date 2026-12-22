"use client";

import { useState } from "react";

export type SettingsTabItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  content: React.ReactNode;
};

/**
 * Category tabs for settings pages, styled like the server navigation tabs.
 * Content is rendered on the server and passed through as React nodes.
 */
export function SettingsTabs({
  tabs,
  ariaLabel = "Settings sections",
}: {
  tabs: SettingsTabItem[];
  ariaLabel?: string;
}) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const current = tabs.some((tab) => tab.id === active) ? active : (tabs[0]?.id ?? "");

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex gap-1 overflow-x-auto rounded-xl border border-line/[0.08] bg-ink-900/70 p-1"
      >
        {tabs.map((tab) => {
          const selected = tab.id === current;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`settings-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
                  return;
                }
                event.preventDefault();
                const index = tabs.findIndex((item) => item.id === current);
                const nextIndex =
                  event.key === "ArrowRight"
                    ? (index + 1) % tabs.length
                    : (index - 1 + tabs.length) % tabs.length;
                setActive(tabs[nextIndex].id);
                document.getElementById(`settings-tab-${tabs[nextIndex].id}`)?.focus();
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line/40 ${
                selected
                  ? "bg-overlay/[0.08] text-fg"
                  : "text-ink-400 hover:bg-overlay/[0.04] hover:text-fg"
              }`}
            >
              <span className="[&>svg]:h-4 [&>svg]:w-4">{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`settings-panel-${tab.id}`}
          aria-labelledby={`settings-tab-${tab.id}`}
          hidden={tab.id !== current}
          className="space-y-6"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
