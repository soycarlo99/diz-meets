"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface MeetingStatusPollerProps {
  meetingId: string;
  status: string;
}

export function MeetingStatusPoller({ meetingId, status }: MeetingStatusPollerProps) {
  const router = useRouter();

  useEffect(() => {
    // Only poll if meeting is in PROCESSING state
    if (status !== "PROCESSING") {
      return;
    }

    console.log("Starting polling for meeting status...");

    // Poll every 3 seconds
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/meetings/${meetingId}`);
        if (response.ok) {
          const meeting = await response.json();
          console.log("Polling status:", meeting.status);

          // If status changed, refresh the page
          if (meeting.status !== status) {
            console.log("Status changed to:", meeting.status);
            router.refresh();
          }
        }
      } catch (error) {
        console.error("Error polling meeting status:", error);
      }
    }, 3000);

    return () => {
      console.log("Stopping polling");
      clearInterval(interval);
    };
  }, [meetingId, status, router]);

  return null;
}
