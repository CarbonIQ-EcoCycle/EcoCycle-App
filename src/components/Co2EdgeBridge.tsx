"use client";

import React from "react";

export default function Co2EdgeBridge() {
  return (
    <aside
      aria-label="CO2 EDGE Ecosystem Bridge to CarbonIQ"
      className="ec-co2edge-bridge"
    >
      <div className="ec-co2edge-left">
        <div className="ec-co2edge-pill">
          <span className="ec-co2edge-dot" aria-hidden="true" />
          <span>CO<sub>2</sub> EDGE ECOSYSTEM | ECOCYCLE + CARBONIQ</span>
        </div>
        <h3 className="ec-co2edge-title">
          Switch to CarbonIQ for Clean-Air Corridors, Hotspots &amp; Solar Planning
        </h3>
        <p className="ec-co2edge-copy">
          EcoCycle handles waste scanning and circular recovery while{" "}
          <strong>CarbonIQ</strong> powers offline air-quality hotspot spotting,
          low-emission routing, and midday solar shifting inside CO<sub>2</sub> EDGE.
        </p>
      </div>

      <div className="ec-co2edge-actions">
        <a
          href="https://carbon-iq-app.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="ec-co2edge-btn ec-co2edge-btn-gold"
          aria-label="Open CarbonIQ in a new tab"
        >
          <svg viewBox="0 0 20 20" className="ec-co2edge-icon" aria-hidden="true">
            <path
              d="M4 14.5L8.5 10L11.5 13L16 7.5M12.5 7.5H16V11"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Open CarbonIQ</span>
        </a>

        <a
          href="https://carboniq-edge.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="ec-co2edge-btn ec-co2edge-btn-ghost"
          aria-label="Open CO2 EDGE Hardware Console in a new tab"
        >
          <span>Edge Console</span>
        </a>
      </div>
    </aside>
  );
}