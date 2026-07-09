import { useEffect, useState } from "react";
import { Joyride, STATUS } from "react-joyride";
import { useAuth } from "@/context/AuthContext";

const STEPS = [
  {
    target: '[data-testid="nav-data-entry"]',
    title: "Log your monthly activity here",
    content:
      "Enter monthly fuel, electricity and travel numbers straight from your bills. You'll see the calculated emissions as you type.",
    disableBeacon: true,
  },
  {
    target: '[data-testid="nav-dashboard"]',
    title: "Your dashboard",
    content:
      "See total emissions, monthly trend, and a breakdown across Scope 1/2/3. Click any chart segment to filter the entries table below.",
  },
  {
    target: '[data-testid="download-report-btn"]',
    title: "One-click reports",
    content: "Generate a clean PDF report of the selected period, ready to share with auditors or ESG teams.",
  },
  {
    target: '[data-testid="nav-methodology"]',
    title: "Transparent methodology",
    content:
      "Every emission factor we use is published — IPCC, CEA, DEFRA. Click any info icon in the app to see the exact source of a number.",
  },
];

export default function OnboardingTour() {
  const { user, markOnboarded } = useAuth();
  const [run, setRun] = useState(false);

  useEffect(() => {
    if (user && user.role === "client" && user.onboarded === false) {
      // small delay to let layout mount
      const t = setTimeout(() => setRun(true), 400);
      return () => clearTimeout(t);
    }
  }, [user]);

  if (!user || user.role !== "client") return null;

  const handleCallback = (data) => {
    const { status } = data;
    if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status)) {
      setRun(false);
      markOnboarded();
    }
  };

  return (
    <Joyride
      steps={STEPS}
      run={run}
      continuous
      showSkipButton
      showProgress
      callback={handleCallback}
      styles={{
        options: {
          arrowColor: "#1C1C1F",
          backgroundColor: "#1C1C1F",
          overlayColor: "rgba(0,0,0,0.6)",
          primaryColor: "#4A7C59",
          textColor: "#F4F4F5",
          zIndex: 10000,
        },
        buttonNext: { backgroundColor: "#4A7C59", borderRadius: 4, fontFamily: "IBM Plex Sans" },
        buttonBack: { color: "#A1A1AA" },
        buttonSkip: { color: "#A1A1AA" },
      }}
      locale={{ last: "Got it" }}
    />
  );
}
