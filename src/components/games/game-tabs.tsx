"use client";

import { useEffect, useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type GameTab = { id: string; label: string; content: ReactNode };

/** Panel ids double as URL fragments (`#game-quarters`), so a link can open the page straight on a tab. */
const PREFIX = "game-";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("hashchange", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("hashchange", onChange);
  };
}

const readHash = () => window.location.hash.slice(1);
const readServerHash = () => "";

/** `replaceState` keeps the back button for page navigation, and does not fire `hashchange`, so listeners are told directly. */
function writeHash(tabId: string) {
  window.history.replaceState(window.history.state, "", `#${PREFIX}${tabId}`);
  listeners.forEach((notify) => notify());
}

/**
 * Page-level tabs. Every panel is rendered by the server, so switching never refetches and the page stays cached;
 * inactive panels are hidden with `until-found` (see the effect below), so find-in-page and fragment links still open them.
 * The selected tab lives in the URL hash. Selection follows focus (switching is instant).
 */
export function GameTabs({ tabs, label, sticky = false }: { tabs: GameTab[]; label: string; sticky?: boolean }) {
  const hash = useSyncExternalStore(subscribe, readHash, readServerHash);
  const selectedId = tabs.find((tab) => PREFIX + tab.id === hash)?.id ?? tabs[0]!.id;
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  // React only writes `hidden` as a boolean, so the server HTML carries a plain `hidden` (nothing flashes before this runs).
  // Upgrading inactive panels to `until-found` keeps their text reachable by find-in-page and fragment links.
  useEffect(() => {
    rootRef.current
      ?.querySelectorAll<HTMLElement>(':scope > [role="tabpanel"][hidden]')
      .forEach((panel) => panel.setAttribute("hidden", "until-found"));
  }, [selectedId]);

  // Find-in-page reveals a hidden panel on its own; follow it so the tab bar matches what is on screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onBeforeMatch = (event: Event) => {
      const id = (event.target as Element).closest<HTMLElement>('[role="tabpanel"]')?.dataset.tab;
      if (!id) return;
      writeHash(id);
      tabRefs.current.get(id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    root.addEventListener("beforematch", onBeforeMatch);
    return () => root.removeEventListener("beforematch", onBeforeMatch);
  }, []);

  const select = (id: string, focus: boolean) => {
    writeHash(id);
    const button = tabRefs.current.get(id);
    if (focus) button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // Panels differ in height. If the bar is stuck, start the new panel at its top rather than wherever the old one was.
    const root = rootRef.current;
    const bar = barRef.current;
    if (sticky && root && bar) {
      const stuckAt = parseFloat(getComputedStyle(bar).top) || 0;
      const rootTop = root.getBoundingClientRect().top;
      if (rootTop < stuckAt - 1) window.scrollTo({ top: window.scrollY + rootTop - stuckAt });
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.id === selectedId);
    // Arrows follow what is on screen: in right-to-left the first tab is on the right.
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (event.key === forward) next = (index + 1) % tabs.length;
    else if (event.key === backward) next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    select(tabs[next]!.id, true);
  };

  return (
    <div ref={rootRef} className="min-w-0">
      <div
        ref={barRef}
        className={cn(
          "z-30 -mx-4 border-b border-border bg-bg px-4",
          // Docks under the site header (3.5rem on phones, 4rem from md, plus its border and the iPhone top inset).
          sticky && "sticky top-[calc(var(--safe-top)+3.5rem+1px)] md:top-[calc(var(--safe-top)+4rem+1px)]",
        )}
      >
        <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="scroll-fade-x scrollbar-none flex gap-1">
          {tabs.map((tab) => {
            const selected = tab.id === selectedId;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  if (node) tabRefs.current.set(tab.id, node);
                  else tabRefs.current.delete(tab.id);
                }}
                type="button"
                role="tab"
                id={`${PREFIX}tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(tab.id, false)}
                // The underline is a border on a pseudo-element: it takes no space and survives forced-colors mode.
                className="relative shrink-0 px-3.5 py-3 text-sm font-semibold whitespace-nowrap text-muted transition-colors after:pointer-events-none after:absolute after:inset-x-2 after:bottom-0 after:hidden after:border-b-[3px] after:border-team hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-team aria-selected:text-text aria-selected:after:block"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={PREFIX + tab.id}
          data-tab={tab.id}
          aria-labelledby={`${PREFIX}tab-${tab.id}`}
          hidden={tab.id !== selectedId}
        >
          {/* Spacing lives on this wrapper: a hidden=until-found panel still draws its own padding and margin. */}
          <div className="space-y-8 pt-6">{tab.content}</div>
        </div>
      ))}
    </div>
  );
}
