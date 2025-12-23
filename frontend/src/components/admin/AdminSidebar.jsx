// src/components/admin/AdminSidebar.jsx
import React, { useMemo, useState, useEffect } from "react";

/**
 * AdminSidebar
 *
 * Props:
 * - sections: string[]       // e.g. ["Overview","Users","Faculty",...]
 * - active: string           // Currently active section
 * - onSelect: (section) => void
 *
 * This sidebar is:
 * - Grouped into logical sections (Core / Monitoring / Content / System)
 * - Collapsible groups
 * - Has compact/comfortable density toggle
 * - Shows server/status info footer
 */

const ICON_MAP = {
  Overview: "",
  "Active Users": "",
  Users: "",
  Faculty: "",
  Events: "",
  Seating: "",
  Exams: "",
  Payments: "",
  Notes: "",
  AI: "",
  Logs: "",
  Settings: "",
};

/**
 * Helper to map flat sections array to grouped structure.
 * This will work even if some sections are missing.
 */
const buildGroupedSections = (sections) => {
  const has = (name) => sections.includes(name);

  const groups = [];

  // Core group
  const coreItems = [];
  if (has("Overview")) coreItems.push("Overview");
  if (has("Active Users")) coreItems.push("Active Users");
  if (has("Users")) coreItems.push("Users");
  if (has("Faculty")) coreItems.push("Faculty");

  if (coreItems.length) {
    groups.push({
      id: "core",
      label: "Core",
      items: coreItems,
    });
  }

  // Monitoring group
  const monitoringItems = [];
  if (has("Exams")) monitoringItems.push("Exams");
  if (has("Seating")) monitoringItems.push("Seating");
  if (has("Payments")) monitoringItems.push("Payments");

  if (monitoringItems.length) {
    groups.push({
      id: "monitoring",
      label: "Monitoring",
      items: monitoringItems,
    });
  }

  // Content group
  const contentItems = [];
  if (has("Events")) contentItems.push("Events");
  if (has("Notes")) contentItems.push("Notes");
  if (has("AI")) contentItems.push("AI");

  if (contentItems.length) {
    groups.push({
      id: "content",
      label: "Content & AI",
      items: contentItems,
    });
  }

  // System group
  const systemItems = [];
  if (has("Logs")) systemItems.push("Logs");
  if (has("Settings")) systemItems.push("Settings");

  if (systemItems.length) {
    groups.push({
      id: "system",
      label: "System",
      items: systemItems,
    });
  }

  // Fallback: if somehow no grouped items, just throw everything in one.
  if (!groups.length && sections.length) {
    groups.push({
      id: "all",
      label: "Navigation",
      items: sections,
    });
  }

  return groups;
};

/**
 * Small pill chip component used in footer.
 */
function StatusPill({ color = "bg-emerald-500", label, dot = true }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-[10px] font-medium text-slate-600">
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${color}`} />}
      <span>{label}</span>
    </span>
  );
}

/**
 * Shortcut hint line
 */
function ShortcutHint({ combo, label }) {
  return (
    <div className="flex items-center justify-between text-[10px] text-slate-400">
      <span>{label}</span>
      <span className="font-mono px-1.5 py-0.5 rounded border border-slate-300 bg-white/60 text-[9px]">
        {combo}
      </span>
    </div>
  );
}

/**
 * Single nav button.
 */
function SidebarItem({ label, active, onClick, dense }) {
  const icon = ICON_MAP[label] || "•";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2 rounded-xl transition text-sm ${
        dense ? "px-2 py-1.5" : "px-3 py-2"
      } ${
        active
          ? "bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 shadow-sm"
          : "text-slate-600 hover:bg-slate-50 border border-transparent"
      }`}
    >
      <span className={dense ? "text-base" : "text-lg"}>{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  );
}

/**
 * Group wrapper with collapsible behaviour.
 */
function SidebarGroup({
  group,
  activeSection,
  onSelect,
  dense,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    // auto expand group if active section is inside it
    if (group.items.includes(activeSection)) {
      setOpen(true);
    }
  }, [activeSection, group.items]);

  const activeInGroup = group.items.includes(activeSection);

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-full px-3 py-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wide"
      >
        <span className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              activeInGroup ? "bg-indigo-500" : "bg-slate-300"
            }`}
          />
          {group.label}
        </span>
        <span
          className={`text-xs transition-transform ${
            open ? "rotate-90" : "rotate-0"
          }`}
        >
          ▸
        </span>
      </button>

      {open && (
        <div className="space-y-1 px-1">
          {group.items.map((item) => (
            <SidebarItem
              key={item}
              label={item}
              active={activeSection === item}
              onClick={() => onSelect(item)}
              dense={dense}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * MAIN COMPONENT
 */
export default function AdminSidebar({ sections, active, onSelect }) {
  // Visual density: "comfortable" vs "compact"
  const [dense, setDense] = useState(false);

  // Fake system status (you can replace with real API later)
  const [systemStatus, setSystemStatus] = useState({
    apiHealthy: true,
    lastSync: null,
    env: "DEV",
  });

  // Derived groups from sections prop
  const groups = useMemo(
    () => buildGroupedSections(sections || []),
    [sections]
  );

  useEffect(() => {
    // Example: pretend we just fetched this status
    setSystemStatus((prev) => ({
      ...prev,
      lastSync: new Date().toISOString(),
    }));
  }, []);

  const formattedLastSync = useMemo(() => {
    if (!systemStatus.lastSync) return "Never";
    try {
      return new Date(systemStatus.lastSync).toLocaleTimeString();
    } catch {
      return "Unknown";
    }
  }, [systemStatus.lastSync]);

  return (
    <div className="h-full flex flex-col">
      {/* BRAND / HEADER */}
      <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-400 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            A
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-slate-900">
              Admin Console
            </span>
            <span className="text-[11px] text-slate-500">
              Campus Control Center
            </span>
          </div>
        </div>

        {/* Density toggle */}
        <button
          type="button"
          onClick={() => setDense((d) => !d)}
          className="px-2 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] text-slate-600 flex flex-col items-center"
          title="Toggle density"
        >
          <span>{dense ? "⋒" : "⋓"}</span>
          <span>{dense ? "Compact" : "Comfort"}</span>
        </button>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 overflow-y-auto py-3">
        {groups.map((group) => (
          <SidebarGroup
            key={group.id}
            group={group}
            activeSection={active}
            onSelect={onSelect}
            dense={dense}
          />
        ))}
      </nav>

      {/* FOOTER: STATUS + SHORTCUT HINTS */}
      <div className="px-3 py-3 border-t border-slate-200 bg-white/80 backdrop-blur-sm text-[11px] text-slate-500 space-y-2">
        {/* System status pills */}
        <div className="flex flex-wrap items-center gap-1.5 mb-1">
          <StatusPill
            color={systemStatus.apiHealthy ? "bg-emerald-500" : "bg-red-500"}
            label={systemStatus.apiHealthy ? "API: Healthy" : "API: Error"}
          />
          <StatusPill label={`Env: ${systemStatus.env}`} />
          <StatusPill label={`Sync: ${formattedLastSync}`} dot={false} />
        </div>

        {/* Shortcut hints */}
        <div className="space-y-0.5">
          <ShortcutHint combo="Ctrl / Cmd + K" label="Global search" />
          <ShortcutHint combo="Alt + ← / →" label="Switch sections" />
        </div>

        {/* Version */}
        <div className="pt-1 mt-1 border-t border-dashed border-slate-200 flex items-center justify-between">
          <span className="text-[10px] text-slate-400">
            v1.0 • Admin Dashboard
          </span>
          <span className="text-[10px] text-slate-400">
            © {new Date().getFullYear()} Campus
          </span>
        </div>
      </div>
    </div>
  );
}
