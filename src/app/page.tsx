import Co2EdgeHeroLaunchpad from "../components/Co2EdgeHeroLaunchpad";
import LegacyHomePage from "./LegacyHomePage";

export default function Co2EdgeRootLandingPage() {
  return (
    <div className="space-y-5">
      <Co2EdgeHeroLaunchpad />
      <LegacyHomePage />
    </div>
  );
}