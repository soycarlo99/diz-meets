import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { meetingId } = await request.json();

    if (!meetingId) {
      return NextResponse.json(
        { error: "Missing meetingId" },
        { status: 400 }
      );
    }

    // Get the meeting and transcription
    const meeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
      include: {
        transcription: true,
      },
    });

    if (!meeting || !meeting.transcription) {
      return NextResponse.json(
        { error: "Meeting or transcription not found" },
        { status: 404 }
      );
    }

    // Update summary status to PROCESSING
    await prisma.summary.update({
      where: { meetingId },
      data: { status: "PROCESSING" },
    });

    const transcription = meeting.transcription.content;

    // Check if API key is configured
    const openaiApiKey = process.env.OPENAI_API_KEY;

    if (!openaiApiKey) {
      console.error("OPENAI_API_KEY is not set");
      await prisma.summary.update({
        where: { meetingId },
        data: {
          status: "FAILED",
          content: "OpenAI API key is not configured. Please add OPENAI_API_KEY to your .env file.",
          keyPoints: [],
        },
      });

      // Update meeting status to COMPLETED anyway
      await prisma.meeting.update({
        where: { id: meetingId },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json({
        error: "OpenAI API key not configured",
      });
    }

    try {
      // Call OpenAI API for summarization
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini", // Using the cost-effective model
          messages: [
            {
              role: "system",
              content:
                "You are a helpful assistant that summarizes meeting transcriptions. Provide a concise summary and extract 3-5 key points or action items.",
            },
            {
              role: "user",
              content: `Please summarize the following meeting transcription and extract key points:\n\n${transcription}\n\nProvide your response in the following JSON format:\n{\n  "summary": "A concise summary of the meeting",\n  "keyPoints": ["Key point 1", "Key point 2", "Key point 3"]\n}`,
            },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      const parsed = JSON.parse(content);

      const summary = parsed.summary || "No summary generated";
      const keyPoints = parsed.keyPoints || [];

      // Update summary with the result
      await prisma.summary.update({
        where: { meetingId },
        data: {
          content: summary,
          keyPoints,
          status: "COMPLETED",
        },
      });

      // Update meeting status to COMPLETED
      await prisma.meeting.update({
        where: { id: meetingId },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json({ success: true, summary, keyPoints });
    } catch (error) {
      console.error("OpenAI API error:", error);
      await prisma.summary.update({
        where: { meetingId },
        data: {
          status: "FAILED",
          content: "Failed to generate summary. Error: " + (error as Error).message,
          keyPoints: [],
        },
      });

      // Update meeting to COMPLETED even if summary fails
      await prisma.meeting.update({
        where: { id: meetingId },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json(
        { error: "Failed to generate summary" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in summarization:", error);
    return NextResponse.json(
      { error: "Failed to process summarization" },
      { status: 500 }
    );
  }
}
