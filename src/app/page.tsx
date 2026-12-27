import Co2EdgeHeroLaunchpad from "../components/Co2EdgeHeroLaunchpad";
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
