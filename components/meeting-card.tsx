"use client";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, AlertCircle, Loader2, Calendar } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { DeleteMeetingButton } from "@/components/delete-meeting-button";

interface Meeting {
  id: string;
  title: string;
  description: string | null;
  status: string;
  scheduledAt: Date | null;
  createdAt: Date;
  duration: number | null;
}

interface MeetingCardProps {
  meeting: Meeting;
  showScheduledInfo?: boolean;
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

export function MeetingCard({ meeting, showScheduledInfo = false }: MeetingCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow dark:bg-gray-800 dark:border-gray-700">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <Link href={`/meetings/${meeting.id}`} className="flex-1 min-w-0">
            <div>
              <CardTitle className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors dark:text-white">
                {meeting.title}
              </CardTitle>
              {meeting.description && (
                <CardDescription className="mt-1 dark:text-gray-300">
                  {meeting.description}
                </CardDescription>
              )}
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                {showScheduledInfo && meeting.scheduledAt ? (
                  <span>
                    Scheduled for {new Date(meeting.scheduledAt).toLocaleString()}
                  </span>
                ) : (
                  <>
                    {meeting.createdAt && (
                      <span>
                        {formatDistanceToNow(new Date(meeting.createdAt), {
                          addSuffix: true,
                        })}
                      </span>
                    )}
                    {meeting.duration && (
                      <span>{Math.floor(meeting.duration / 60)} min</span>
                    )}
                  </>
                )}
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            {getStatusBadge(meeting.status)}
            <DeleteMeetingButton
              meetingId={meeting.id}
              meetingTitle={meeting.title}
              variant="ghost"
              size="icon"
            />
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}
