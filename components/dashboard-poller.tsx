"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface DashboardPollerProps {
  hasActiveProcessing: boolean;
}

export function DashboardPoller({ hasActiveProcessing }: DashboardPollerProps) {
  const router = useRouter();

  useEffect(() => {
    // Only poll if there are meetings being processed or recorded
    if (!hasActiveProcessing) {
      return;
    }

    console.log("Starting dashboard polling...");

    // Poll every 5 seconds to refresh meeting statuses
    const interval = setInterval(() => {
      router.refresh();
    }, 5000);

    return () => {
      console.log("Stopping dashboard polling");
      clearInterval(interval);
    };
  }, [hasActiveProcessing, router]);

  return null;
}
