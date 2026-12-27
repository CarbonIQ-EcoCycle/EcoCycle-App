"use client";

import React from "react";
import Co2EdgeShell from "../../components/Co2EdgeShell";
import SymbolBacklogPanel from "../../components/SymbolBacklogPanel";

export default function SymbolBacklogPage() {
  return (
    <Co2EdgeShell
      moduleTitle="Circular & Symbol Backlog"
      moduleSubtitle="Offline O(1) Upcycling & UG Department Demand"
    >
      <SymbolBacklogPanel />
    </Co2EdgeShell>
  );
}