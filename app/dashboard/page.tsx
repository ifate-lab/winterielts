"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
const skills = [
  { name: "Reading", icon: "📖", progress: 0 },
  { name: "Listening", icon: "🎧", progress: 0 },
  { name: "Writing", icon: "✍️", progress: 0 },
  { name: "Speaking", icon: "🗣️", progress: 0 },
];
function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getCurrentStreak(dates: string[], today: Date | null) {
  if (!today) return 0;

  const studiedDates = new Set(dates);

  let streak = 0;
  const checkDate = new Date(today);

  if (!studiedDates.has(getDateKey(checkDate))) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (studiedDates.has(getDateKey(checkDate))) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}

export default function Dashboard() {
const [showForm, setShowForm] = useState(false);
const [savingGoal, setSavingGoal] = useState(false);
const [goalMessage, setGoalMessage] = useState("");
const [target, setTarget] = useState("7.0");
const [examDate, setExamDate] = useState("");
const [skillTargets, setSkillTargets] = useState({
  Reading: "7.5",
  Listening: "8.0",
  Writing: "6.5",
  Speaking: "7.0",
});

const [skillProgress, setSkillProgress] = useState({
  Reading: 0,
  Listening: 0,
  Writing: 0,
  Speaking: 0,
});

const [tasks, setTasks] = useState<
  { id: number; title: string; skill: string; duration: number; completed: boolean }[]
>([]);

const [newTask, setNewTask] = useState("");
const [newSkill, setNewSkill] = useState("Reading");
const [newDuration, setNewDuration] = useState(30);
const [studyDates, setStudyDates] = useState<string[]>([]);
const [today, setToday] = useState<Date | null>(null);
const [currentMonth, setCurrentMonth] = useState<Date | null>(null);
useEffect(() => {
  const now = new Date();
  setToday(now);
  setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
}, []);
async function saveGoal() {
  setSavingGoal(true);
  setGoalMessage("");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    setGoalMessage("Please log in first.");
    setSavingGoal(false);
    return;
  }

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    target_band: Number(target),
    exam_date: examDate || null,
    skill_targets: {
      Reading: Number(skillTargets.Reading),
      Listening: Number(skillTargets.Listening),
      Writing: Number(skillTargets.Writing),
      Speaking: Number(skillTargets.Speaking),
    },
    updated_at: new Date().toISOString(),
  });

  if (error) {
    setGoalMessage(error.message);
  } else {
    setGoalMessage("Your goal has been saved successfully!");
    setShowForm(false);
  }

  setSavingGoal(false);
}
useEffect(() => {
  async function loadGoal() {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setGoalMessage("Please log in to view your saved goal.");
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("target_band, exam_date, skill_targets")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      setGoalMessage(error.message);
      return;
    }

    if (data) {
      setTarget(String(data.target_band ?? "7.0"));
      setExamDate(data.exam_date ?? "");

      if (data.skill_targets) {
        setSkillTargets({
          Reading: String(data.skill_targets.Reading ?? "7.5"),
          Listening: String(data.skill_targets.Listening ?? "8.0"),
          Writing: String(data.skill_targets.Writing ?? "6.5"),
          Speaking: String(data.skill_targets.Speaking ?? "7.0"),
        });
      }
    }
  }

  loadGoal();
}, []);

useEffect(() => {
  async function loadTasks() {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) return;

    const { data, error } = await supabase
      .from("study_tasks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error loading tasks:", error.message);
      return;
    }

    if (data) {
      setTasks(
        data.map((task) => ({
          id: task.id,
          title: task.title,
          skill: task.skill,
          duration: task.duration,
          completed: task.completed,
        }))
      );
    }
  }

  loadTasks();
}, []);

useEffect(() => {
  async function loadStudyDates() {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) return;

    const { data, error } = await supabase
      .from("study_calendar")
      .select("study_date")
      .eq("user_id", user.id);

    if (error) {
      console.error("Error loading calendar:", error.message);
      return;
    }

    if (data) {
      setStudyDates(data.map((item) => item.study_date));
    }
  }

  loadStudyDates();
}, []);

const weekStart = today ? new Date(today) : null;

const weekDays = weekStart
  ? Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      const dayOfWeek = (weekStart.getDay() + 6) % 7;

      date.setDate(weekStart.getDate() - dayOfWeek + index);

      return {
        label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index],
        date: date.getDate(),
        key: getDateKey(date),
      };
    })
  : [];

const streak = getCurrentStreak(studyDates, today);
const completedTasks = tasks.filter((task) => task.completed);

const totalCompleted = completedTasks.length;

const totalStudyMinutes = completedTasks.reduce(
  (total, task) => total + task.duration,
  0
);

const totalStudyHours = (totalStudyMinutes / 60).toFixed(1);

const completionRate =
  tasks.length > 0
    ? Math.round((totalCompleted / tasks.length) * 100)
    : 0;

const skillCounts = ["Reading", "Listening", "Writing", "Speaking"].map(
  (skill) => ({
    name: skill,
    count: completedTasks.filter((task) => task.skill === skill).length,
  })
);

const mostPracticedSkill = [...skillCounts].sort(
  (a, b) => b.count - a.count
)[0];

const weeklyProgress = weekDays.filter((day) =>
  studyDates.includes(day.key)
).length;
const monthDays = currentMonth
  ? Array.from(
      {
        length: new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth() + 1,
          0
        ).getDate(),
      },
      (_, index) => {
        const date = new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth(),
          index + 1
        );

        return {
          date: index + 1,
          key: getDateKey(date),
        };
      }
    )
  : [];

const firstDayOffset = currentMonth
  ? (currentMonth.getDay() + 6) % 7
  : 0;

const monthName = currentMonth
  ? currentMonth.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    })
  : "";

function changeMonth(offset: number) {
  setCurrentMonth((prev) => {
    if (!prev) return prev;

    return new Date(
      prev.getFullYear(),
      prev.getMonth() + offset,
      1
    );
});
}

  return (
    <main className="min-h-screen bg-[#EDF5FB] text-[#344C60]">
      {/* NAVBAR */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <a href="/" className="text-lg font-bold tracking-widest">
          ❄ WINTER<span className="font-normal">IELTS</span>
        </a>
        <a href="/" className="text-sm text-[#668DAA] hover:text-[#344C60]">
          ← Back to Home
        </a>
      </nav>

      <div className="mx-auto max-w-6xl px-6 py-12">
        {/* WELCOME */}
        <section>
          <span className="text-sm font-semibold tracking-widest text-[#769BB9]">
            YOUR PERSONAL STUDY SPACE
          </span>

          <h1 className="mt-4 font-serif text-4xl font-semibold md:text-5xl">
            Welcome to your winter corner! ☃️
          </h1>

          <p className="mt-4 text-[#657F94]">
            Every little step brings you closer to your dream IELTS score.
          </p>
        </section>

        {/* TARGET */}
        <section className="mt-10 rounded-3xl bg-gradient-to-br from-[#D5E7F3] to-[#B9D3E6] p-8 shadow-sm">
          <p className="text-sm font-semibold tracking-widest text-[#527FA0]">
            YOUR IELTS GOAL
          </p>

          <h2 className="mt-3 font-serif text-3xl font-semibold">
  My target: Band {target}
</h2>

          <p className="mt-3 text-[#536F86]">
            Set your target score and create your own study routine.
          </p>

          <button
  onClick={() => setShowForm(!showForm)}
  className="mt-6 rounded-full bg-[#527FA0] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#344C60]"
>
  {showForm ? "Close Form ↑" : "Set My Target →"}
</button>
        </section>

        {showForm && (
  <section className="mt-6 rounded-3xl border border-[#DCE9F2] bg-white p-8 shadow-sm">
    <h2 className="font-serif text-2xl font-semibold">
      Set Your IELTS Goal ✨
    </h2>

    <div className="mt-6">
      <label className="text-sm font-medium">
        Target Overall Band
      </label>

      <select
        value={target}
        onChange={(e) => setTarget(e.target.value)}
        className="mt-2 w-full rounded-xl border border-[#DCE9F2] bg-[#F4F9FD] p-3 outline-none"
      >
        {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((score) => (
          <option key={score} value={score}>
            {score}
          </option>
        ))}
      </select>
    </div>

    <div className="mt-5">
      <label className="text-sm font-medium">
        Target Exam Date
      </label>

      <input
        type="date"
        value={examDate}
        onChange={(e) => setExamDate(e.target.value)}
        className="mt-2 w-full rounded-xl border border-[#DCE9F2] bg-[#F4F9FD] p-3 outline-none"
      />
    </div>
    <div className="mt-6">
  <h3 className="font-serif text-xl font-semibold">
    Individual Skill Targets
  </h3>

  <div className="mt-4 grid gap-4 sm:grid-cols-2">
    {Object.entries(skillTargets).map(([skill, score]) => (
      <div key={skill}>
        <label className="text-sm font-medium">
          {skill}
        </label>

        <select
          value={score}
          onChange={(e) =>
            setSkillTargets({
              ...skillTargets,
              [skill]: e.target.value,
            })
          }
          className="mt-2 w-full rounded-xl border border-[#DCE9F2] bg-[#F4F9FD] p-3"
        >
          {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"].map((band) => (
            <option key={band} value={band}>
              Band {band}
            </option>
          ))}
        </select>
      </div>
    ))}
  </div>
</div>

    <button
  onClick={saveGoal}
  disabled={savingGoal}
      className="mt-6 rounded-full bg-[#527FA0] px-7 py-3 text-sm font-semibold text-white hover:bg-[#344C60]"
    >
      {savingGoal ? "Saving..." : "Save My Goal"}
      {goalMessage && (
  <p className="mt-3 text-sm text-[#6B879B]">
    {goalMessage}
  </p>
)}
    </button>
  </section>
)}

        {/* PROGRESS */} 
  <section className="mt-14">
  <span className="text-sm font-semibold tracking-widest text-[#769BB9]">
    YOUR PROGRESS
  </span>

  <h2 className="mt-3 font-serif text-3xl font-semibold">
    Four skills, one journey.
  </h2>

  <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {skills.map((skill) => (
      <Link
      key={skill.name}
      href={
  skill.name === "Reading"
    ? "/practice/reading"
    : skill.name === "Listening"
      ? "/practice/listening"
      : skill.name === "Writing"
        ? "/practice/writing"
        : "/practice/speaking"
}
        className="rounded-3xl border border-[#DCE9F2] bg-white p-6 shadow-sm"
      >
        <span className="text-3xl">{skill.icon}</span>

        <h3 className="mt-4 font-serif text-xl font-semibold">
          {skill.name}
        </h3>

        <p className="mt-3 text-sm text-[#769BB9]">
          Target Band {skillTargets[skill.name as keyof typeof skillTargets]}
        </p>

        <p className="mt-4 text-sm font-medium">
          {skillProgress[skill.name as keyof typeof skillProgress]}% completed
        </p>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E5EFF6]">
          <div
            className="h-full rounded-full bg-[#8EADC4]"
            style={{
              width: `${skillProgress[skill.name as keyof typeof skillProgress]}%`,
            }}
          />
        </div>

        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={skillProgress[skill.name as keyof typeof skillProgress]}
          onChange={(e) =>
            setSkillProgress({
              ...skillProgress,
              [skill.name]: Number(e.target.value),
            })
          }
          className="mt-5 w-full accent-[#527FA0]"
        />

        <p className="mt-2 text-xs text-[#91A7B8]">
          Update your progress
        </p>
      </Link>
    ))}
  </div>
</section>

        
{/* DAILY PLAN */}
<section className="mt-14 rounded-3xl border border-[#DCE9F2] bg-white/80 p-8">
  <span className="text-sm font-semibold tracking-widest text-[#769BB9]">
    DAILY ROUTINE
  </span>

  <h2 className="mt-3 font-serif text-3xl font-semibold">
    Today's Study Plan ☕
  </h2>

  <p className="mt-3 text-[#71879A]">
    A little practice every day makes a big difference.
  </p>

  <div className="mt-6 rounded-2xl bg-[#F2F7FB] p-5">
    <p className="font-medium">
      {tasks.filter((task) => task.completed).length} of {tasks.length} tasks completed ✨
    </p>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#DCE9F2]">
      <div
        className="h-full rounded-full bg-[#8EADC4] transition-all"
        style={{
          width: `${tasks.length === 0 ? 0 : (tasks.filter((task) => task.completed).length / tasks.length) * 100}%`,
        }}
      />
    </div>
  </div>

  {/* STUDY CALENDAR */}
<section className="mt-10 rounded-3xl border border-blue-100 bg-white/80 p-6 shadow-sm md:p-8">
  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
    <div>
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">
        Your consistency
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-700">
        Study Calendar ❄️
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Little steps every day make big progress.
      </p>
    </div>

    <div className="rounded-2xl bg-blue-50 px-6 py-4">
      <p className="text-sm text-blue-500">🔥 Current streak</p>
      <p className="mt-1 text-3xl font-bold text-slate-700">
        {streak} days
      </p>
    </div>
  </div>

  <div className="mt-8">
    <div className="flex items-center justify-between">
      <h3 className="font-semibold text-slate-700">
        This week
      </h3>
      <p className="text-sm text-blue-500">
        {weeklyProgress}/7 days completed
      </p>
    </div>

    <div className="mt-4 grid grid-cols-7 gap-2">
      {weekDays.map((day) => {
        const completed = studyDates.includes(day.key);
        const isToday = today !== null && day.key === getDateKey(today);

        return (
          <button
            key={day.key}
            onClick={async () => {
  console.log("Tanggal diklik:", day.key);
  console.log("Status completed:", completed);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  console.log("User:", user);
  console.log("User error:", userError);

  if (userError || !user) {
    alert("Please log in first.");
    return;
  }

  if (completed) {
    const { error } = await supabase
      .from("study_calendar")
      .delete()
      .eq("user_id", user.id)
      .eq("study_date", day.key);

    if (error) {
      alert(error.message);
      return;
    }

    setStudyDates((prev) =>
      prev.filter((date) => date !== day.key)
    );
  } else {
    const { error } = await supabase
      .from("study_calendar")
      .insert({
        user_id: user.id,
        study_date: day.key,
      });

    if (error) {
      alert(error.message);
      return;
    }

    setStudyDates((prev) => [...prev, day.key]);
  }
}}
            className={`flex flex-col items-center gap-3 rounded-2xl border p-2 transition hover:-translate-y-1 sm:p-4 ${
              completed
                ? "border-blue-300 bg-blue-100"
                : "border-blue-50 bg-white hover:bg-blue-50"
            }`}
          >
            <span className="text-xs text-slate-400">
              {day.label}
            </span>

            <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
              completed
                ? "bg-blue-400 text-white"
                : isToday
                  ? "border-2 border-blue-300 text-blue-500"
                  : "text-slate-600"
            }`}>
              {day.date}
            </span>

            <span className="text-sm">
              {completed ? "❄️" : "○"}
            </span>
          </button>
        );
      })}
    </div>
  </div>

  <p className="mt-6 text-center text-xs text-slate-400">
    Tap a day to mark it as a study day ✨
  </p>

  {/* MONTHLY CALENDAR */}
<div className="mt-10 border-t border-blue-100 pt-8">
  <div className="flex items-center justify-between">
    <div>
      <h3 className="text-lg font-semibold text-slate-700">
        Monthly Overview
      </h3>
      <p className="mt-1 text-sm text-slate-400">
        Your learning journey this month ✨
      </p>
    </div>

    <div className="flex items-center gap-3">
      <button
        onClick={() => changeMonth(-1)}
        className="rounded-full border border-blue-100 px-3 py-2 text-slate-500 transition hover:bg-blue-50"
      >
        ←
      </button>

      <span className="min-w-28 text-center text-sm font-semibold text-slate-600">
        {monthName}
      </span>

      <button
        onClick={() => changeMonth(1)}
        disabled={
          !currentMonth ||
          !today ||
          (currentMonth.getFullYear() === today.getFullYear() &&
            currentMonth.getMonth() === today.getMonth())
        }
        className="rounded-full border border-blue-100 px-3 py-2 text-slate-500 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-30"
      >
        →
      </button>
    </div>
  </div>

  <div className="mt-6 grid grid-cols-7 gap-2 text-center">
    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
      <div
        key={day}
        className="py-2 text-xs font-medium text-slate-400"
      >
        {day}
      </div>
    ))}

    {Array.from({ length: firstDayOffset }).map((_, index) => (
      <div key={`empty-${index}`} />
    ))}

    {monthDays.map((day) => {
      const completed = studyDates.includes(day.key);
      const isToday = today !== null && day.key === getDateKey(today);

      return (
        <button
          key={day.key}
          onClick={async () => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    alert("Please log in first.");
    return;
  }

  if (completed) {
    const { error } = await supabase
      .from("study_calendar")
      .delete()
      .eq("user_id", user.id)
      .eq("study_date", day.key);

    if (error) {
      alert(error.message);
      return;
    }

    setStudyDates((prev) =>
      prev.filter((date) => date !== day.key)
    );
  } else {
    const { error } = await supabase
      .from("study_calendar")
      .insert({
        user_id: user.id,
        study_date: day.key,
      });

    if (error) {
      alert(error.message);
      return;
    }

    setStudyDates((prev) => [...prev, day.key]);
  }
}}
          className={`relative flex aspect-square items-center justify-center rounded-xl text-sm transition hover:bg-blue-50 ${
            completed
              ? "bg-blue-100 font-semibold text-blue-600"
              : "text-slate-600"
          } ${
            isToday ? "ring-2 ring-blue-300 ring-offset-2" : ""
          }`}
        >
          {day.date}

          {completed && (
            <span className="absolute bottom-1 text-[8px]">
              ❄
            </span>
          )}
        </button>
      );
    })}
  </div>

  <div className="mt-5 flex items-center justify-center gap-5 text-xs text-slate-400">
    <span className="flex items-center gap-2">
      <span className="h-3 w-3 rounded-full bg-blue-200" />
      Study day
    </span>

    <span className="flex items-center gap-2">
      <span className="h-3 w-3 rounded-full border-2 border-blue-300" />
      Today
    </span>
  </div>
</div>
</section>

{/* STUDY STATISTICS */}
<section className="mt-10">
  <div className="mb-6">
    <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">
      Your progress
    </p>

    <h2 className="mt-2 text-2xl font-semibold text-slate-700">
      Study Statistics 📊
    </h2>

    <p className="mt-2 text-sm text-slate-500">
      Every little effort counts toward your IELTS goal.
    </p>
  </div>

  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div className="rounded-3xl border border-blue-100 bg-white/80 p-6 shadow-sm">
      <p className="text-sm text-slate-400">Completed Activities</p>
      <p className="mt-3 text-3xl font-bold text-slate-700">
        {totalCompleted}
      </p>
      <p className="mt-2 text-xs text-blue-400">Activities finished ✨</p>
    </div>

    <div className="rounded-3xl border border-blue-100 bg-white/80 p-6 shadow-sm">
      <p className="text-sm text-slate-400">Study Time</p>
      <p className="mt-3 text-3xl font-bold text-slate-700">
        {totalStudyHours}
        <span className="ml-1 text-base font-medium">hours</span>
      </p>
      <p className="mt-2 text-xs text-blue-400">
        {totalStudyMinutes} minutes in total
      </p>
    </div>

    <div className="rounded-3xl border border-blue-100 bg-white/80 p-6 shadow-sm">
      <p className="text-sm text-slate-400">Completion Rate</p>
      <p className="mt-3 text-3xl font-bold text-slate-700">
        {completionRate}%
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-50">
        <div
          className="h-full rounded-full bg-blue-300 transition-all"
          style={{ width: `${completionRate}%` }}
        />
      </div>
    </div>

    <div className="rounded-3xl border border-blue-100 bg-white/80 p-6 shadow-sm">
      <p className="text-sm text-slate-400">Favorite Skill</p>
      <p className="mt-3 text-2xl font-bold text-slate-700">
        {totalCompleted > 0 ? mostPracticedSkill.name : "—"}
      </p>
      <p className="mt-2 text-xs text-blue-400">
        {totalCompleted > 0
          ? `${mostPracticedSkill.count} activities completed`
          : "Start your first activity!"}
      </p>
    </div>
  </div>
</section>

{/* IELTS PROGRESS CHART */}
<section className="mt-10 rounded-3xl border border-blue-100 bg-white/80 p-6 shadow-sm md:p-8">
  <div>
    <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">
      Skill development
    </p>

    <h2 className="mt-2 text-2xl font-semibold text-slate-700">
      My IELTS Progress 📈
    </h2>

    <p className="mt-2 text-sm text-slate-500">
      Keep track of your growth in every IELTS skill.
    </p>
  </div>

  <div className="mt-8 space-y-7">
    {skills.map((skill) => {
      const progress =
        skillProgress[skill.name as keyof typeof skillProgress];

      return (
        <div key={skill.name}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xl">{skill.icon}</span>
              <span className="font-medium text-slate-700">
                {skill.name}
              </span>
            </div>

            <span className="text-sm font-semibold text-blue-500">
              {progress}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-blue-50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-200 to-blue-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      );
    })}
  </div>

  <div className="mt-8 rounded-2xl bg-blue-50/70 p-5">
    <p className="text-sm font-medium text-slate-600">
      A little progress is still progress! ❄️
    </p>
    <p className="mt-1 text-xs text-slate-400">
      Update your skill progress regularly to monitor your IELTS preparation.
    </p>
  </div>
</section>

  {/* ADD TASK */}
  <div className="mt-8">
    <h3 className="font-serif text-xl font-semibold">
      Add a study activity
    </h3>

    <input
      type="text"
      placeholder="e.g. Practice IELTS Reading Test 1"
      value={newTask}
      onChange={(e) => setNewTask(e.target.value)}
      className="mt-4 w-full rounded-xl border border-[#DCE9F2] bg-[#F4F9FD] p-3 outline-none focus:border-[#8EADC4]"
    />

    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <select
        value={newSkill}
        onChange={(e) => setNewSkill(e.target.value)}
        className="rounded-xl border border-[#DCE9F2] bg-[#F4F9FD] p-3"
      >
        <option>Reading</option>
        <option>Listening</option>
        <option>Writing</option>
        <option>Speaking</option>
      </select>

      <select
        value={newDuration}
        onChange={(e) => setNewDuration(Number(e.target.value))}
        className="rounded-xl border border-[#DCE9F2] bg-[#F4F9FD] p-3"
      >
        <option value={15}>15 minutes</option>
        <option value={30}>30 minutes</option>
        <option value={45}>45 minutes</option>
        <option value={60}>60 minutes</option>
        <option value={90}>90 minutes</option>
      </select>
    </div>

    <button
  onClick={async () => {
    if (!newTask.trim()) return;

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      alert("Please log in first.");
      return;
    }

    const { data, error } = await supabase
      .from("study_tasks")
      .insert({
        user_id: user.id,
        title: newTask.trim(),
        skill: newSkill,
        duration: newDuration,
        completed: false,
      })
      .select()
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    setTasks([
      ...tasks,
      {
        id: data.id,
        title: data.title,
        skill: data.skill,
        duration: data.duration,
        completed: data.completed,
      },
    ]);

    setNewTask("");
  }}
  className="mt-5 rounded-full bg-[#527FA0] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#344C60]"
>
  + Add Activity
</button>
  </div>

  {/* TASK LIST */}
  <div className="mt-10 space-y-3">
    {tasks.map((task) => (
      <div
        key={task.id}
        className="flex items-center gap-3 rounded-2xl border border-[#DCE9F2] bg-white p-4"
      >
        <input
          type="checkbox"
          checked={task.completed}
          onChange={async () => {
  const newCompleted = !task.completed;

  const { error } = await supabase
    .from("study_tasks")
    .update({ completed: newCompleted })
    .eq("id", task.id);

  if (error) {
    alert(error.message);
    return;
  }

  setTasks(
    tasks.map((item) =>
      item.id === task.id
        ? { ...item, completed: newCompleted }
        : item
        )
       );
       }}
          className="h-5 w-5 accent-[#527FA0]"
        />

        <div className="min-w-0 flex-1">
          <p className={`font-medium ${task.completed ? "line-through text-[#91A7B8]" : ""}`}>
            {task.title}
          </p>
          <p className="mt-1 text-xs text-[#91A7B8]">
            {task.skill} · {task.duration} minutes
          </p>
        </div>

        <button
          onClick={async () => {
  const { error } = await supabase
    .from("study_tasks")
    .delete()
    .eq("id", task.id);

  if (error) {
    alert(error.message);
    return;
  }

  setTasks(tasks.filter((item) => item.id !== task.id));
}}
          className="text-sm text-[#A7B8C5] hover:text-red-400"
        >
          ✕
        </button>
      </div>
    ))}

    {tasks.length === 0 && (
      <div className="rounded-2xl border border-dashed border-[#C9DCEB] p-8 text-center">
        <span className="text-3xl">☕</span>
        <p className="mt-3 text-sm text-[#71879A]">
          Your study journal is waiting for its first activity.
        </p>
      </div>
    )}
  </div>
</section>

      </div>
    </main>
  );
}
