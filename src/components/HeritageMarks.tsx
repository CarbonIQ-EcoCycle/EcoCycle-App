"use client";

import React from "react";

export type HeritageVariant = "sankofa" | "nkonsonkonson" | "fihankra";

export interface HeritageMarkProps {
  className?: string;
  variant?: HeritageVariant;
}

/**
 * Sankofa-Hex: 6-sided Carbon (Z=6) hexagon cradling the symmetrical
 * Adinkra Sankofa heart ("go back and reclaim value") around a cyan
 * verification-diamond core.
 */
export function SankofaHexMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <polygon
        points="18,2 31.86,10 31.86,26 18,34 4.14,26 4.14,10"
        fill="#002236"
        stroke="#FFCC05"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <polygon
        points="18,4.8 29.43,11.4 29.43,24.6 18,31.2 6.57,24.6 6.57,11.4"
        stroke="#06B6D4"
        strokeOpacity="0.28"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Left Sankofa spiral heart lobe */}
      <path
        d="M18 26.8 C13.2 24.0, 8.7 19.6, 8.7 14.6 C8.7 10.7, 11.4 8.7, 14.2 9.0 C16.0 9.2, 16.7 11.1, 16.4 13.1 C16.1 14.8, 14.5 16.0, 12.9 15.3 C11.7 14.7, 11.6 13.1, 12.7 12.3 C13.6 11.7, 14.6 12.3, 14.3 13.4"
        stroke="#FFCC05"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right Sankofa spiral heart lobe (exact mirror) */}
      <path
        d="M18 26.8 C22.8 24.0, 27.3 19.6, 27.3 14.6 C27.3 10.7, 24.6 8.7, 21.8 9.0 C20.0 9.2, 19.3 11.1, 19.6 13.1 C19.9 14.8, 21.5 16.0, 23.1 15.3 C24.3 14.7, 24.4 13.1, 23.3 12.3 C22.4 11.7, 21.4 12.3, 21.7 13.4"
        stroke="#FFCC05"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Central telemetry/value diamond seed */}
      <polygon
        points="18,16.4 19.8,19.0 18,21.6 16.2,19.0"
        fill="#06B6D4"
      />
      <circle cx="18" cy="19.0" r="0.85" fill="#FFCC05" />
      {/* Vertical symmetry axis nodes */}
      <circle cx="18" cy="2.3" r="1.25" fill="#06B6D4" />
      <circle cx="18" cy="33.7" r="1.25" fill="#06B6D4" />
    </svg>
  );
}

/**
 * Nkonsonkonson-Hex: Interlocking geometric chain links representing
 * unbroken chain-of-custody and two-stage verification across all apps.
 */
export function NkonsonkonsonHexMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <polygon
        points="18,2 31.86,10 31.86,26 18,34 4.14,26 4.14,10"
        fill="#002236"
        stroke="#FFCC05"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      {/* Outer left & right chain links */}
      <rect
        x="8.2"
        y="13.8"
        width="9.4"
        height="8.4"
        rx="3.2"
        stroke="#06B6D4"
        strokeWidth="1.9"
      />
      <rect
        x="18.4"
        y="13.8"
        width="9.4"
        height="8.4"
        rx="3.2"
        stroke="#06B6D4"
        strokeWidth="1.9"
      />
      {/* Vertical interlocking central knot */}
      <rect
        x="13.6"
        y="9.2"
        width="8.8"
        height="17.6"
        rx="3.4"
        fill="#002236"
        fillOpacity="0.88"
        stroke="#FFCC05"
        strokeWidth="1.9"
      />
      <circle cx="18" cy="18" r="2.0" fill="#06B6D4" />
      <circle cx="18" cy="18" r="0.8" fill="#FFCC05" />
    </svg>
  );
}

/**
 * Fihankra-Hex: Symmetrical courtyard enclosure symbolizing security,
 * fail-closed safety locks, and sovereign resilience.
 */
export function FihankraHexMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <polygon
        points="18,2 31.86,10 31.86,26 18,34 4.14,26 4.14,10"
        fill="#002236"
        stroke="#FFCC05"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      {/* Left compound wall */}
      <path
        d="M15.8 9.2 H11.2 V14.6 H9.0 V21.4 H11.2 V26.8 H15.8"
        stroke="#FFCC05"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right compound wall */}
      <path
        d="M20.2 9.2 H24.8 V14.6 H27.0 V21.4 H24.8 V26.8 H20.2"
        stroke="#FFCC05"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner courtyard lock chamber */}
      <rect
        x="14.2"
        y="14.2"
        width="7.6"
        height="7.6"
        rx="1.5"
        fill="#06B6D4"
        fillOpacity="0.22"
        stroke="#06B6D4"
        strokeWidth="1.6"
      />
      <circle cx="18" cy="18" r="1.4" fill="#FFCC05" />
    </svg>
  );
}

export function HeritageHexMark({
  className = "h-7 w-7",
  variant = "sankofa",
}: HeritageMarkProps) {
  if (variant === "nkonsonkonson") {
    return <NkonsonkonsonHexMark className={className} />;
  }
  if (variant === "fihankra") {
    return <FihankraHexMark className={className} />;
  }
  return <SankofaHexMark className={className} />;
}