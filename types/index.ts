export type MeetingStatus = 'SCHEDULED' | 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type TranscriptionStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type SummaryStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: Date;
}

export interface Meeting {
  id: string;
  userId: string;
  title: string;
  description?: string;
  scheduledAt?: Date;
  startTime?: Date;
  endTime?: Date;
  audioFilePath?: string;
  status: MeetingStatus;
  duration?: number;
  createdAt: Date;
  updatedAt: Date;
  transcription?: Transcription;
  summary?: Summary;
}

export interface Transcription {
  id: string;
  meetingId: string;
  content: string;
  status: TranscriptionStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Summary {
  id: string;
  meetingId: string;
  content: string;
  keyPoints: string[];
  status: SummaryStatus;
  createdAt: Date;
  updatedAt: Date;
}
