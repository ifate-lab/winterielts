
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type Assessment = {
  overallBand: number;
  criteria: {
    name: string;
    band: number;
    feedback: string;
  }[];
  transcript: string;
  strengths: string[];
  improvements: string[];
  generalFeedback: string;
};

export default function SpeakingPractice() {
  const [part, setPart] = useState(1);
  const [topic, setTopic] = useState("Education");

  const [questions, setQuestions] = useState<string[]>([]);
  const [title, setTitle] = useState("");

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [seconds, setSeconds] = useState(0);

  const [preparing, setPreparing] = useState(false);
  const [prepSeconds, setPrepSeconds] = useState(60);

  const [assessing, setAssessing] = useState(false);
  const [assessment, setAssessment] =
    useState<Assessment | null>(null);
  const [assessmentError, setAssessmentError] = useState("");

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const topics = [
    "Education",
    "Environment",
    "Technology",
    "Health",
    "Work and Career",
    "Travel",
    "Hobbies",
    "Family",
    "Food",
    "Culture",
    "Science",
    "Society",
    "Transportation",
    "Media",
    "Sports",
  ];

  useEffect(() => {
    if (!recording) return;

    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (!preparing) return;

    const timer = setInterval(() => {
      setPrepSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setPreparing(false);
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [preparing]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  async function generateQuestions() {
    setGenerating(true);
    setError("");
    setQuestions([]);
    setTitle("");
    setAssessment(null);
    setAssessmentError("");
    setAudioBlob(null);
    setSeconds(0);
    setPrepSeconds(60);

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl("");
    }

    try {
      const { data: { session } } =
        await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in first.");
      }

      const response = await fetch("/api/generate-speaking", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ part, topic }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed");
      }

      setTitle(data.title);
      setQuestions(data.questions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setGenerating(false);
    }
  }

  function startPreparation() {
    setPrepSeconds(60);
    setPreparing(true);
  }

  async function startRecording() {
    try {
      setError("");
      setAssessmentError("");
      setAssessment(null);

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl("");
      }

      setAudioBlob(null);
      setSeconds(0);
      chunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported(
        "audio/webm;codecs=opus"
      )
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType,
        });

        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to access microphone."
      );
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }

    setRecording(false);
  }

  async function submitRecording() {
    if (!audioBlob || !questions.length) return;

    setAssessing(true);
    setAssessmentError("");
    setAssessment(null);

    try {
      const { data: { session } } =
        await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in first.");
      }

      const formData = new FormData();

      const extension = audioBlob.type.includes("webm")
        ? "webm"
        : "ogg";

      formData.append(
        "audio",
        audioBlob,
        `speaking-recording.${extension}`
      );

      formData.append("part", String(part));
      formData.append("questions", questions.join("\n"));

      const response = await fetch("/api/assess-speaking", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Assessment failed");
      }

      setAssessment(data.assessment);
    } catch (err) {
      setAssessmentError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setAssessing(false);
    }
  }

  function formatTime(time: number) {
    const minutes = Math.floor(time / 60);
    const remainingSeconds = time % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  return (
    <main className="min-h-screen bg-[#F5F9FF] px-6 py-12">
            <div className="mx-auto max-w-4xl">

        <a
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#668DAA] transition hover:text-[#344C60]"
        >
          ← Back to Dashboard
        </a>

        <h1 className="text-3xl font-bold text-slate-800">
          IELTS Speaking Practice 🎤
        </h1>

        <p className="mt-2 text-slate-500">
          Practice speaking English and improve your confidence.
        </p>

        {/* PART SELECTION */}

        <section className="mt-8 rounded-3xl border border-blue-100 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-800">
            Choose Your Speaking Part
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-3">
            {[1, 2, 3].map((number) => (
              <button
                key={number}
                onClick={() => {
                  setPart(number);
                  setQuestions([]);
                  setAssessment(null);
                  setAudioBlob(null);
                  setAudioUrl("");
                  setPreparing(false);
                }}
                className={`rounded-2xl p-4 text-center transition ${
                  part === number
                    ? "bg-blue-500 text-white"
                    : "bg-blue-50 text-slate-600 hover:bg-blue-100"
                }`}
              >
                <p className="text-lg font-bold">
                  Part {number}
                </p>

                <p className="mt-1 text-xs">
                  {number === 1
                    ? "Interview"
                    : number === 2
                    ? "Long Turn"
                    : "Discussion"}
                </p>
              </button>
            ))}
          </div>

          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Choose Your Topic
            </label>

            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-blue-100 bg-white p-4 text-slate-700 outline-none focus:border-blue-400"
            >
              {topics.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={generateQuestions}
            disabled={generating}
            className="mt-6 w-full rounded-full bg-blue-500 px-6 py-4 font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
          >
            {generating
              ? "Generating Questions..."
              : "Generate Speaking Questions ✨"}
          </button>
        </section>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-500">
            {error}
          </p>
        )}

        {/* QUESTIONS */}

        {questions.length > 0 && (
          <section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6">
            <h2 className="text-xl font-bold text-slate-800">
              {title}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Speaking Part {part} · {topic}
            </p>

            <div className="mt-6 space-y-4">
              {questions.map((question, index) => (
                <div
                  key={index}
                  className="rounded-2xl bg-[#F5F9FF] p-5"
                >
                  <p className="text-xs font-semibold text-blue-500">
                    QUESTION {index + 1}
                  </p>

                  <p className="mt-2 leading-7 text-slate-700">
                    {question}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PART 2 PREPARATION */}

        {questions.length > 0 && part === 2 && (
          <section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6 text-center">
            <h2 className="text-lg font-semibold text-slate-800">
              Preparation Time
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              You have one minute to prepare your answer.
            </p>

            <p className="mt-5 text-5xl font-bold text-blue-500">
              {formatTime(prepSeconds)}
            </p>

            <button
              onClick={startPreparation}
              disabled={preparing}
              className="mt-5 rounded-full bg-blue-500 px-8 py-3 font-medium text-white disabled:opacity-50"
            >
              {preparing ? "Preparing..." : "Start 1-Minute Preparation"}
            </button>
          </section>
        )}

        {/* RECORDING */}

        {questions.length > 0 && (
          <section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-800">
              Record Your Answer
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Find a quiet place and speak naturally in English.
            </p>

            <div className="mt-8 text-center">
              <p className="text-5xl font-bold tabular-nums text-slate-700">
                {formatTime(seconds)}
              </p>

              <p className="mt-2 text-sm text-slate-400">
                {recording ? "Recording in progress..." : "Recording duration"}
              </p>

              <button
                onClick={recording ? stopRecording : startRecording}
                disabled={assessing}
                className={`mt-6 rounded-full px-10 py-4 font-semibold text-white transition ${
                  recording
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-blue-500 hover:bg-blue-600"
                } disabled:opacity-50`}
              >
                {recording ? "■ Stop Recording" : "🎙 Start Recording"}
              </button>
            </div>

            {audioUrl && (
              <div className="mt-8 rounded-2xl bg-[#F5F9FF] p-5">
                <h3 className="font-semibold text-slate-700">
                  Your Recording
                </h3>

                <audio
                  controls
                  src={audioUrl}
                  className="mt-4 w-full"
                />

                <button
                  onClick={startRecording}
                  className="mt-4 text-sm font-medium text-blue-500 hover:underline"
                >
                  Record Again
                </button>
              </div>
            )}

            <button
              onClick={submitRecording}
              disabled={!audioBlob || recording || assessing}
              className="mt-6 w-full rounded-full bg-blue-500 px-6 py-4 font-medium text-white transition hover:bg-blue-600 disabled:opacity-40"
            >
              {assessing
                ? "AI Is Assessing Your Speaking..."
                : "Submit for AI Assessment ✨"}
            </button>

            {assessmentError && (
              <p className="mt-4 text-sm text-red-500">
                {assessmentError}
              </p>
            )}
          </section>
        )}

        {/* ASSESSMENT RESULT */}

        {assessment && (
          <section className="mt-8 space-y-6">
            <div className="rounded-3xl bg-[#EFF6FF] p-8 text-center">
              <p className="text-sm font-medium text-slate-500">
                Your Estimated IELTS Speaking Band
              </p>

              <p className="mt-3 text-6xl font-bold text-blue-600">
                {assessment.overallBand}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                AI Speaking Assessment
              </p>
            </div>

            <div className="rounded-3xl border border-blue-100 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-800">
                Assessment Criteria
              </h2>

              <div className="mt-5 space-y-6">
                {assessment.criteria?.map((item, index) => (
                  <div key={index}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-700">
                        {item.name}
                      </p>

                      <span className="font-bold text-blue-600">
                        {item.band}
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {item.feedback}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-blue-100 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-800">
                Speaking Transcript
              </h2>

              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {assessment.transcript}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
                <h3 className="font-bold text-green-800">
                  Strengths ✓
                </h3>

                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                  {assessment.strengths?.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-orange-100 bg-orange-50 p-5">
                <h3 className="font-bold text-orange-800">
                  Areas to Improve
                </h3>

                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                  {assessment.improvements?.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-6">
              <h3 className="font-bold text-slate-800">
                Overall Feedback
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {assessment.generalFeedback}
              </p>
            </div>

            <p className="text-center text-xs text-slate-400">
              AI-generated estimated score. Not an official IELTS result.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
