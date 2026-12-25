
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const questions = [
  {
    question: "What is the main purpose of urban green spaces?",
    options: [
      "To increase traffic",
      "To improve environmental quality",
      "To replace residential areas",
      "To reduce public transportation",
    ],
    answer: 1,
  },
  {
    question: "Which benefit of trees is mentioned in the passage?",
    options: [
      "They increase noise pollution",
      "They absorb carbon dioxide",
      "They reduce rainfall",
      "They increase urban temperatures",
    ],
    answer: 1,
  },
  {
    question: "What can green spaces provide for city residents?",
    options: [
      "Places for recreation",
      "More industrial buildings",
      "Additional traffic lanes",
      "Fewer public facilities",
    ],
    answer: 0,
  },
];

const passage = `
Urban Green Spaces

Urban green spaces, such as public parks, gardens, and tree-lined streets,
play an important role in modern cities. As urban populations continue to
grow, these natural areas help improve environmental quality and the well-being
of residents.

Trees and other plants absorb carbon dioxide, provide shade, and help reduce
the effects of urban heat. Green spaces can also improve air quality and
support biodiversity by providing habitats for birds and insects.

Beyond environmental benefits, parks offer residents opportunities for
recreation, exercise, and social interaction. These spaces can contribute
to better physical and mental health, making cities more comfortable places
to live.
`;

export default function ReadingTest() {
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
              Reading Mock Test 📖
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

        {!submitted ? (
          <>
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-3xl border border-blue-100 bg-white p-6 md:p-8">
                <h2 className="text-xl font-semibold">Reading Passage</h2>
                <div className="mt-5 whitespace-pre-line text-sm leading-8 text-slate-600">
                  {passage}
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

                <div className="mt-8 flex items-center justify-between gap-3">
                  <button
                    disabled={currentQuestion === 0}
                    onClick={() =>
                      setCurrentQuestion((prev) => prev - 1)
                    }
                    className="rounded-full border border-blue-100 px-5 py-3 text-sm disabled:opacity-30"
                  >
                    Previous
                  </button>

                  {currentQuestion < questions.length - 1 ? (
                    <button
                      onClick={() =>
                        setCurrentQuestion((prev) => prev + 1)
                      }
                      className="rounded-full bg-blue-400 px-5 py-3 text-sm text-white transition hover:bg-blue-500"
                    >
                      Next Question →
                    </button>
                  ) : (
                    <button
                      onClick={() => setSubmitted(true)}
                      className="rounded-full bg-blue-500 px-5 py-3 text-sm text-white transition hover:bg-blue-600"
                    >
                      Submit Test
                    </button>
                  )}
                </div>
              </section>
            </div>
          </>
        ) : (
          <section className="mt-10 rounded-3xl border border-blue-100 bg-white p-10 text-center">
            <div className="text-5xl">❄️</div>
            <h2 className="mt-5 text-2xl font-semibold">
              Test Completed!
            </h2>
            <p className="mt-3 text-slate-400">
              Here is your practice result.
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
