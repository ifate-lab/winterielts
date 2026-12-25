
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const questions = [
  {
    question: "Where does the conversation take place?",
    options: [
      "At a university",
      "At a hotel",
      "At a library",
      "At a restaurant",
    ],
    answer: 0,
  },
  {
    question: "What is the student's main concern?",
    options: [
      "Finding accommodation",
      "Choosing a course",
      "Paying tuition fees",
      "Getting a scholarship",
    ],
    answer: 1,
  },
  {
    question: "When will the student attend the orientation?",
    options: [
      "Monday morning",
      "Tuesday afternoon",
      "Wednesday morning",
      "Friday afternoon",
    ],
    answer: 2,
  },
];

export default function ListeningTest() {
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20 * 60);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [submitted, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !submitted) {
      setSubmitted(true);
    }
  }, [timeLeft, submitted]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const score = questions.filter(
    (question, index) => answers[index] === question.answer
  ).length;

  const question = questions[currentQuestion];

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

        {!submitted ? (
          <>
            <section className="mt-8 rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
              <h2 className="text-xl font-semibold">
                Listening Audio
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Listen to the conversation before answering.
              </p>

              <audio
                controls
                preload="metadata"
                className="mt-6 w-full"
                src="/audio/listening-sample.mp3"
              >
                Your browser does not support audio.
              </audio>
            </section>

            <section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Questions</h2>

                <div className="text-right">
                  <p className="text-xs text-slate-400">
                    Time remaining
                  </p>
                  <p className="text-xl font-bold text-blue-500">
                    {formatTime(timeLeft)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                {questions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentQuestion(index)}
                    className={`h-9 w-9 rounded-full text-sm ${
                      currentQuestion === index
                        ? "bg-blue-400 text-white"
                        : answers[index] !== undefined
                          ? "bg-blue-100 text-blue-600"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <h3 className="mt-8 text-lg font-medium">
                {currentQuestion + 1}. {question.question}
              </h3>

              <div className="mt-6 space-y-3">
                {question.options.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      const updatedAnswers = [...answers];
                      updatedAnswers[currentQuestion] = index;
                      setAnswers(updatedAnswers);
                    }}
                    className={`w-full rounded-2xl border p-4 text-left text-sm transition ${
                      answers[currentQuestion] === index
                        ? "border-blue-400 bg-blue-50 text-blue-600"
                        : "border-blue-100 hover:bg-blue-50"
                    }`}
                  >
                    <span className="mr-3 font-semibold">
                      {String.fromCharCode(65 + index)}.
                    </span>
                    {option}
                  </button>
                ))}
              </div>

              <div className="mt-8 flex justify-between">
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
                    className="rounded-full bg-blue-400 px-5 py-3 text-sm text-white hover:bg-blue-500"
                  >
                    Next Question →
                  </button>
                ) : (
                  <button
                    onClick={() => setSubmitted(true)}
                    className="rounded-full bg-blue-500 px-5 py-3 text-sm text-white hover:bg-blue-600"
                  >
                    Submit Test
                  </button>
                )}
              </div>
            </section>
          </>
        ) : (
          <section className="mt-10 rounded-3xl border border-blue-100 bg-white p-10 text-center">
            <div className="text-5xl">🎧</div>

            <h2 className="mt-5 text-2xl font-semibold">
              Test Completed!
            </h2>

            <p className="mt-3 text-slate-400">
              Here is your listening result.
            </p>

            <p className="mt-8 text-5xl font-bold text-blue-500">
              {score}/{questions.length}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Correct answers
            </p>

            <button
              onClick={() => {
                setAnswers([]);
                setCurrentQuestion(0);
                setTimeLeft(20 * 60);
                setSubmitted(false);
              }}
              className="mt-8 rounded-full bg-blue-500 px-7 py-3 text-sm text-white hover:bg-blue-600"
            >
              Try Again
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
