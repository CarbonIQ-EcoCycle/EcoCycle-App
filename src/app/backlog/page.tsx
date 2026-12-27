"use client";

import React from "react";
import SymbolBacklogPanel from "../../components/SymbolBacklogPanel";

export default function SymbolBacklogPage() {
  return (
    <main className="min-h-screen bg-[#F7F6F2] px-4 py-8 text-[#111317]">
      <div className="mx-auto max-w-5xl space-y-6">
        <SymbolBacklogPanel />
      </div>
    </main>
  );
}