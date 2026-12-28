"use client";

import React from "react";

export type SuiteIconName =
  | "suite-switcher"
  | "edge-hardware"
  | "water-shield"
  | "air-sensor"
  | "waste-scan"
  | "collector-route"
  | "weighbridge-lock"
  | "clean-gold"
  | "dvla-chassis"
  | "clean-supply"
  | "clean-route"
  | "mrv-verified";

export type SuiteIconTone =
  | "cyan"
  | "gold"
  | "ochre"
  | "steel"
  | "crimson"
  | "muted";

const TONE_HEX: Record<SuiteIconTone, string> = {
  cyan: "#06B6D4",
  gold: "#FFCC05",
  ochre: "#D97706",
  steel: "#1D4ED8",
  crimson: "#DC2626",
  muted: "#64748B",
};

const DEFAULT_TONE: Record<SuiteIconName, SuiteIconTone> = {
  "suite-switcher": "gold",
  "edge-hardware": "cyan",
  "water-shield": "cyan",
  "air-sensor": "ochre",
  "waste-scan": "cyan",
  "collector-route": "ochre",
  "weighbridge-lock": "steel",
  "clean-gold": "gold",
  "dvla-chassis": "cyan",
  "clean-supply": "ochre",
  "clean-route": "cyan",
  "mrv-verified": "steel",
};

export interface SuiteIconProps {
  name: SuiteIconName;
  size?: number;
  tone?: SuiteIconTone;
  className?: string;
  label?: string;
}

export function SuiteIcon({
  name,
  size = 20,
  tone,
  className = "",
  label,
}: SuiteIconProps) {
  const accent = TONE_HEX[tone ?? DEFAULT_TONE[name]];
  const a11yProps = label
    ? { role: "img" as const, "aria-label": label }
    : { "aria-hidden": true as const };

  const baseProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    stroke: "currentColor",
    strokeWidth: 1.85,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: `inline-block shrink-0 align-middle ${className}`,
    ...a11yProps,
  };

  switch (name) {
    case "suite-switcher":
      return (
        <svg {...baseProps}>
          <rect x="3" y="3" width="4.5" height="4.5" rx="1.1" fill={accent} fillOpacity="0.28" />
          <rect x="9.75" y="3" width="4.5" height="4.5" rx="1.1" />
          <rect x="16.5" y="3" width="4.5" height="4.5" rx="1.1" />
          <rect x="3" y="9.75" width="4.5" height="4.5" rx="1.1" />
          <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1.1" fill={accent} stroke={accent} />
          <rect x="16.5" y="9.75" width="4.5" height="4.5" rx="1.1" />
          <rect x="3" y="16.5" width="4.5" height="4.5" rx="1.1" />
          <rect x="9.75" y="16.5" width="4.5" height="4.5" rx="1.1" />
          <rect x="16.5" y="16.5" width="4.5" height="4.5" rx="1.1" fill={accent} fillOpacity="0.28" />
        </svg>
      );

    case "edge-hardware":
      return (
        <svg {...baseProps}>
          <polygon points="12,2.5 20,7 20,17 12,21.5 4,17 4,7" fill={accent} fillOpacity="0.14" />
          <rect x="8.5" y="8.5" width="7" height="7" rx="1.2" stroke={accent} />
          <path d="M12 2.5V8.5M12 15.5V21.5M4 12H8.5M15.5 12H20" />
          <circle cx="12" cy="12" r="1.2" fill={accent} stroke="none" />
        </svg>
      );

    case "water-shield":
      return (
        <svg {...baseProps}>
          <path
            d="M12 2.5L19.5 5.5V11.2C19.5 16.1 16.3 20 12 21.5C7.7 20 4.5 16.1 4.5 11.2V5.5L12 2.5Z"
            fill={accent}
            fillOpacity="0.14"
          />
          <path
            d="M12 7.2C12 7.2 8.7 11.1 8.7 13.4C8.7 15.2 10.2 16.7 12 16.7C13.8 16.7 15.3 15.2 15.3 13.4C15.3 11.1 12 7.2 12 7.2Z"
            fill={accent}
            fillOpacity="0.32"
            stroke={accent}
          />
        </svg>
      );

    case "air-sensor":
      return (
        <svg {...baseProps}>
          <rect x="9.5" y="7" width="7" height="10" rx="1.8" fill={accent} fillOpacity="0.16" />
          <path d="M2.5 9.5H6.5C7.6 9.5 8 8.8 7.6 8" />
          <path d="M2.5 12.5H7.2" />
          <path d="M3.5 15.5H6.2" />
          <path d="M19 8.5C20.4 10.4 20.4 13.6 19 15.5" stroke={accent} />
          <path d="M21 6.5C23 9.7 23 14.3 21 17.5" stroke={accent} strokeOpacity="0.7" />
        </svg>
      );

    case "waste-scan":
      return (
        <svg {...baseProps}>
          <path d="M3 7V4.5A1.5 1.5 0 014.5 3H7M17 3H19.5A1.5 1.5 0 0121 4.5V7M21 17V19.5A1.5 1.5 0 0119.5 21H17M7 21H4.5A1.5 1.5 0 013 19.5V17" />
          <path
            d="M10.2 5.5H13.8V7.6L15 9.2V17.2A1.3 1.3 0 0113.7 18.5H10.3A1.3 1.3 0 019 17.2V9.2L10.2 7.6V5.5Z"
            fill={accent}
            fillOpacity="0.22"
          />
          <path d="M7.5 12.5H16.5" stroke={accent} />
        </svg>
      );

    case "collector-route":
      return (
        <svg {...baseProps}>
          <path d="M2.5 16.5V11.5H12.5V16.5H2.5Z" fill={accent} fillOpacity="0.16" />
          <path d="M12.5 12.5H16.2L18.5 14.8V16.5H12.5" />
          <circle cx="6" cy="17.2" r="1.7" />
          <circle cx="15.5" cy="17.2" r="1.7" />
          <path d="M17.5 8.8C17.5 8.8 20.5 6.3 20.5 4.4A3 3 0 1014.5 4.4C14.5 6.3 17.5 8.8 17.5 8.8Z" fill={accent} fillOpacity="0.28" stroke={accent} />
          <path d="M5.5 9.5C5.5 7 8 6.5 10.5 6.5H12.2" strokeDasharray="2 2" />
        </svg>
      );

    case "weighbridge-lock":
      return (
        <svg {...baseProps}>
          <path d="M4 7.5H20M12 4.5V19.5M8.5 19.5H15.5" />
          <path d="M4.5 7.5L2.5 12.5H6.5L4.5 7.5Z" fill={accent} fillOpacity="0.22" />
          <path d="M19.5 7.5L17.5 12.5H21.5L19.5 7.5Z" fill={accent} fillOpacity="0.22" />
          <rect x="9.5" y="12.5" width="5" height="4.2" rx="1" fill={accent} fillOpacity="0.3" stroke={accent} />
          <path d="M10.7 12.5V11.2A1.3 1.3 0 0113.3 11.2V12.5" stroke={accent} />
        </svg>
      );

    case "clean-gold":
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="8.8" fill={accent} fillOpacity="0.14" />
          <path d="M12 17.2V7.2" />
          <path d="M12 13.5C9.2 13.5 7.8 11.6 7.8 9.2C10.2 9.2 12 10.7 12 13.5Z" fill={accent} fillOpacity="0.45" stroke={accent} />
          <path d="M12 11.2C14.8 11.2 16.2 9.3 16.2 6.9C13.8 6.9 12 8.4 12 11.2Z" fill={accent} fillOpacity="0.45" stroke={accent} />
        </svg>
      );

    case "dvla-chassis":
      return (
        <svg {...baseProps}>
          <path d="M3 7.5V5A1.5 1.5 0 014.5 3.5H7M17 3.5H19.5A1.5 1.5 0 0121 5V7.5M21 16.5V19A1.5 1.5 0 0119.5 20.5H17M7 20.5H4.5A1.5 1.5 0 013 19V16.5" />
          <rect x="6.8" y="8.2" width="10.4" height="7.6" rx="2.2" fill={accent} fillOpacity="0.18" />
          <path d="M5 12H19" stroke={accent} />
          <path d="M9.5 6.8V8.2M14.5 6.8V8.2M9.5 15.8V17.2M14.5 15.8V17.2" />
        </svg>
      );

    case "clean-supply":
      return (
        <svg {...baseProps}>
          <path
            d="M12 3.2C13.8 5.4 14.8 6.9 14.8 8.4A2.8 2.8 0 119.2 8.4C9.2 6.9 10.2 5.4 12 3.2Z"
            fill={accent}
            fillOpacity="0.4"
            stroke={accent}
          />
          <path
            d="M7.5 12.2H16.5L17.4 15.6C17.9 17.8 16.2 20 13.9 20H10.1C7.8 20 6.1 17.8 6.6 15.6L7.5 12.2Z"
            fill={accent}
            fillOpacity="0.16"
          />
          <path d="M8.5 15.8L10.3 14.8L12 15.8L13.7 14.8L15.5 15.8" />
        </svg>
      );

    case "clean-route":
      return (
        <svg {...baseProps}>
          <path d="M5 19.5H13.5A3 3 0 0013.5 13.5H9.5A3 3 0 019.5 7.5H13.5" />
          <circle cx="5" cy="19.5" r="1.4" fill="currentColor" stroke="none" />
          <path
            d="M14.5 8.5C14.5 5.4 17 3.5 20.2 3.5C20.2 6.7 18.3 9.2 15.2 9.2L14.5 8.5Z"
            fill={accent}
            fillOpacity="0.4"
            stroke={accent}
          />
        </svg>
      );

    case "mrv-verified":
    default:
      return (
        <svg {...baseProps}>
          <path
            d="M12 2.5L19.5 5.5V11.2C19.5 16.1 16.3 20 12 21.5C7.7 20 4.5 16.1 4.5 11.2V5.5L12 2.5Z"
            fill={accent}
            fillOpacity="0.14"
          />
          <path d="M9 11.6L11.1 13.7L15.5 9.3" stroke={accent} strokeWidth={2.1} />
          <path d="M9.5 16.6H14.5" strokeOpacity="0.7" />
        </svg>
      );
  }
}