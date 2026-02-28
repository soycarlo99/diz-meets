import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await context.params;

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get the meeting
    const meeting = await prisma.meeting.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
    });

    if (!meeting || !meeting.audioFilePath) {
      return NextResponse.json({ error: "Audio not found" }, { status: 404 });
    }

    // Read the audio file
    const filePath = path.join(process.cwd(), meeting.audioFilePath);
    const audioBuffer = await readFile(filePath);

    // Use stored MIME type or fallback to audio/webm
    const contentType = meeting.audioMimeType || "audio/webm";

    // Return the audio file
    return new NextResponse(audioBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": audioBuffer.length.toString(),
        "Accept-Ranges": "bytes",
      },
    });
  } catch (error) {
    console.error("Error serving audio:", error);
    return NextResponse.json(
      { error: "Failed to serve audio" },
      { status: 500 }
    );
  }
}
