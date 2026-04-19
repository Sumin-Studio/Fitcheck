"use client";

import { useEffect, useState } from "react";

function generateCode(): string {
  return (
    "#" +
    Math.floor(Math.random() * 99999)
      .toString()
      .padStart(5, "0") +
    "//"
  );
}

const SIDE_CODES = Array.from({ length: 16 }, generateCode);

export function HudOverlay() {
  const [time, setTime] = useState("");

  useEffect(() => {
    function tick() {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("en-AU", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    }
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-2 bg-gradient-to-b from-black/40 to-transparent">
        <div className="flex items-center gap-4">
          <span className="font-mono text-[9px] text-foreground/50 tracking-widest">
            19 5 3 21 18 9 20 25
          </span>
          <span className="font-[var(--font-pixel)] text-[8px] text-foreground/70 tracking-wider">
            CCWW
          </span>
          <span className="font-[var(--font-pixel)] text-[8px] text-primary/80">
            TR521
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-[var(--font-pixel)] text-[8px] text-foreground/70">
            {new Date().toLocaleDateString("en-AU", {
              day: "2-digit",
              month: "2-digit",
            })}
          </span>
          <span className="font-[var(--font-pixel)] text-[8px] text-foreground/70">
            {time}
          </span>
        </div>
      </div>

      {/* Right side data column */}
      <div className="absolute top-12 right-3 bottom-12 w-16 overflow-hidden">
        <div className="data-scroll">
          {[...SIDE_CODES, ...SIDE_CODES].map((code, i) => (
            <p
              key={i}
              className="font-mono text-[8px] text-foreground/25 leading-relaxed text-right"
            >
              {code}
            </p>
          ))}
        </div>
      </div>

      {/* Bottom-right tracking widget */}
      <div className="absolute bottom-3 right-3 flex flex-col items-end gap-0.5">
        <span className="font-mono text-[8px] text-foreground/30">X X 5 X 2</span>
        <span className="font-mono text-[8px] text-foreground/30">↗ X 1 ↗</span>
        <span className="font-mono text-[10px] text-foreground/40">⌖</span>
      </div>

      {/* Corner frame brackets (red) */}
      <div className="absolute top-8 left-3 w-8 h-8 border-t-2 border-l-2 border-primary/50" />
      <div className="absolute top-8 right-20 w-8 h-8 border-t-2 border-r-2 border-primary/50" />
      <div className="absolute bottom-8 left-3 w-8 h-8 border-b-2 border-l-2 border-primary/50" />
      <div className="absolute bottom-8 right-20 w-8 h-8 border-b-2 border-r-2 border-primary/50" />

      {/* System label */}
      <div className="absolute bottom-2 left-3">
        <span className="font-[var(--font-pixel)] text-[7px] text-foreground/30 tracking-wider">
          SYS:FITCHECK v1.0
        </span>
      </div>
    </div>
  );
}
