import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";

export async function POST(request: Request) {
  try {
    const { meetingId, filePath } = await request.json();

    if (!meetingId || !filePath) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get meeting to retrieve MIME type and language
    const meeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
      select: { audioMimeType: true, language: true },
    });

    // Update transcription status to PROCESSING
    await prisma.transcription.update({
      where: { meetingId },
      data: { status: "PROCESSING" },
    });

    // Read the audio file
    const audioPath = path.join(process.cwd(), filePath);
    const audioBuffer = await readFile(audioPath);

    // LemonFox API integration
    const lemonfoxApiKey = process.env.LEMONFOX_API_KEY;

    if (!lemonfoxApiKey) {
      console.error("LEMONFOX_API_KEY is not set");
      await prisma.transcription.update({
        where: { meetingId },
        data: {
          status: "FAILED",
          content: "LemonFox API key is not configured. Please add LEMONFOX_API_KEY to your .env file.",
        },
      });

      // Still trigger summary even if transcription fails (with empty content)
      triggerSummarization(meetingId);

      return NextResponse.json({
        error: "LemonFox API key not configured",
      });
    }

    try {
      // Create FormData for LemonFox API
      const mimeType = meeting?.audioMimeType || "audio/webm";
      const extension = filePath.split(".").pop() || "webm";
      const formData = new FormData();
      const audioBlob = new Blob([audioBuffer], { type: mimeType });
      formData.append("file", audioBlob, `recording.${extension}`);

      // Add language parameter if specified (and not auto-detect)
      // LemonFox expects full language name (e.g., "english") not ISO code (e.g., "en")
      if (meeting?.language && meeting.language !== "auto") {
        const languageConfig = SUPPORTED_LANGUAGES.find(lang => lang.code === meeting.language);
        if (languageConfig) {
          formData.append("language", languageConfig.name.toLowerCase());
        }
      }

      // Call LemonFox API (OpenAI-compatible endpoint)
      const response = await fetch("https://api.lemonfox.ai/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lemonfoxApiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`LemonFox API error: ${response.statusText}`);
      }

      const data = await response.json();
      const transcription = data.text || data.transcription || "";

      // Update transcription with the result
      await prisma.transcription.update({
        where: { meetingId },
        data: {
          content: transcription,
          status: "COMPLETED",
        },
      });

      // Trigger AI summarization
      triggerSummarization(meetingId);

      return NextResponse.json({ success: true, transcription });
    } catch (error) {
      console.error("LemonFox API error:", error);
      await prisma.transcription.update({
        where: { meetingId },
        data: {
          status: "FAILED",
          content: "Failed to transcribe audio. Error: " + (error as Error).message,
        },
      });

      return NextResponse.json(
        { error: "Failed to transcribe audio" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in transcription:", error);
    return NextResponse.json(
      { error: "Failed to process transcription" },
      { status: 500 }
    );
  }
}

// Helper function to trigger summarization
async function triggerSummarization(meetingId: string) {
  try {
    await fetch(`${process.env.NEXTAUTH_URL}/api/summarize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meetingId }),
    });
  } catch (error) {
    console.error("Error triggering summarization:", error);
  }
}
