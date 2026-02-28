"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, Loader2, Settings, Languages } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";

interface MeetingRecorderProps {
  meetingId: string;
  status: string;
}

interface MediaDeviceInfo {
  deviceId: string;
  label: string;
}

export function MeetingRecorder({ meetingId, status }: MeetingRecorderProps) {
  const [isRecording, setIsRecording] = useState(status === "RECORDING");
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("auto");
  const [audioLevel, setAudioLevel] = useState(0);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mimeTypeRef = useRef<string>("audio/webm");
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const monitorStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const router = useRouter();

  // Load default language from localStorage on mount
  useEffect(() => {
    const savedLanguage = localStorage.getItem("dizmeets-default-language");
    if (savedLanguage) {
      setSelectedLanguage(savedLanguage);
    }
  }, []);

  // Get available audio devices on mount
  useEffect(() => {
    async function getAudioDevices() {
      try {
        // Request permission first
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        // Stop the stream immediately - we just needed permission
        stream.getTracks().forEach(track => track.stop());

        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioInputs = devices
          .filter((device) => device.kind === "audioinput")
          .map((device) => ({
            deviceId: device.deviceId,
            label: device.label || `Microphone ${device.deviceId.slice(0, 5)}`,
          }));

        setAudioDevices(audioInputs);

        // Set default device
        if (audioInputs.length > 0) {
          setSelectedDevice(audioInputs[0].deviceId);
        }
      } catch (error) {
        console.error("Error getting audio devices:", error);
        toast.error("Failed to get microphone list. Please allow microphone access.");
      }
    }

    getAudioDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle language change and save to localStorage
  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
    localStorage.setItem("dizmeets-default-language", language);
  };

  // Start monitoring audio levels when a device is selected
  useEffect(() => {
    if (selectedDevice && !isRecording && !isProcessing) {
      startAudioMonitoring();
    }

    return () => {
      stopAudioMonitoring();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDevice, isRecording, isProcessing]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRecording]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const startAudioMonitoring = async () => {
    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedDevice
          ? { deviceId: { exact: selectedDevice } }
          : true,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      monitorStreamRef.current = stream;

      // Create audio context and analyzer
      const audioContext = new AudioContext();
      const analyzer = audioContext.createAnalyser();
      analyzer.fftSize = 256;
      analyzer.smoothingTimeConstant = 0.8;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyzer);

      audioContextRef.current = audioContext;
      analyzerRef.current = analyzer;
      setIsMonitoring(true);

      // Start analyzing
      const dataArray = new Uint8Array(analyzer.frequencyBinCount);

      const updateLevel = () => {
        if (!analyzerRef.current) return;

        analyzerRef.current.getByteFrequencyData(dataArray);

        // Calculate average level
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        const normalizedLevel = average / 255; // Normalize to 0-1

        setAudioLevel(normalizedLevel);
        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (error) {
      console.error("Error starting audio monitoring:", error);
    }
  };

  const stopAudioMonitoring = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (monitorStreamRef.current) {
      monitorStreamRef.current.getTracks().forEach((track) => track.stop());
      monitorStreamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyzerRef.current = null;
    setIsMonitoring(false);
    setAudioLevel(0);
  };

  const startRecording = async () => {
    try {
      // Stop monitoring before starting recording
      stopAudioMonitoring();

      // Use selected device or default
      const constraints: MediaStreamConstraints = {
        audio: selectedDevice
          ? { deviceId: { exact: selectedDevice } }
          : true,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      // Try different MIME types in order of preference
      let mimeType = "audio/webm";
      const options: MediaRecorderOptions[] = [
        { mimeType: "audio/webm;codecs=opus" },
        { mimeType: "audio/webm" },
        { mimeType: "audio/mp4" },
        { mimeType: "audio/mpeg" },
        { mimeType: "audio/ogg;codecs=opus" },
      ];

      let selectedOptions: MediaRecorderOptions | undefined;
      for (const option of options) {
        if (MediaRecorder.isTypeSupported(option.mimeType!)) {
          selectedOptions = option;
          mimeType = option.mimeType!;
          break;
        }
      }

      // Store MIME type in ref so it's available in the onstop callback
      mimeTypeRef.current = mimeType;

      const mediaRecorder = new MediaRecorder(stream, selectedOptions);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        console.log("Recording stopped, chunks:", chunksRef.current.length);
        const audioBlob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        console.log("Audio blob created:", audioBlob.size, "bytes, type:", audioBlob.type);
        await uploadRecording(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Update meeting status to RECORDING and save language
      await fetch(`/api/meetings/${meetingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "RECORDING",
          startTime: new Date(),
          language: selectedLanguage !== "auto" ? selectedLanguage : null,
        }),
      });

      toast.success("Recording started");
    } catch (error) {
      console.error("Error starting recording:", error);
      toast.error("Failed to start recording. Please check microphone permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      console.log("Stopping recording...");
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      // Restart monitoring after stopping recording
      setTimeout(() => {
        if (selectedDevice && !isProcessing) {
          startAudioMonitoring();
        }
      }, 100);
    } else {
      console.log("MediaRecorder not in recording state:", mediaRecorderRef.current?.state);
    }
  };

  const uploadRecording = async (audioBlob: Blob) => {
    setIsProcessing(true);
    try {
      // Determine file extension based on MIME type
      const mimeType = audioBlob.type;
      let extension = "webm";
      if (mimeType.includes("mp4")) {
        extension = "m4a";
      } else if (mimeType.includes("mpeg")) {
        extension = "mp3";
      } else if (mimeType.includes("ogg")) {
        extension = "ogg";
      }

      const formData = new FormData();
      formData.append("audio", audioBlob, `recording.${extension}`);
      formData.append("meetingId", meetingId);
      formData.append("duration", recordingTime.toString());
      formData.append("mimeType", mimeType);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        console.error("Upload failed:", errorData);
        throw new Error(errorData.error || "Failed to upload recording");
      }

      toast.success("Recording uploaded successfully - transcribing...");

      // Refresh to show processing status
      router.refresh();
    } catch (error) {
      console.error("Error uploading recording:", error);
      toast.error(error instanceof Error ? error.message : "Failed to upload recording");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Settings: Microphone & Language Selection */}
      {!isRecording && !isProcessing && audioDevices.length > 0 && (
        <div className="space-y-3">
          {/* Microphone Selection */}
          <div className="flex items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Microphone:
              </label>
            </div>
            <Select value={selectedDevice} onValueChange={setSelectedDevice}>
              <SelectTrigger className="w-[300px]">
                <SelectValue placeholder="Select microphone" />
              </SelectTrigger>
              <SelectContent>
                {audioDevices.map((device) => (
                  <SelectItem key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Language Selection */}
          <div className="flex items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Language:
              </label>
            </div>
            <Select value={selectedLanguage} onValueChange={handleLanguageChange}>
              <SelectTrigger className="w-[300px]">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {/* Recording Controls */}
      <div className="flex flex-col items-center space-y-4">
        {isRecording && (
          <div className="text-4xl font-mono font-bold text-red-600">
            {formatTime(recordingTime)}
          </div>
        )}

        {!isRecording && !isProcessing && (
          <>
            <Button
              size="lg"
              onClick={startRecording}
              className="h-24 w-24 rounded-full bg-red-600 hover:bg-red-700 transition-transform duration-100 ease-out"
              disabled={audioDevices.length === 0}
              style={{
                transform: `scale(${1 + audioLevel * 0.3})`,
                boxShadow: isMonitoring
                  ? `0 0 ${20 + audioLevel * 30}px rgba(239, 68, 68, ${0.3 + audioLevel * 0.4})`
                  : undefined,
              }}
            >
              <Mic className="h-12 w-12" />
            </Button>
            {audioDevices.length === 0 && (
              <p className="text-sm text-red-600">
                No microphones detected. Please connect a microphone and reload the page.
              </p>
            )}
          </>
        )}

        {isRecording && !isProcessing && (
          <Button
            size="lg"
            onClick={stopRecording}
            variant="destructive"
            className="h-24 w-24 rounded-full"
          >
            <Square className="h-12 w-12" />
          </Button>
        )}

        {isProcessing && (
          <div className="flex flex-col items-center space-y-2">
            <Loader2 className="h-12 w-12 animate-spin text-blue-600 dark:text-blue-400" />
            <p className="text-gray-600 dark:text-gray-400">Uploading recording...</p>
          </div>
        )}

        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isRecording
            ? "Click the square button to stop recording"
            : isProcessing
            ? "Please wait..."
            : audioDevices.length > 0
            ? "Select your microphone above and click to start recording"
            : "Waiting for microphone access..."}
        </p>
      </div>
    </div>
  );
}
