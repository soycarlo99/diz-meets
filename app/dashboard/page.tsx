import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { NewMeetingDialog } from "@/components/new-meeting-dialog";
import { MeetingCard } from "@/components/meeting-card";
import { DashboardPoller } from "@/components/dashboard-poller";

async function getMeetings(userId: string) {
  return await prisma.meeting.findMany({
    where: { userId },
    include: {
      transcription: true,
      summary: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const meetings = await getMeetings(session.user.id);
  const upcomingMeetings = meetings.filter((m) => m.status === "SCHEDULED");
  const pastMeetings = meetings.filter((m) => m.status !== "SCHEDULED");

  // Check if any meetings are actively processing
  const hasActiveProcessing = meetings.some(
    (m) => m.status === "PROCESSING" || m.status === "RECORDING"
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Auto-refresh when processing */}
        <DashboardPoller hasActiveProcessing={hasActiveProcessing} />

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold dark:text-white">My Meetings</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Record, transcribe, and summarize your meetings
          </p>
        </div>
        <NewMeetingDialog>
          <Button size="lg">
            <Plus className="h-5 w-5 mr-2" />
            New Meeting
          </Button>
        </NewMeetingDialog>
      </div>

      {/* Empty State */}
      {meetings.length === 0 && (
        <Card className="text-center py-12">
          <CardContent className="pt-6">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No meetings yet</h3>
            <p className="text-gray-600 mb-6">
              Create your first meeting to get started with AI transcription
            </p>
            <NewMeetingDialog>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Meeting
              </Button>
            </NewMeetingDialog>
          </CardContent>
        </Card>
      )}

      {/* Upcoming Meetings */}
      {upcomingMeetings.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 dark:text-white">Upcoming</h2>
          <div className="grid gap-4">
            {upcomingMeetings.map((meeting) => (
              <MeetingCard
                key={meeting.id}
                meeting={meeting}
                showScheduledInfo={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* Past Meetings */}
      {pastMeetings.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4 dark:text-white">Past Meetings</h2>
          <div className="grid gap-4">
            {pastMeetings.map((meeting) => (
              <MeetingCard key={meeting.id} meeting={meeting} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
