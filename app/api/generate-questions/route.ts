
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { createClient } from "@supabase/supabase-js";



export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication
    const token = request.headers.get("authorization")
      ?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: { Authorization: `Bearer ${token}` },
        },
      }
    );

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid session." },
        { status: 401 }
      );
    }

    const { data: admin } = await supabase
      .from("practice_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    // Read uploaded document
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a document." },
        { status: 400 }
      );
    }

    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Maximum file size is 20 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const extension = file.name.split(".").pop()?.toLowerCase();

    let extractedText = "";

    if (extension === "pdf") {
  const parser = new PDFParse({
    data: new Uint8Array(buffer),
  });

  try {
    const result = await parser.getText();
    extractedText = result.text;
  } finally {
    await parser.destroy();
  }
} else if (extension === "docx") {
  const result = await mammoth.extractRawText({ buffer });
  extractedText = result.value;
} else {
  return NextResponse.json(
    { error: "Only PDF and DOCX are supported." },
    { status: 400 }
  );
}

    if (!extractedText.trim()) {
      return NextResponse.json(
        { error: "No readable text found in this document." },
        { status: 400 }
      );
    }

    // Generate questions and answer keys with Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `

You are an expert IELTS Academic Reading examination designer and content analyst.

Analyze the provided document and extract the complete IELTS Reading passage and its existing questions.

IMPORTANT RULES:

PASSAGE:
- Extract the complete original reading passage.
- Preserve the original wording, paragraph order, and meaning.
- Do not summarize, paraphrase, shorten, or rewrite the passage.
- Include the passage title if available.
- Do not include question instructions or answer options as part of the passage.
- If no reading passage exists, use null.

QUESTIONS:
- Extract all existing questions from the document.
- Do not invent questions.
- Preserve the original question meaning and wording.
- Preserve question order.
- Extract all answer options when available.
- Do not invent answer options.
- Generate answers only when supported by the document or an explicit answer key.
- If an answer cannot be determined reliably, use null.
- Include an explanation for each answer.
- Distinguish confirmed answer keys from uncertain answers.

Return ONLY valid JSON in this exact structure:

{
  "passage_title": "Original passage title",
  "passage_text": "Complete original reading passage, including all paragraphs.",
  "questions": [
    {
      "question_type": "multiple_choice",
      "question_text": "Question text",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "answer": "A",
      "explanation": "Explanation based on the passage or answer key.",
      "confidence": "high"
    }
  ]
}

ADDITIONAL RULES:
- Use null for passage_title if no title exists.
- Use null for passage_text if no reading passage exists.
- Use null for options when the question has no options.
- Use null for answer when it cannot be determined reliably.
- Confidence must be high, medium, or low.
- Do not add markdown formatting or any text outside the JSON.

DOCUMENT:
${extractedText.slice(0, 40000)}

      `,
      config: {
        responseMimeType: "application/json",
      },
    });

    const result = response.text;

    if (!result) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsed = JSON.parse(result);

    return NextResponse.json({
      success: true,
      extractedCharacters: extractedText.length,
      ...parsed,
    });

  } catch (error) {
    console.error("Question generation error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to process document.",
      },
      { status: 500 }
    );
  }
}
