"use client";

import React from "react";

export interface Co2EdgeLogoProps {
  size?: "compact" | "hero" | "bare";
  className?: string;
}

function HexCircuitMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer gold hexagonal frame */}
      <polygon
        points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
        stroke="#FFCC05"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Mid cyan circuit ring */}
      <polygon
        points="24,10 36,17 36,31 24,38 12,31 12,17"
        stroke="#06B6D4"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Inner carbon core hexagon */}
      <polygon
        points="24,17 30,20.5 30,27.5 24,31 18,27.5 18,20.5"
        fill="#00273D"
        stroke="#FFCC05"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Radial circuit traces */}
      <line x1="24" y1="3" x2="24" y2="10" stroke="#06B6D4" strokeWidth="1.6" />
      <line x1="24" y1="38" x2="24" y2="45" stroke="#06B6D4" strokeWidth="1.6" />
      <line x1="6" y1="24" x2="12" y2="24" stroke="#FFCC05" strokeWidth="1.6" />
      <line x1="36" y1="24" x2="42" y2="24" stroke="#FFCC05" strokeWidth="1.6" />
      <line x1="15" y1="12" x2="18" y2="20.5" stroke="#06B6D4" strokeWidth="1.4" />
      <line x1="33" y1="36" x2="30" y2="27.5" stroke="#06B6D4" strokeWidth="1.4" />
      {/* Telemetry circuit nodes */}
      <circle cx="24" cy="3" r="2.1" fill="#06B6D4" />
      <circle cx="42" cy="13.5" r="2.1" fill="#FFCC05" />
      <circle cx="42" cy="34.5" r="2.1" fill="#06B6D4" />
      <circle cx="24" cy="45" r="2.1" fill="#FFCC05" />
      <circle cx="6" cy="34.5" r="2.1" fill="#06B6D4" />
      <circle cx="6" cy="13.5" r="2.1" fill="#FFCC05" />
      <circle cx="24" cy="24" r="2.4" fill="#06B6D4" />
    </svg>
  );
}

export function Co2Formula({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline font-black tracking-tight ${className}`}>
      <span>CO</span>
      <sub className="relative -bottom-[0.18em] ml-[0.04em] text-[0.68em] font-extrabold leading-none text-[#FFCC05]">
        2
      </sub>
    </span>
  );
}

export function Co2TextMark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 whitespace-nowrap ${className}`}>
      <Co2Formula />
      <span className="font-semibold tracking-[0.12em]">
        E<span className="text-[#FFCC05]">.</span>D<span className="text-[#FFCC05]">.</span>G
        <span className="text-[#FFCC05]">.</span>E<span className="text-[#FFCC05]">.</span>
      </span>
    </span>
  );
}

export default function Co2EdgeLogo({
  size = "compact",
  className = "",
}: Co2EdgeLogoProps) {
  if (size === "bare") {
    return (
      <span
        className={`inline-flex items-center gap-2 whitespace-nowrap text-white select-none ${className}`}
        aria-label="CO2 E.D.G.E."
      >
        <HexCircuitMark className="h-6 w-6 shrink-0" />
        <Co2Formula className="text-base text-white" />
        <span className="h-4 w-[1.5px] bg-[#06B6D4]/85" aria-hidden="true" />
        <span className="text-sm font-medium tracking-[0.14em] text-white">
          E<span className="text-[#FFCC05]">.</span>D<span className="text-[#FFCC05]">.</span>G
          <span className="text-[#FFCC05]">.</span>E<span className="text-[#FFCC05]">.</span>
        </span>
      </span>
    );
  }

  const isHero = size === "hero";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap select-none rounded-lg border border-[#FFCC05]/80 bg-[#003654] shadow-sm ${
        isHero
          ? "gap-3.5 px-4 py-2 ring-1 ring-[#06B6D4]/30"
          : "gap-2 px-2.5 py-1 ring-1 ring-[#06B6D4]/25"
      } ${className}`}
      style={{
        fontFamily:
          '"Segoe UI", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      }}
      aria-label="CO2 E.D.G.E."
    >
      <HexCircuitMark className={isHero ? "h-9 w-9 shrink-0" : "h-5 w-5 shrink-0"} />
      <Co2Formula
        className={isHero ? "text-2xl text-white leading-none" : "text-sm text-white leading-none"}
      />
      <span
        className={
          isHero
            ? "h-6 w-[2px] rounded-full bg-[#06B6D4]"
            : "h-3.5 w-[1.5px] rounded-full bg-[#06B6D4]"
        }
        aria-hidden="true"
      />
      <span
        className={
          isHero
            ? "text-xl font-medium tracking-[0.14em] text-white leading-none"
            : "text-xs font-medium tracking-[0.13em] text-white leading-none"
        }
      >
        E<span className="text-[#FFCC05]">.</span>D<span className="text-[#FFCC05]">.</span>G
        <span className="text-[#FFCC05]">.</span>E<span className="text-[#FFCC05]">.</span>
      </span>
    </span>
  );
}