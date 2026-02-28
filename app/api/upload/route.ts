import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const audio = formData.get("audio") as File;
    const meetingId = formData.get("meetingId") as string;
    const duration = parseInt(formData.get("duration") as string);
    const mimeType = formData.get("mimeType") as string || audio?.type || "audio/webm";

    console.log("Upload request:", {
      hasAudio: !!audio,
      meetingId,
      duration,
      mimeType,
      audioName: audio?.name,
      audioSize: audio?.size,
    });

    if (!audio || !meetingId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify the meeting belongs to the user
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: meetingId,
        userId: session.user.id,
      },
    });

    if (!meeting) {
      return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "uploads", "recordings");
    await mkdir(uploadsDir, { recursive: true });

    // Get file extension from original filename or determine from MIME type
    const originalName = audio.name || "recording.webm";
    const extension = originalName.split(".").pop() || "webm";

    // Save the audio file
    const fileName = `${meetingId}-${Date.now()}.${extension}`;
    const filePath = path.join(uploadsDir, fileName);
    const bytes = await audio.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Update meeting with file path, MIME type, end time, and duration
    await prisma.meeting.update({
      where: { id: meetingId },
      data: {
        audioFilePath: `/uploads/recordings/${fileName}`,
        audioMimeType: mimeType,
        endTime: new Date(),
        duration,
        status: "PROCESSING",
      },
    });

    // Create transcription record
    await prisma.transcription.create({
      data: {
        meetingId,
        content: "",
        status: "PENDING",
      },
    });

    // Create summary record
    await prisma.summary.create({
      data: {
        meetingId,
        content: "",
        keyPoints: [],
        status: "PENDING",
      },
    });

    // Trigger transcription (async - don't wait for it)
    // Send relative path instead of absolute path
    const relativeFilePath = `uploads/recordings/${fileName}`;
    fetch(`${process.env.NEXTAUTH_URL}/api/transcribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meetingId, filePath: relativeFilePath }),
    }).catch((err) => console.error("Error triggering transcription:", err));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error uploading recording:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to upload recording";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
