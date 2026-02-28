import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Mic, Sparkles, FileText, Clock } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Mic className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-xl dark:text-white">DizMeets</span>
          </div>
          <div className="flex items-center space-x-4">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center space-y-8">
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-gray-900 dark:text-white">
            Never Miss a Meeting
            <br />
            <span className="text-blue-600 dark:text-blue-400">Detail Again</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Record your meetings and let AI automatically transcribe and summarize them.
            Spend less time taking notes, more time engaging.
          </p>
          <div className="flex items-center justify-center space-x-4 pt-4">
            <Link href="/signup">
              <Button size="lg" className="text-lg px-8">
                Start Recording Free
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-lg px-8">
                Sign In
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="mt-32 grid md:grid-cols-3 gap-8">
          <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm border dark:border-gray-700">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mb-4">
              <Mic className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2 dark:text-white">Easy Recording</h3>
            <p className="text-gray-600 dark:text-gray-300">
              One-click recording directly from your browser. No downloads or installations required.
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm border dark:border-gray-700">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center mb-4">
              <FileText className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2 dark:text-white">AI Transcription</h3>
            <p className="text-gray-600 dark:text-gray-300">
              Powered by LemonFox AI for accurate, real-time transcription of your meetings.
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm border dark:border-gray-700">
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mb-4">
              <Sparkles className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2 dark:text-white">Smart Summaries</h3>
            <p className="text-gray-600 dark:text-gray-300">
              Get AI-generated summaries with key points and action items automatically extracted.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t dark:border-gray-800 mt-32 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-600 dark:text-gray-400">
          <p>&copy; 2024 DizMeets. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
