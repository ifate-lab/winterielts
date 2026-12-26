
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Question = {
  id: number;
  question_type: string;
  question_text: string;
  options: string[] | null;
  question_order: number;
};

type Review = {
  question_id: number;
  question_text: string;
  student_answer: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
};

type Practice = {
  material_id: number;
  title: string;
  audio_url: string;
  exercise_text: string;
  questions: Question[];
};

type Result = {
  score: number;
  total: number;
  percentage: number;
  review: Review[];
};

export default function ListeningTest() {
  const [practice, setPractice] = useState<Practice | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [selectedTopic, setSelectedTopic] = useState("Environment");
  const topics = [
  "Environment",
  "Technology",
  "Biology",
  "Education",
  "History",
  "Psychology",
  "Science",
  "Health",
];
  
  const [selectedQuestionType, setSelectedQuestionType] =
  useState("multiple_choice");
  const questionTypes = [
  {
    id: "multiple_choice",
    title: "Multiple Choice",
    description: "Choose the correct answer from several options.",
    icon: "🔘",
  },
  {
    id: "note_completion",
    title: "Note Completion",
    description: "Complete notes using information from the audio.",
    icon: "📝",
  },
  {
    id: "form_completion",
    title: "Form Completion",
    description: "Fill in names, dates, numbers, and details.",
    icon: "📋",
  },
  {
    id: "summary_completion",
    title: "Summary Completion",
    description: "Complete a summary with missing words.",
    icon: "📖",
  },
  {
    id: "sentence_completion",
    title: "Sentence Completion",
    description: "Complete sentences based on what you hear.",
    icon: "✍️",
  },
  {
    id: "spelling",
    title: "Spelling Practice",
    description: "Practice spelling names and words accurately.",
    icon: "🔤",
  },
  {
    id: "short_answer",
    title: "Short Answer",
    description: "Answer questions with short factual responses.",
    icon: "💬",
  },
];
  const [timeLeft, setTimeLeft] = useState(20 * 60);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");

  // Load latest listening practice
  const loadPractice = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in first.");
      }

      const response = await fetch("/api/listening-practice", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load practice.");
      }

      setPractice(data);
      setAnswers({});
      setTimeLeft(20 * 60);
      setSubmitted(false);
      setResult(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  setLoading(false);
}, []);

  // Generate new AI listening practice
  const generateNewPractice = async () => {
    setGenerating(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in first.");
      }

      const response = await fetch("/api/generate-listening", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
  topic: selectedTopic,
  difficulty: "6",
  questionCount: 10,
  questionType: selectedQuestionType,
}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate practice.");
      }

      await loadPractice();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Generation failed."
      );
    } finally {
      setGenerating(false);
    }
  };

  // Submit answers and get score
  const handleSubmit = async () => {
    if (!practice || submitting || submitted) return;

    setSubmitting(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in first.");
      }

      const submittedAnswers = practice.questions.map((question) => ({
        questionId: question.id,
        answer: answers[question.id] || "",
      }));

      const response = await fetch("/api/submit-listening", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          materialId: practice.material_id,
          answers: submittedAnswers,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit answers.");
      }

      setResult(data);
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Timer
  useEffect(() => {
    if (!practice || submitted || loading || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [practice, submitted, loading, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && practice && !submitted && !submitting) {
      handleSubmit();
    }
  }, [timeLeft, practice, submitted, submitting]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  return (
    <main className="min-h-screen bg-[#F4F8FC] px-5 py-10 text-slate-700 md:px-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="text-sm text-blue-400 hover:text-blue-600"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-8">
          <p className="text-sm uppercase tracking-[0.2em] text-blue-400">
            IELTS Practice
          </p>

          <h1 className="mt-2 text-3xl font-semibold">
            Listening Mock Test 🎧
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Listen carefully and answer the questions.
          </p>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}
      {!loading && !practice && (
  <section className="mt-10">

    <div className="mb-8 text-left">
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Choose Your Topic
      </label>

      <select
        value={selectedTopic}
        onChange={(e) => setSelectedTopic(e.target.value)}
        className="w-full rounded-xl border border-blue-100 bg-white px-4 py-3 text-slate-700 outline-none focus:border-blue-400"
      >
        {topics.map((topic) => (
          <option key={topic} value={topic}>
            {topic}
          </option>
        ))}
      </select>
    </div>

    <div className="mb-6">
      <h2 className="text-xl font-semibold">
        Choose Your Question Type
      </h2>
      <p className="mt-2 text-sm text-slate-400">
        Select one question type to focus on in this practice session.
      </p>
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
      {questionTypes.map((type) => (
        <button
          key={type.id}
          onClick={() => setSelectedQuestionType(type.id)}
          className={`rounded-2xl border p-5 text-left transition ${
            selectedQuestionType === type.id
              ? "border-blue-400 bg-blue-50 shadow-md"
              : "border-blue-100 bg-white hover:border-blue-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-3xl">{type.icon}</span>

            <div>
              <h3 className="font-semibold">{type.title}</h3>
              <p className="mt-1 text-xs text-slate-400">
                {type.description}
              </p>
            </div>
          </div>

          {selectedQuestionType === type.id && (
            <p className="mt-4 text-xs font-semibold text-blue-500">
              ✓ Selected
            </p>
          )}
        </button>
      ))}
    </div>

    <button
      onClick={generateNewPractice}
      disabled={generating}
      className="mt-8 w-full rounded-full bg-blue-500 px-7 py-4 font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
    >
      {generating
        ? "Generating Listening Audio..."
        : "Start Practice 🎧"}
    </button>
  </section>
)}
        {loading ? (
          <div className="mt-10 rounded-3xl bg-white p-10 text-center">
            <p className="text-slate-400">
              Loading listening practice...
            </p>
          </div>
        
        ) : practice && !submitted ? (
          <>
            <section className="mt-8 rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
              <h2 className="text-xl font-semibold">
                {practice.title}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Listen to the audio before answering the questions.
              </p>

              <audio
                key={practice.audio_url}
                controls
                preload="metadata"
                className="mt-6 w-full"
                src={practice.audio_url}
              >
                Your browser does not support audio.
              </audio>
              <div className="mt-8 rounded-2xl border border-blue-100 bg-[#F5F9FF] p-6">
  <h3 className="mb-4 text-lg font-semibold text-slate-800">
    Listening Exercise
  </h3>

  <div className="whitespace-pre-wrap leading-8 text-slate-700">
    {practice.exercise_text}
  </div>
</div>
            </section>

            
<section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
  <div className="flex items-center justify-between">
    <div>
      <h2 className="text-xl font-semibold">Questions</h2>
      <p className="mt-1 text-sm text-slate-400">
        Answer all questions while listening.
      </p>
    </div>

    <div className="text-right">
      <p className="text-xs text-slate-400">Time remaining</p>
      <p className="text-xl font-bold text-blue-500">
        {formatTime(timeLeft)}
      </p>
    </div>
  </div>

  <div className="mt-5 space-y-6">
    {practice.questions.map((question, index) => (
      <div
        key={question.id}
        className="rounded-2xl border border-blue-100 p-5"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
          {question.question_type.replaceAll("_", " ")}
        </p>

        <h3 className="mt-3 font-medium">
          {index + 1}. {question.question_text}
        </h3>

        {question.question_type === "multiple_choice" ? (
          <div className="mt-4 space-y-3">
            {(question.options || []).map((option, optionIndex) => (
              <button
                key={optionIndex}
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [question.id]: option,
                  }))
                }
                className={`w-full rounded-xl border p-3 text-left text-sm transition ${
                  answers[question.id] === option
                    ? "border-blue-400 bg-blue-50 text-blue-600"
                    : "border-blue-100 hover:bg-blue-50"
                }`}
              >
                <span className="mr-3 font-semibold">
                  {String.fromCharCode(65 + optionIndex)}.
                </span>
                {option}
              </button>
            ))}
          </div>
        ) : (
          <input
            type="text"
            value={answers[question.id] || ""}
            onChange={(e) =>
              setAnswers((prev) => ({
                ...prev,
                [question.id]: e.target.value,
              }))
            }
            placeholder="Type your answer here..."
            className="mt-4 w-full rounded-xl border border-blue-100 p-3 text-sm outline-none transition focus:border-blue-400"
          />
        )}
      </div>
    ))}
  </div>

  <div className="mt-8 border-t border-blue-100 pt-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-400">
        {Object.values(answers).filter((answer) => answer.trim() !== "").length}
        {" / "}
        {practice.questions.length} questions answered
      </p>

      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="rounded-full bg-blue-500 px-7 py-3 text-sm text-white hover:bg-blue-600 disabled:opacity-50"
      >
        {submitting ? "Submitting..." : "Submit Test"}
      </button>
    </div>
  </div>
</section>

          </>
        ) : (
          <section className="mt-10 rounded-3xl border border-blue-100 bg-white p-6 md:p-10">
            <div className="text-center">
              <div className="text-5xl">🎧</div>

              <h2 className="mt-5 text-2xl font-semibold">
                Test Completed!
              </h2>

              <p className="mt-3 text-sm text-slate-400">
                Here is your listening result.
              </p>

              {result && (
                <>
                  <p className="mt-8 text-5xl font-bold text-blue-500">
                    {result.score}/{result.total}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    {result.percentage}% correct answers
                  </p>
                </>
              )}
            </div>

            {result && (
              <div className="mt-10">
                <h3 className="text-lg font-semibold">
                  Answer Review
                </h3>

                <div className="mt-5 space-y-4">
                  {result.review.map((item, index) => (
                    <div
                      key={item.question_id}
                      className="rounded-2xl border border-blue-100 p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium">
                          Question {index + 1}
                        </p>

                        <span
                          className={`text-sm font-semibold ${
                            item.is_correct
                              ? "text-green-600"
                              : "text-red-500"
                          }`}
                        >
                          {item.is_correct ? "✓ Correct" : "✗ Incorrect"}
                        </span>
                      </div>

                      <p className="mt-3 text-sm">
                        {item.question_text}
                      </p>

                      <p className="mt-3 text-sm text-slate-500">
                        Your answer: {item.student_answer || "Not answered"}
                      </p>

                      <p className="mt-1 text-sm font-medium text-blue-600">
                        Correct answer: {item.correct_answer}
                      </p>

                      {item.explanation && (
                        <p className="mt-3 text-sm text-slate-400">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 text-center">
              <button
                onClick={generateNewPractice}
                disabled={generating}
                className="rounded-full bg-blue-500 px-7 py-3 text-sm text-white hover:bg-blue-600 disabled:opacity-50"
              >
                {generating ? "Generating New Practice..." : "Try Again"}
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

