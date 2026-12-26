
"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

function WritingChart({
  chartType,
  chartTitle,
  data,
}: {
  chartType: string;
  chartTitle: string;
  data: any[];
}) {
  return (
    <div className="mt-5 rounded-2xl border border-blue-100 bg-white p-5">
      <h3 className="mb-6 text-center font-semibold text-slate-800">
        {chartTitle}
      </h3>

      {chartType === "bar" && (
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="category" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="value2010" name="2010" fill="#93C5FD" />
            <Bar dataKey="value2023" name="2023" fill="#3B82F6" />
          </BarChart>
        </ResponsiveContainer>
      )}

      {chartType === "line" && (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="category" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="value2010"
              name="2010"
              stroke="#93C5FD"
              strokeWidth={3}
            />
            <Line
              type="monotone"
              dataKey="value2023"
              name="2023"
              stroke="#3B82F6"
              strokeWidth={3}
            />
          </LineChart>
        </ResponsiveContainer>
      )}

      {chartType === "pie" && (
        <ResponsiveContainer width="100%" height={320}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="category"
              cx="50%"
              cy="50%"
              outerRadius={110}
              label
            >
              {data.map((_, index) => (
                <Cell
                  key={index}
                  fill={["#93C5FD", "#60A5FA", "#3B82F6", "#1D4ED8"][index % 4]}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )}

      {chartType === "table" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-blue-100">
                {Object.keys(data[0] || {}).map((key) => (
                  <th key={key} className="p-3 capitalize">
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((item, index) => (
                <tr key={index} className="border-b border-blue-50">
                  {Object.values(item).map((value, i) => (
                    <td key={i} className="p-3">
                      {String(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function WritingPractice() {
  const [taskType, setTaskType] = useState("Task 2");
  const [selectedTopic, setSelectedTopic] = useState("Education");

const topics = [
  "Environment",
  "Education",
  "Technology",
  "Health",
  "Society",
  "Government",
  "Work and Career",
  "Culture",
  "Science",
  "Transportation",
  "Media",
  "Globalization",
];
  const [essay, setEssay] = useState("");
  const [question, setQuestion] = useState("");
  const [chartType, setChartType] = useState("");
  const [chartTitle, setChartTitle] = useState("");
  const [chartData, setChartData] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [assessment, setAssessment] = useState<any>(null);
  const [assessing, setAssessing] = useState(false);
  const [assessmentError, setAssessmentError] = useState("");

  const wordCount = essay.trim()
    ? essay.trim().split(/\s+/).length
    : 0;
  async function generateQuestion() {
  setGenerating(true);
  setError("");
  setQuestion("");
  setEssay("");
  setChartType("");
  setChartTitle("");
  setChartData([]);

  try {
    const { data: { session } } = await (
      await import("@/lib/supabase")
    ).supabase.auth.getSession();

    const response = await fetch("/api/generate-writing", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
  taskType,
  topic: selectedTopic,
}),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to generate question");
    }

setQuestion(data.question);
setChartType(data.chartType || "");
setChartTitle(data.chartTitle || "");
setChartData(data.data || []);
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Something went wrong"
    );
  } finally {
    setGenerating(false);
  }
}

async function assessEssay() {
  setAssessing(true);
  setAssessmentError("");
  setAssessment(null);

  try {
    const { supabase } = await import("@/lib/supabase");
    const { data: { session } } = await supabase.auth.getSession();

    const response = await fetch("/api/assess-writing", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
        taskType,
        question,
        essay,
      }),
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
          IELTS Writing Practice ✍️
        </h1>
        <p className="mt-2 text-slate-500">
          Practice your writing skills and improve your IELTS band score.
        </p>

        <section className="mt-8 rounded-3xl border border-blue-100 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-800">
            Choose Your Task
          </h2>

          <div className="mt-6">
  <label className="mb-2 block text-sm font-medium text-slate-600">
    Choose Your Topic
  </label>

  <select
    value={selectedTopic}
    onChange={(e) => setSelectedTopic(e.target.value)}
    className="w-full rounded-xl border border-blue-100 bg-white p-4 text-slate-700 outline-none focus:border-blue-400"
  >
    {topics.map((topic) => (
      <option key={topic} value={topic}>
        {topic}
      </option>
    ))}
  </select>
</div>

          <div className="mt-4 flex gap-3">
            {["Task 1", "Task 2"].map((task) => (
              <button
                key={task}
                onClick={() => setTaskType(task)}
                className={`rounded-full px-6 py-3 font-medium ${
                  taskType === task
                    ? "bg-blue-500 text-white"
                    : "bg-blue-50 text-slate-600"
                }`}
              >
                {task}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-[#F5F9FF] p-5">
            <h3 className="font-semibold text-slate-800">
              {taskType === "Task 1"
                ? "Academic Writing Task 1"
                : "Academic Writing Task 2"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {taskType === "Task 1"
                ? "Describe visual information such as charts, graphs, tables, or diagrams."
                : "Write an essay in response to a given point of view, argument, or problem."}
            </p>
          </div>
        </section>
    <section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6">
  <h2 className="text-lg font-semibold text-slate-800">
    Writing Question
  </h2>

  <button
    onClick={generateQuestion}
    disabled={generating}
    className="mt-4 w-full rounded-full bg-blue-500 px-6 py-4 font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
  >
    {generating ? "Generating Question..." : "Generate New Question ✨"}
  </button>

  {error && (
    <p className="mt-4 text-sm text-red-500">{error}</p>
  )}

 {question && (
  <div className="mt-5 rounded-2xl bg-[#F5F9FF] p-5">
    <div className="whitespace-pre-wrap leading-7 text-slate-700">
      {question}
    </div>

    {chartType && chartData.length > 0 && (
      <WritingChart
        chartType={chartType}
        chartTitle={chartTitle}
        data={chartData}
      />
    )}
  </div>
)}
</section>
        <section className="mt-6 rounded-3xl border border-blue-100 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              Your Answer
            </h2>

            <span className="text-sm text-slate-400">
              {wordCount} words
            </span>
          </div>

          <textarea
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder="Start writing your answer here..."
            className="mt-4 min-h-[350px] w-full resize-y rounded-2xl border border-blue-100 p-5 text-slate-700 outline-none focus:border-blue-400"
          />

          <p className="mt-3 text-sm text-slate-400">
            Recommended: 150 words for Task 1 and 250 words for Task 2.
          </p>

          
<button
  onClick={assessEssay}
  disabled={assessing || !question || wordCount < 20}
  className="mt-6 w-full rounded-full bg-blue-500 px-6 py-4 font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
>
  {assessing
    ? "Assessing Your Essay..."
    : "Submit for AI Assessment ✨"}
</button>

{assessmentError && (
  <p className="mt-4 text-sm text-red-500">
    {assessmentError}
  </p>
)}

{assessment && (
  <div className="mt-8 space-y-6">
    <div className="rounded-3xl bg-[#EFF6FF] p-8 text-center">
      <p className="text-sm font-medium text-slate-500">
        Your Estimated IELTS Band Score
      </p>

      <p className="mt-3 text-6xl font-bold text-blue-600">
        {assessment.overallBand}
      </p>

      <p className="mt-2 text-sm text-slate-500">
        AI Writing Assessment
      </p>
    </div>

    <div className="rounded-2xl border border-blue-100 p-6">
      <h3 className="text-lg font-bold text-slate-800">
        Assessment Criteria
      </h3>

      <div className="mt-5 space-y-5">
        {assessment.criteria?.map((item: any, index: number) => (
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

    <div className="grid gap-5 md:grid-cols-2">
      <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
        <h3 className="font-bold text-green-800">
          Strengths ✓
        </h3>

        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
          {assessment.strengths?.map((item: string, index: number) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-orange-100 bg-orange-50 p-5">
        <h3 className="font-bold text-orange-800">
          Areas to Improve
        </h3>

        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
          {assessment.improvements?.map((item: string, index: number) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </div>
    </div>

    <div className="rounded-2xl border border-blue-100 p-6">
      <h3 className="font-bold text-slate-800">
        Overall Feedback
      </h3>

      <p className="mt-3 text-sm leading-7 text-slate-600">
        {assessment.generalFeedback}
      </p>
    </div>

    <p className="text-center text-xs text-slate-400">
      This is an AI-generated estimated score, not an official IELTS result.
    </p>
  </div>
)}
        </section>
      </div>
    </main>
  );
}
