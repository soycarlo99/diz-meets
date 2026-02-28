import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, CheckCircle, AlertCircle, Loader2, Calendar } from "lucide-react";
import { MeetingRecorder } from "@/components/meeting-recorder";
import { DeleteMeetingButton } from "@/components/delete-meeting-button";
import { MeetingStatusPoller } from "@/components/meeting-status-poller";
import { formatDistanceToNow } from "date-fns";

async function getMeeting(id: string, userId: string) {
  const meeting = await prisma.meeting.findFirst({
    where: {
      id,
      userId,
    },
    include: {
      transcription: true,
      summary: true,
    },
  });

  return meeting;
}

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user) {
    redirect("/login");
  }

  const meeting = await getMeeting(id, session.user.id);

  if (!meeting) {
    redirect("/dashboard");
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "SCHEDULED":
        return (
          <Badge variant="outline">
            <Clock className="h-3 w-3 mr-1" />
            Scheduled
          </Badge>
        );
      case "RECORDING":
        return (
          <Badge className="bg-red-500">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Recording
          </Badge>
        );
      case "PROCESSING":
        return (
          <Badge className="bg-yellow-500">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case "COMPLETED":
        return (
          <Badge className="bg-green-500">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "FAILED":
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Auto-refresh when processing */}
        <MeetingStatusPoller meetingId={meeting.id} status={meeting.status} />

        {/* Header */}
        <div className="mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold dark:text-white">{meeting.title}</h1>
            {meeting.description && (
              <p className="text-gray-600 dark:text-gray-300 mt-2">{meeting.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(meeting.status)}
            <DeleteMeetingButton
              meetingId={meeting.id}
              meetingTitle={meeting.title}
              variant="destructive"
              size="default"
              redirectToDashboard={true}
            />
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {formatDistanceToNow(new Date(meeting.createdAt), { addSuffix: true })}
          </span>
          {meeting.duration && (
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {Math.floor(meeting.duration / 60)} minutes
            </span>
          )}
        </div>
      </div>

      {/* Recording Section */}
      {(meeting.status === "SCHEDULED" || meeting.status === "RECORDING") && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="dark:text-white">Record Meeting</CardTitle>
            <CardDescription className="dark:text-gray-400">
              Click the button below to start recording your meeting
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MeetingRecorder meetingId={meeting.id} status={meeting.status} />
          </CardContent>
        </Card>
      )}

      {/* Results Tabs */}
      {(meeting.status === "COMPLETED" || meeting.status === "PROCESSING") && (
        <Tabs defaultValue="summary" className="space-y-4">
          <TabsList>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="transcription">Transcription</TabsTrigger>
          </TabsList>

          <TabsContent value="summary">
            <Card>
              <CardHeader>
                <CardTitle className="dark:text-white">AI-Generated Summary</CardTitle>
                <CardDescription className="dark:text-gray-400">
                  Key points and takeaways from your meeting
                </CardDescription>
              </CardHeader>
              <CardContent>
                {meeting.summary?.status === "COMPLETED" ? (
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-semibold mb-2 dark:text-white">Summary</h3>
                      <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">
                        {meeting.summary.content}
                      </p>
                    </div>
                    {meeting.summary.keyPoints.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-2 dark:text-white">Key Points</h3>
                        <ul className="list-disc list-inside space-y-1">
                          {meeting.summary.keyPoints.map((point, idx) => (
                            <li key={idx} className="text-gray-700 dark:text-gray-200">
                              {point}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : meeting.summary?.status === "PROCESSING" ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center space-y-2">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600 dark:text-blue-400" />
                      <p className="text-gray-600 dark:text-gray-400">Generating AI summary...</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                    No summary available yet
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="transcription">
            <Card>
              <CardHeader>
                <CardTitle className="dark:text-white">Transcription</CardTitle>
                <CardDescription className="dark:text-gray-400">
                  Full transcription of your meeting
                </CardDescription>
              </CardHeader>
              <CardContent>
                {meeting.transcription?.status === "COMPLETED" ? (
                  <div className="prose max-w-none">
                    <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">
                      {meeting.transcription.content}
                    </p>
                  </div>
                ) : meeting.transcription?.status === "PROCESSING" ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center space-y-2">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600 dark:text-blue-400" />
                      <p className="text-gray-600 dark:text-gray-400">Transcribing audio...</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                    No transcription available yet
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Audio Player */}
      {meeting.audioFilePath && meeting.status === "COMPLETED" && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="dark:text-white">Recording</CardTitle>
            <CardDescription className="dark:text-gray-400">Listen to the original audio</CardDescription>
          </CardHeader>
          <CardContent>
            <audio controls className="w-full" preload="metadata">
              <source src={`/api/audio/${meeting.id}`} />
              Your browser does not support the audio element.
            </audio>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
