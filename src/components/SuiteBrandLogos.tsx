"use client";

import React from "react";

export interface BrandLogoProps {
  className?: string;
}

/**
 * CarbonIQ: 6-sided Carbon hexagon + architectural open C-ring
 * + sp2 covalent double-bond bar + IQ focal node.
 */
export function CarbonIqLogoMark({ className = "h-8 w-8" }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 6-sided Carbon outer plate */}
      <polygon
        points="18,2 31.86,10 31.86,26 18,34 4.14,26 4.14,10"
        fill="#111317"
        stroke="#D97706"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Subtle inner hex facet */}
      <polygon
        points="18,5.2 29.09,11.6 29.09,24.4 18,30.8 6.91,24.4 6.91,11.6"
        stroke="#FFCC05"
        strokeOpacity="0.22"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Architectural open hexagonal C-monogram */}
      <polyline
        points="26.2,13.2 18,8.5 9.8,13.2 9.8,22.8 18,27.5 26.2,22.8"
        stroke="#FFCC05"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* sp2 covalent double-bond accent */}
      <line
        x1="13.2"
        y1="14.9"
        x2="13.2"
        y2="21.1"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* IQ focal spark completing the hexagon */}
      <polygon points="25.8,15.2 28.6,18 25.8,20.8 23,18" fill="#06B6D4" />
      <circle cx="25.8" cy="18" r="1.1" fill="#FFCC05" />
    </svg>
  );
}

/**
 * CarbonIQ Edge: 6-sided Carbon hexagon + hexagonal carbon-circuit processor
 * with radial telemetry traces and 6 vertex sensor nodes.
 */
export function EdgeLogoMark({ className = "h-8 w-8" }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 6-sided Carbon outer plate */}
      <polygon
        points="18,2 31.86,10 31.86,26 18,34 4.14,26 4.14,10"
        fill="#002236"
        stroke="#FFCC05"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Mid cyan telemetry circuit ring */}
      <polygon
        points="18,7.5 27.09,12.75 27.09,23.25 18,28.5 8.91,23.25 8.91,12.75"
        stroke="#06B6D4"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Radial circuit traces */}
      <line x1="18" y1="2" x2="18" y2="7.5" stroke="#06B6D4" strokeWidth="1.5" />
      <line x1="18" y1="28.5" x2="18" y2="34" stroke="#06B6D4" strokeWidth="1.5" />
      <line x1="4.14" y1="18" x2="8.91" y2="18" stroke="#FFCC05" strokeWidth="1.5" />
      <line x1="27.09" y1="18" x2="31.86" y2="18" stroke="#FFCC05" strokeWidth="1.5" />
      {/* Inner processor core */}
      <polygon
        points="18,13.2 22.16,15.6 22.16,20.4 18,22.8 13.84,20.4 13.84,15.6"
        fill="#06B6D4"
        fillOpacity="0.2"
        stroke="#FFCC05"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="2" fill="#06B6D4" />
      {/* 6 vertex telemetry nodes */}
      <circle cx="18" cy="2.3" r="1.4" fill="#06B6D4" />
      <circle cx="31.6" cy="10.1" r="1.4" fill="#FFCC05" />
      <circle cx="31.6" cy="25.9" r="1.4" fill="#06B6D4" />
      <circle cx="18" cy="33.7" r="1.4" fill="#FFCC05" />
      <circle cx="4.4" cy="25.9" r="1.4" fill="#06B6D4" />
      <circle cx="4.4" cy="10.1" r="1.4" fill="#FFCC05" />
    </svg>
  );
}

/**
 * EcoCycle: 6-sided Carbon hexagon formed by three 120-degree interlocking
 * hexagonal cycle arms (Scan -> Collect -> Weighbridge) around a gold value core.
 */
export function EcoCycleLogoMark({ className = "h-8 w-8" }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 6-sided Carbon outer plate */}
      <polygon
        points="18,2 31.86,10 31.86,26 18,34 4.14,26 4.14,10"
        fill="#002633"
        stroke="#06B6D4"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Arm 1: Scan (Telemetry Cyan) */}
      <polyline
        points="14.2,8.7 18,6.5 27.96,12.25 27.96,16.4"
        stroke="#06B6D4"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="26.2,14.5 27.96,16.5 29.7,14.5"
        stroke="#06B6D4"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Arm 2: Collect (Safety Ochre) */}
      <polyline
        points="27.96,19.8 27.96,23.75 18,29.5 14.4,27.4"
        stroke="#D97706"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="16.9,26.9 14.3,27.4 15.3,29.8"
        stroke="#D97706"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Arm 3: Weighbridge Lock (Signal Gold) */}
      <polyline
        points="11.5,25.75 8.04,23.75 8.04,12.25 11.6,10.2"
        stroke="#FFCC05"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="9.1,9.7 11.7,10.1 10.7,12.6"
        stroke="#FFCC05"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Central recovered-worth hexagonal core */}
      <polygon
        points="18,13.6 21.8,15.8 21.8,20.2 18,22.4 14.2,20.2 14.2,15.8"
        fill="#FFCC05"
        fillOpacity="0.22"
        stroke="#FFCC05"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="1.7" fill="#FFCC05" />
    </svg>
  );
}

/**
 * Resolves the intentional logo for each module in the 9-dot CO2 E.D.G.E. switcher.
 */
export function SuiteAppLogo({
  app,
  className = "h-8 w-8",
}: {
  app: string;
  className?: string;
}) {
  if (app === "hardware") return <EdgeLogoMark className={className} />;
  if (app === "circular") return <EcoCycleLogoMark className={className} />;
  return <CarbonIqLogoMark className={className} />;
}