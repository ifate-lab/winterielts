

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Question = {
  id: number;
  question_type: string;
  question_text: string;
  options: string[];
  question_order: number;
};

type Material = {
  id: number;
  title: string;
  extracted_text: string;
};

export default function ReadingTest() {
  const [material, setMaterial] = useState<Material | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20 * 60);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [gradingResult, setGradingResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [gradingError, setGradingError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [topic, setTopic] = useState("Environment");
  const [difficulty, setDifficulty] = useState("6");
  const [questionCount, setQuestionCount] = useState("10");

  async function handleSubmit() {
  if (submitting || submitted || !material) return;

  setSubmitting(true);
  setGradingError("");

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("Please log in again.");
    }

    const response = await fetch("/api/submit-reading", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        material_id: material.id,
        answers,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to submit answers.");
    }

    setGradingResult(result);
    setSubmitted(true);
  } catch (err) {
    setGradingError(
      err instanceof Error ? err.message : "Something went wrong."
    );
  } finally {
    setSubmitting(false);
  }
}

  async function handleGenerateNewPractice() {
  if (generating) return;

  setGenerating(true);
  setGenerateError("");

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("Please log in again.");
    }

    const response = await fetch("/api/generate-reading", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        topic,
  difficulty,
  questionCount: Number(questionCount),
}),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Failed to generate new practice."
      );
    }

    // Load the newly generated material
    const practiceResponse = await fetch("/api/reading-practice", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: "no-store",
    });

    const practiceResult = await practiceResponse.json();

    if (!practiceResponse.ok) {
      throw new Error(
        practiceResult.error || "Failed to load new practice."
      );
    }

    setMaterial(practiceResult.material);
    setQuestions(practiceResult.questions);
    setAnswers({});
    setCurrentQuestion(0);
    setTimeLeft(20 * 60);
    setGradingResult(null);
    setGradingError("");
    setSubmitted(false);
  } catch (err) {
    setGenerateError(
      err instanceof Error
        ? err.message
        : "Something went wrong."
    );
  } finally {
    setGenerating(false);
  }
}
  // Load Reading practice from Supabase
  useEffect(() => {
    async function loadPractice() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          setError("Please log in to start practicing.");
          return;
        }

        const response = await fetch("/api/reading-practice", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Failed to load practice.");
        }

        setMaterial(result.material);
        setQuestions(result.questions);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPractice();
  }, []);

  // Timer
  useEffect(() => {
    if (
      loading ||
      error ||
      submitted ||
      timeLeft <= 0 ||
      questions.length === 0
    ) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, error, submitted, timeLeft, questions.length]);

  useEffect(() => {
    if (
  timeLeft === 0 &&
  questions.length > 0 &&
  !submitted &&
  !submitting
) {
  handleSubmit();
}
  }, [timeLeft, submitted, submitting]);
  

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const question = questions[currentQuestion];

  // Loading screen
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F8FC]">
        <p className="text-blue-500">
          ❄️ Preparing your Reading practice...
        </p>
      </main>
    );
  }

  // Error screen
  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F4F8FC] px-5 text-center">
        <div className="text-5xl">❄️</div>
        <h1 className="mt-5 text-2xl font-semibold text-slate-700">
          Unable to Load Practice
        </h1>
        <p className="mt-3 text-sm text-slate-500">{error}</p>
        <Link
          href="/dashboard"
          className="mt-6 rounded-full bg-blue-500 px-6 py-3 text-sm text-white"
        >
          Back to Dashboard
        </Link>
      </main>
    );
  }

  if (!material || questions.length === 0) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[#F4F8FC] px-5 py-10 text-slate-700 md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="text-sm text-blue-400 transition hover:text-blue-600"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-blue-400">
              IELTS Practice
            </p>

            <h1 className="mt-2 text-3xl font-semibold">
              {material.title} 📖
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Read carefully and choose the best answer.
            </p>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-white px-6 py-4">
            <p className="text-xs text-slate-400">Time remaining</p>
            <p className="mt-1 text-2xl font-bold text-blue-500">
              {formatTime(timeLeft)}
            </p>
          </div>
        </div>
        <div className="mt-6 rounded-2xl border border-[#DCE8F0] bg-white p-6">
  <h2 className="text-lg font-bold text-[#294B65]">
    ✨ Create Your Own Practice
  </h2>

  <p className="mt-1 text-sm text-[#71899B]">
    Customize your IELTS Reading practice.
  </p>

  <div className="mt-5 grid gap-4 md:grid-cols-3">
    <div>
      <label className="mb-2 block text-sm font-medium">
        Topic
      </label>

      <select
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        className="w-full rounded-lg border border-[#DCE8F0] p-3"
      >
        <option>Environment</option>
        <option>Technology</option>
        <option>Biology</option>
        <option>Education</option>
        <option>History</option>
        <option>Psychology</option>
        <option>Science</option>
        <option>Health</option>
      </select>
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Difficulty
      </label>

      <select
        value={difficulty}
        onChange={(e) => setDifficulty(e.target.value)}
        className="w-full rounded-lg border border-[#DCE8F0] p-3"
      >
        <option value="5">Band 5</option>
        <option value="6">Band 6</option>
        <option value="7">Band 7</option>
        <option value="8">Band 8</option>
      </select>
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Number of Questions
      </label>

      <select
        value={questionCount}
        onChange={(e) => setQuestionCount(e.target.value)}
        className="w-full rounded-lg border border-[#DCE8F0] p-3"
      >
        <option value="5">5 Questions</option>
        <option value="10">10 Questions</option>
        <option value="13">13 Questions</option>
      </select>
    </div>
  </div>

  <button
    onClick={handleGenerateNewPractice}
    disabled={generating}
    className="mt-6 w-full rounded-xl bg-[#527FA0] px-5 py-3 font-semibold text-white transition hover:bg-[#416B89] disabled:opacity-50"
  >
    {generating
      ? "❄️ Generating Reading Practice..."
      : "✨ Generate New Practice"}
  </button>

  {generateError && (
    <p className="mt-3 text-sm text-red-500">
      {generateError}
    </p>
  )}
</div>
        {!submitted ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
              <h2 className="text-xl font-semibold">Reading Passage</h2>

              <div className="mt-5 whitespace-pre-line text-sm leading-8 text-slate-600">
                {material.extracted_text}
              </div>
            </section>

            <section className="rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Questions</h2>
                <span className="text-sm text-blue-400">
                  {currentQuestion + 1} / {questions.length}
                </span>
              </div>

              <div className="mt-6 h-2 rounded-full bg-blue-50">
                <div
                  className="h-2 rounded-full bg-blue-400 transition-all"
                  style={{
                    width: `${
                      ((currentQuestion + 1) / questions.length) * 100
                    }%`,
                  }}
                />
              </div>

              <h3 className="mt-8 text-lg font-medium leading-relaxed">
                {currentQuestion + 1}. {question.question_text}
              </h3>

              <div className="mt-6 space-y-3">
                {question.question_type === "multiple_choice" &&
                  question.options.map((option, index) => {
                    const letter = String.fromCharCode(65 + index);

                    return (
                      <button
                        key={index}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: letter,
                          }))
                        }
                        className={`w-full rounded-2xl border p-4 text-left text-sm transition ${
                          answers[question.id] === letter
                            ? "border-blue-400 bg-blue-50 text-blue-600"
                            : "border-blue-100 hover:bg-blue-50"
                        }`}
                      >
                        <span className="mr-3 font-semibold">
                          {letter}.
                        </span>
                        {option}
                      </button>
                    );
                  })}

                {question.question_type === "true_false_not_given" &&
                  question.options.map((option) => (
                    <button
                      key={option}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [question.id]: option,
                        }))
                      }
                      className={`w-full rounded-2xl border p-4 text-left text-sm transition ${
                        answers[question.id] === option
                          ? "border-blue-400 bg-blue-50 text-blue-600"
                          : "border-blue-100 hover:bg-blue-50"
                      }`}
                    >
                      {option}
                    </button>
                  ))}

                {(question.question_type === "sentence_completion" ||
                  question.question_type === "short_answer") && (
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
                    className="w-full rounded-2xl border border-blue-100 p-4 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                )}
              </div>

              <div className="mt-8 flex items-center justify-between gap-3">
                <button
                  disabled={currentQuestion === 0}
                  onClick={() => setCurrentQuestion((prev) => prev - 1)}
                  className="rounded-full border border-blue-100 px-5 py-3 text-sm disabled:opacity-30"
                >
                  Previous
                </button>

                {currentQuestion < questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentQuestion((prev) => prev + 1)}
                    className="rounded-full bg-blue-400 px-5 py-3 text-sm text-white transition hover:bg-blue-500"
                  >
                    Next Question →
                  </button>
                ) : (
                  <button
  onClick={handleSubmit}
  disabled={submitting}
  className="rounded-full bg-blue-500 px-5 py-3 text-sm text-white transition hover:bg-blue-600 disabled:opacity-50"
>
  {submitting ? "Checking Answers..." : "Submit Test"}
</button>
                )}
              </div>
            </section>
          </div>
        ) : (
  <section className="mt-10 rounded-3xl border border-blue-100 bg-white p-6 md:p-10">
    <div className="text-center">
      <div className="text-5xl">❄️</div>

      <h2 className="mt-5 text-2xl font-semibold">
        Test Completed!
      </h2>

      <p className="mt-3 text-slate-400">
        Here is your Reading practice result.
      </p>

      {gradingResult && (
        <>
          <p className="mt-8 text-5xl font-bold text-blue-500">
            {gradingResult.score}/{gradingResult.total}
          </p>

          <p className="mt-2 text-sm text-slate-500">
            {gradingResult.percentage}% Correct Answers
          </p>
        </>
      )}

      {gradingError && (
        <p className="mt-4 text-sm text-red-500">
          {gradingError}
        </p>
      )}
    </div>

    {gradingResult && (
      <div className="mt-10 space-y-5">
        <h3 className="text-xl font-semibold">
          Answer Review
        </h3>

        {gradingResult.results.map((result: any, index: number) => (
          <div
            key={result.question_id}
            className="rounded-2xl border border-blue-100 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">
                Question {index + 1}
              </h4>

              <span
                className={
                  result.is_correct
                    ? "text-sm font-medium text-green-600"
                    : "text-sm font-medium text-red-500"
                }
              >
                {result.is_correct ? "✓ Correct" : "✗ Incorrect"}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-700">
              {result.question_text}
            </p>

            <p className="mt-4 text-sm text-slate-500">
              Your answer: {result.user_answer || "Not answered"}
            </p>

            <p className="mt-1 text-sm font-medium text-blue-600">
              Correct answer: {
                Array.isArray(result.correct_answer)
                  ? result.correct_answer.join(" / ")
                  : String(result.correct_answer)
              }
            </p>

            {result.explanation && (
              <div className="mt-4 rounded-xl bg-[#F4F8FC] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-500">
                  Explanation
                </p>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {result.explanation}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    )}

    <div className="mt-8 flex flex-wrap justify-center gap-3">
      <button
        onClick={() => {
          setAnswers({});
          setCurrentQuestion(0);
          setTimeLeft(20 * 60);
          setSubmitted(false);
          setGradingResult(null);
          setGradingError("");
        }}
        className="rounded-full bg-blue-500 px-7 py-3 text-sm text-white hover:bg-blue-600"
      >
        Try Again
      </button>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
  <Link
    href="/"
    className="text-sm text-blue-400 transition hover:text-blue-600"
  >
    ← Back to Home
  </Link>

  <div className="flex flex-wrap gap-2">
    {[
      { name: "Reading", href: "/practice/reading" },
      { name: "Listening", href: "/practice/listening" },
      { name: "Writing", href: "/practice/writing" },
      { name: "Speaking", href: "/practice/speaking" },
    ].map((item) => (
      <Link
        key={item.name}
        href={item.href}
        className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
          item.name === "Reading"
            ? "bg-[#527FA0] text-white"
            : "border border-[#DCE9F2] bg-white text-[#668DAA] hover:bg-[#E5F0F7]"
        }`}
      >
        {item.name}
      </Link>
    ))}
  </div>
</div>
    </div>
  </section>
)}
      </div>
    </main>
  );
}