import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const appDir = fs.existsSync(path.join(root, "src", "app"))
  ? path.join(root, "src", "app")
  : path.join(root, "app");

// 1. Patch layout.tsx idempotently to mount Co2EdgeTopSuiteBar inside <body>
const layoutPath = path.join(appDir, "layout.tsx");
if (fs.existsSync(layoutPath)) {
  let layout = fs.readFileSync(layoutPath, "utf8");
  if (!layout.includes("Co2EdgeTopSuiteBar")) {
    const importLine = 'import Co2EdgeTopSuiteBar from "../components/Co2EdgeTopSuiteBar";\n';
    if (layout.includes('"use client"') || layout.includes("'use client'")) {
      layout = layout.replace(/(["']use client["'];?\s*\r?\n)/, `$1${importLine}`);
    } else {
      layout = importLine + layout;
    }
    if (/<body\b[^>]*>/.test(layout)) {
      layout = layout.replace(/(<body\b[^>]*>)/, "$1\n        <Co2EdgeTopSuiteBar />");
      fs.writeFileSync(layoutPath, layout, "utf8");
      console.log("  [PATCHED] layout.tsx with Co2EdgeTopSuiteBar");
    } else {
      console.log("  [WARN] Could not locate <body> tag in layout.tsx; skipped layout injection.");
    }
  } else {
    console.log("  [OK] layout.tsx already has Co2EdgeTopSuiteBar");
  }
}

// 2. Non-destructively wrap root page.tsx -> LegacyHomePage.tsx + Co2EdgeHeroLaunchpad
const pagePath = path.join(appDir, "page.tsx");
const legacyPath = path.join(appDir, "LegacyHomePage.tsx");

if (fs.existsSync(pagePath)) {
  const currentPage = fs.readFileSync(pagePath, "utf8");
  if (!fs.existsSync(legacyPath) && !currentPage.includes("Co2EdgeHeroLaunchpad")) {
    fs.writeFileSync(legacyPath, currentPage, "utf8");
    console.log("  [SAVED] Original root page preserved at LegacyHomePage.tsx");
  }

  if (fs.existsSync(legacyPath)) {
    const legacySrc = fs.readFileSync(legacyPath, "utf8");
    const hasMetadata = /export\s+const\s+metadata\b/.test(legacySrc);
    const hasDynamic = /export\s+const\s+dynamic\b/.test(legacySrc);
    const isClientLegacy = /^\s*["']use client["']/.test(legacySrc);

    const reExports = [];
    if (hasMetadata && !isClientLegacy) reExports.push('export { metadata } from "./LegacyHomePage";');
    if (hasDynamic && !isClientLegacy) reExports.push('export { dynamic } from "./LegacyHomePage";');

    const wrapperCode = `${reExports.join("\n")}${reExports.length ? "\n\n" : ""}import Co2EdgeHeroLaunchpad from "../components/Co2EdgeHeroLaunchpad";
import LegacyHomePage from "./LegacyHomePage";

export default function Co2EdgeRootLandingPage() {
  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-3">
        <Co2EdgeHeroLaunchpad />
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-16">
        <div className="overflow-hidden rounded-2xl border border-[#E0E0E0] shadow-sm">
          <LegacyHomePage />
        </div>
      </div>
    </div>
  );
}
`;
    fs.writeFileSync(pagePath, wrapperCode, "utf8");
    console.log("  [WRAPPED] page.tsx with Co2EdgeHeroLaunchpad + preserved LegacyHomePage");
  }
} else {
  console.log("  [WARN] page.tsx not found in", appDir);
}