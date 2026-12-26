
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminPracticePage() {
  const [title, setTitle] = useState("");
  const [skill, setSkill] = useState("Reading");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [generating, setGenerating] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);
  const [materials, setMaterials] = useState<any[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<number | null>(null);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [topic, setTopic] = useState("Environment");
  const [difficulty, setDifficulty] = useState("6");
  const [questionCount, setQuestionCount] = useState("10");

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setIsAdmin(false);
      return;
    }

    const { data, error } = await supabase
      .from("practice_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    setIsAdmin(!error && !!data);
  }

  async function loadMaterials() {
  setLoadingMaterials(true);

  const { data, error } = await supabase
    .from("practice_materials")
    .select("id, title, skill, file_path, file_type, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    setMessage("Failed to load materials: " + error.message);
  } else {
    setMaterials(data || []);
  }

  setLoadingMaterials(false);
}

  async function uploadPractice() {
    if (!title.trim() || !file) {
      setMessage("Please enter a title and choose a file.");
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["pdf", "docx"].includes(extension || "")) {
      setMessage("Only PDF and DOCX files are supported.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setMessage("Maximum file size is 20 MB.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Please log in first.");
      }

      const { data: admin, error: adminError } = await supabase
        .from("practice_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError || !admin) {
        throw new Error("You do not have admin access.");
      }

      const filePath = `${user.id}/${Date.now()}-${file.name}`;

      const { error: uploadError } = await supabase.storage
        .from("practice-files")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("practice_materials")
        .insert({
          uploaded_by: user.id,
          title: title.trim(),
          skill,
          file_path: filePath,
          file_type: extension,
          status: "draft",
        });

      if (insertError) {
        await supabase.storage
          .from("practice-files")
          .remove([filePath]);

        throw insertError;
      }

      setMessage("Success! Your document has been uploaded.");
      setTitle("");
      setSkill("Reading");
      setFile(null);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

    useEffect(() => {
  checkAdmin();
}, []);

useEffect(() => {
  if (isAdmin === true) {
    loadMaterials();
  }
}, [isAdmin]);

    if (isAdmin === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F8FC]">
        Checking admin access...
      </main>
    );
  }

  
async function generateWithAI() {
  if (!selectedMaterial) {
    setMessage("Please select a document first.");
    return;
  }

  setGenerating(true);
  setMessage("");
  setAiResult(null);

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("Please log in first.");
    }

    // Find selected document
    const material = materials.find(
      (item) => item.id === selectedMaterial
    );

    if (!material) {
      throw new Error("Selected document not found.");
    }

    // Download file from Supabase Storage
    const { data: fileBlob, error: downloadError } =
      await supabase.storage
        .from("practice-files")
        .download(material.file_path);

    if (downloadError || !fileBlob) {
      throw new Error(
        downloadError?.message || "Failed to download document."
      );
    }

    // Convert downloaded file into a File object
    const documentFile = new File(
      [fileBlob],
      `practice.${material.file_type}`,
      { type: fileBlob.type }
    );

    // Send document to Gemini API
    const formData = new FormData();
    formData.append("file", documentFile);

    const response = await fetch("/api/generate-questions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
    });

    const responseText = await response.text();

let result;

try {
  result = JSON.parse(responseText);
} catch {
  throw new Error(
    `API returned an invalid response: ${responseText || "Empty response"}`
  );
}

    if (!response.ok) {
      throw new Error(result.error || "AI generation failed.");
    }

    setAiResult(result);
    setMessage("Gemini successfully analyzed your document!");

  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Something went wrong."
    );
  } finally {
    setGenerating(false);
  }
}

async function generateNewPractice() {
  try {
    setGenerating(true);
    setMessage("");
    setAiResult(null);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw new Error("Please log in first.");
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
      throw new Error(result.error || "Failed to generate practice.");
    }

    setAiResult(result);
    setMessage("New Reading Practice generated successfully!");
  } catch (error) {
    setMessage(
      error instanceof Error ? error.message : "Something went wrong."
    );
  } finally {
    setGenerating(false);
  }
}


  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F8FC]">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#29465B]">
            Access Denied
          </h1>
          <p className="mt-2 text-[#71899B]">
            You do not have permission to access this page.
          </p>
          <a href="/dashboard" className="mt-4 inline-block text-[#527FA0]">
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F8FC] px-6 py-16 text-[#29465B]">
      <div className="mx-auto max-w-2xl">
        <a href="/dashboard" className="text-sm text-[#527FA0]">
          ← Back to Dashboard
        </a>

        <h1 className="mt-8 text-3xl font-bold">
          Practice Question Bank
        </h1>


<div className="mb-8 rounded-2xl border border-[#DCE8F0] bg-white p-6 shadow-sm">
  <div className="mb-5">
    <h2 className="text-xl font-bold text-[#294B65]">
      ✨ AI Reading Generator
    </h2>
    <p className="mt-1 text-sm text-[#71899B]">
      Generate original IELTS Reading practice instantly.
    </p>
  </div>

  <div className="grid gap-4 md:grid-cols-3">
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
    onClick={generateNewPractice}
    disabled={generating}
    className="mt-6 w-full rounded-xl bg-[#527FA0] px-5 py-3 font-semibold text-white transition hover:bg-[#416B89] disabled:opacity-50"
  >
    {generating
      ? "Generating Reading Practice..."
      : "✨ Generate New Practice"}
  </button>

  {message && (
    <p className="mt-3 text-sm text-[#527FA0]">
      {message}
    </p>
  )}
</div>


        <p className="mt-2 text-[#71899B]">
          Upload your IELTS practice materials.
        </p>
        
        <div className="mt-8 rounded-2xl border border-[#DCE8F0] bg-white p-8 shadow-sm">
  <div className="flex items-center justify-between">
    <h2 className="text-xl font-bold">
      Your Uploaded Materials
    </h2>
    <div className="mt-6">
  <button
    onClick={generateWithAI}
    disabled={!selectedMaterial || generating}
    className="w-full rounded-xl bg-[#527FA0] px-5 py-4 font-semibold text-white transition hover:bg-[#416D8C] disabled:opacity-50"
  >
    {generating
      ? "Gemini is analyzing..."
      : "✨ Generate Questions with AI"}
  </button>
</div>

    <button
      onClick={loadMaterials}
      className="text-sm text-[#527FA0]"
    >
      ↻ Refresh
    </button>
  </div>

  {loadingMaterials ? (
    <p className="mt-5 text-sm text-[#71899B]">
      Loading documents...
    </p>
  ) : materials.length === 0 ? (
    <p className="mt-5 text-sm text-[#71899B]">
      No uploaded documents yet.
    </p>
  ) : (
    <div className="mt-5 space-y-3">
      {materials.map((material) => (
        <div
          key={material.id}
          className="rounded-xl border border-[#DCE8F0] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">
                {material.title}
              </h3>

              <p className="mt-1 text-sm text-[#71899B]">
                {material.skill} · {material.file_type?.toUpperCase() || "AI GENERATED"}
              </p>

              <p className="mt-1 text-xs text-[#8299A9]">
                Status: {material.status}
              </p>
            </div>

            <button
              onClick={() =>
                setSelectedMaterial(material.id)
              }
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                selectedMaterial === material.id
                  ? "bg-[#527FA0] text-white"
                  : "border border-[#527FA0] text-[#527FA0]"
              }`}
            >
              {selectedMaterial === material.id
                ? "Selected ✓"
                : "Select"}
            </button>
          </div>
        </div>
      ))}
    </div>
  )}
</div>
        <div className="mt-8 rounded-2xl border border-[#DCE8F0] bg-white p-8 shadow-sm">
          <label className="block text-sm font-semibold">
            Document Title
          </label>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. IELTS Reading Practice Test 01"
            className="mt-2 w-full rounded-xl border border-[#DCE8F0] p-3 outline-none focus:border-[#527FA0]"
          />

          <label className="mt-6 block text-sm font-semibold">
            IELTS Skill
          </label>

          <select
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#DCE8F0] bg-white p-3"
          >
            <option>Reading</option>
            <option>Listening</option>
            <option>Writing</option>
            <option>Speaking</option>
          </select>

          <label className="mt-6 block text-sm font-semibold">
            Upload Document
          </label>

          <input
            type="file"
            accept=".pdf,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-2 w-full rounded-xl border border-dashed border-[#A9C2D5] p-4 text-sm"
          />

          <p className="mt-2 text-xs text-[#8299A9]">
            PDF or Word (.docx), maximum 20 MB.
          </p>

          {file && (
            <p className="mt-3 text-sm text-[#527FA0]">
              Selected: {file.name}
            </p>
          )}

          <button
            onClick={uploadPractice}
            disabled={loading}
            className="mt-8 w-full rounded-xl bg-[#527FA0] px-5 py-3 font-semibold text-white transition hover:bg-[#416D8C] disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload Practice Material"}
          </button>

          <button
  onClick={generateWithAI}
  disabled={generating || !file}
  className="mt-3 w-full rounded-xl border border-[#527FA0] px-5 py-3 font-semibold text-[#527FA0] transition hover:bg-[#527FA0]/10 disabled:opacity-50"
>
  {generating ? "Gemini is analyzing..." : "✨ Generate Questions with AI"}
</button>

          {message && (
            <p className="mt-4 text-center text-sm">
              {message}
            </p>
          )}

        
{aiResult && (
  <div className="mt-8 rounded-xl bg-[#F3F8FC] p-5">
    <h2 className="text-lg font-bold">
      AI Generated Reading Practice
    </h2>

    <p className="mt-2 text-sm text-[#71899B]">
      {aiResult.questions?.length || 0} questions detected
    </p>

    {/* READING PASSAGE */}
    <div className="mt-5 rounded-xl border border-[#DCE8F0] bg-white p-5">
      <h3 className="text-lg font-bold text-[#294B65]">
        {aiResult.passage_title || "Reading Passage"}
      </h3>

      {aiResult.passage_text ? (
        <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#40596B]">
          {aiResult.passage_text}
        </div>
      ) : (
        <p className="mt-3 text-sm text-red-500">
          Reading passage was not extracted. Please check the AI response.
        </p>
      )}
    </div>

    {/* QUESTIONS */}
    <h3 className="mt-7 text-lg font-bold text-[#294B65]">
      Questions
    </h3>

    {aiResult.questions?.map((q: any, index: number) => (
      <div
        key={index}
        className="mt-4 rounded-xl border border-[#DCE8F0] bg-white p-4"
      >
        <p className="font-semibold">
          {index + 1}. {q.question_text}
        </p>

        {q.options?.map((option: string, i: number) => (
          <p key={i} className="mt-1 text-sm">
            {option}
          </p>
        ))}

        <p className="mt-3 text-sm text-[#527FA0]">
          Answer: {q.answer ?? "Needs review"}
        </p>

        <p className="mt-1 text-sm text-[#71899B]">
          Explanation: {q.explanation}
        </p>

        <p className="mt-2 text-xs">
          Confidence: {q.confidence}
        </p>
      </div>
    ))}
  </div>
)}
        </div>
      </div>
    </main>
  );
}
