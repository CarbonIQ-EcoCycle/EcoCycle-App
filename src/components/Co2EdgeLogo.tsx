"use client";

import React from "react";
import { HeritageHexMark } from "./HeritageMarks";

export interface Co2EdgeLogoProps {
  size?: "compact" | "hero" | "bare";
  className?: string;
}

function HexCircuitMark({ className = "h-6 w-6" }: { className?: string }) {
  return <HeritageHexMark variant="sankofa" className={className} />;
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