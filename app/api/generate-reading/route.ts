
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
  httpOptions: {
    retryOptions: {
      attempts: 4,
      initialDelay: 2,
      maxDelay: 30,
      expBase: 2,
      httpStatusCodes: [408, 429, 500, 502, 503, 504],
    },
  },
});

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid user session." },
        { status: 401 }
      );
    }

    // 2. Create secure server-side database client
    const adminSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // 3. Read settings
    const body = await request.json();

    const topic =
      typeof body.topic === "string"
        ? body.topic.trim().slice(0, 100)
        : "General Academic";

    const difficulty = ["5", "6", "7", "8"].includes(
      String(body.difficulty)
    )
      ? String(body.difficulty)
      : "6";

    const questionCount = Math.min(
      13,
      Math.max(5, Number(body.questionCount) || 10)
    );

    // 4. Generate practice using Gemini
    console.time("GEMINI GENERATION");
    const response = await ai.models.generateContent({
    
      model: "gemini-3.5-flash-lite",
      contents: `
You are an expert IELTS Academic Reading test designer.

Create ONE original IELTS Academic Reading practice.

SETTINGS:
- Topic: ${topic}
- Difficulty: Band ${difficulty}
- Exactly ${questionCount} questions.

PASSAGE:
- Approximately 650-800 words.
- Academic English.
- Include a title and paragraphs.
- All answers must be supported by the passage.

QUESTION TYPES:
- multiple_choice
- true_false_not_given
- sentence_completion
- short_answer

For multiple_choice, provide four options.
For other question types, use null for options.

Every question must have:
- question_type
- question_text
- options
- answer
- explanation
- confidence

Return ONLY valid JSON:

{
  "passage_title": "Title",
  "passage_text": "Complete passage",
  "questions": [
    {
      "question_type": "multiple_choice",
      "question_text": "Question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "A",
      "explanation": "Explanation",
      "confidence": "high"
    }
  ]
}

Return exactly ${questionCount} questions.
Do not include markdown.
      `,
      config: {
  responseMimeType: "application/json",
  responseSchema: {
    type: Type.OBJECT,
    properties: {
      passage_title: {
        type: Type.STRING,
      },
      passage_text: {
        type: Type.STRING,
      },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question_type: {
              type: Type.STRING,
              enum: [
                "multiple_choice",
                "true_false_not_given",
                "sentence_completion",
                "short_answer",
              ],
            },
            question_text: {
              type: Type.STRING,
            },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              nullable: true,
            },
            answer: {
              type: Type.STRING,
            },
            explanation: {
              type: Type.STRING,
            },
            confidence: {
              type: Type.STRING,
              enum: ["high", "medium", "low"],
            },
          },
          required: [
            "question_type",
            "question_text",
            "options",
            "answer",
            "explanation",
            "confidence",
          ],
        },
      },
    },
    required: [
      "passage_title",
      "passage_text",
      "questions",
    ],
  },
},
    });
    console.timeEnd("GEMINI GENERATION");

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsed = JSON.parse(response.text);

if (
  !parsed.passage_title ||
  !parsed.passage_text ||
  !Array.isArray(parsed.questions) ||
  parsed.questions.length !== questionCount
) {
  throw new Error("Gemini returned an invalid practice structure.");
}

    // 5. Save passage as a draft
    console.time("DATABASE SAVING");
    const { data: material, error: materialError } =
      await adminSupabase
        .from("practice_materials")
        .insert({
          uploaded_by: user.id,
          title: parsed.passage_title,
          skill: "Reading",
          extracted_text: parsed.passage_text,
          status: "published",
        })
        .select("id")
        .single();

    if (materialError || !material) {
      throw new Error(
        materialError?.message || "Failed to save passage."
      );
    }

    // 6. Save questions and answer keys separately
    const safeQuestions = [];

    for (let i = 0; i < parsed.questions.length; i++) {
      const q = parsed.questions[i];

      if (
        !q.question_text ||
        !q.answer ||
        !q.question_type
      ) {
        throw new Error(`Question ${i + 1} is incomplete.`);
      }

      const options =
        q.question_type === "true_false_not_given"
          ? ["TRUE", "FALSE", "NOT GIVEN"]
          : Array.isArray(q.options)
            ? q.options
            : [];

      const { data: savedQuestion, error: questionError } =
        await adminSupabase
          .from("practice_questions")
          .insert({
            material_id: material.id,
            question_type: q.question_type,
            question_text: q.question_text,
            options,
            question_order: i + 1,
          })
          .select("id")
          .single();

      if (questionError || !savedQuestion) {
        throw new Error(
          questionError?.message || "Failed to save question."
        );
      }

      const { error: keyError } = await adminSupabase
        .from("practice_answer_keys")
        .insert({
          question_id: savedQuestion.id,
          answer: q.answer,
          explanation: q.explanation || "",
        });

      if (keyError) {
        throw new Error(keyError.message);
      }

      // Only safe question data goes to the browser
      safeQuestions.push({
        id: savedQuestion.id,
        question_type: q.question_type,
        question_text: q.question_text,
        options,
      });
    }

    // 7. Return safe data only
    console.timeEnd("DATABASE SAVING");
    return NextResponse.json({
      success: true,
      material_id: material.id,
      passage_title: parsed.passage_title,
      passage_text: parsed.passage_text,
      topic,
      difficulty: `Band ${difficulty}`,
      questions: safeQuestions,
    });

  } catch (error) {
    console.error("Reading generation error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate reading practice.",
      },
      { status: 500 }
    );
  }
}

