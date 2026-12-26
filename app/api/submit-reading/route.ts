
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function isCorrect(userAnswer: string, correctAnswer: unknown): boolean {
  if (Array.isArray(correctAnswer)) {
    return correctAnswer.some(
      (answer) => normalize(answer) === normalize(userAnswer)
    );
  }

  return normalize(userAnswer) === normalize(correctAnswer);
}

export async function POST(request: NextRequest) {
  try {
    // Verify user session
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
        { error: "Invalid session." },
        { status: 401 }
      );
    }

    // Secure database access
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

    const body = await request.json();

    const materialId = Number(body.material_id);
    const answers = body.answers;

    if (
      !Number.isSafeInteger(materialId) ||
      materialId <= 0 ||
      !answers ||
      typeof answers !== "object" ||
      Array.isArray(answers)
    ) {
      return NextResponse.json(
        { error: "Invalid submission data." },
        { status: 400 }
      );
    }

    // Verify that the passage is published
    const { data: material, error: materialError } =
      await adminSupabase
        .from("practice_materials")
        .select("id")
        .eq("id", materialId)
        .eq("skill", "Reading")
        .eq("status", "published")
        .maybeSingle();

    if (materialError) throw materialError;

    if (!material) {
      return NextResponse.json(
        { error: "Reading practice not found." },
        { status: 404 }
      );
    }

    // Get questions belonging to this passage
    const { data: questions, error: questionError } =
      await adminSupabase
        .from("practice_questions")
        .select("id, question_text, options, question_order")
        .eq("material_id", materialId)
        .order("question_order", { ascending: true });

    if (questionError) throw questionError;

    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { error: "No questions found." },
        { status: 404 }
      );
    }

    const questionIds = questions.map((q) => q.id);

    // Retrieve answer keys only on the server
    const { data: answerKeys, error: keyError } =
      await adminSupabase
        .from("practice_answer_keys")
        .select("question_id, answer, explanation")
        .in("question_id", questionIds);

    if (keyError) throw keyError;

    const keyMap = new Map(
      (answerKeys || []).map((key) => [
        key.question_id,
        key,
      ])
    );

    const results = questions.map((question) => {
      const key = keyMap.get(question.id);

      if (!key) {
        throw new Error(
          `Answer key missing for question ${question.id}.`
        );
      }

      const userAnswer = String(
        answers[String(question.id)] ?? ""
      ).trim();

      const correctAnswer = key.answer;

let acceptedAnswers = [correctAnswer];

if (
  typeof correctAnswer === "string" &&
  Array.isArray(question.options)
) {
  const optionIndex = question.options.findIndex(
    (option: string) =>
      normalize(option) === normalize(correctAnswer)
  );

  if (optionIndex !== -1) {
    acceptedAnswers.push(
      String.fromCharCode(65 + optionIndex)
    );
  }
}

      return {
        question_id: question.id,
        question_order: question.question_order,
        question_text: question.question_text,
        user_answer: userAnswer,
        correct_answer: correctAnswer,
        explanation: key.explanation || "",
        is_correct: isCorrect(userAnswer, acceptedAnswers),
      };
    });

    const score = results.filter(
      (result) => result.is_correct
    ).length;

    return NextResponse.json({
      success: true,
      score,
      total: results.length,
      percentage: Math.round(
        (score / results.length) * 100
      ),
      results,
    });
  } catch (error) {
    console.error("Reading grading error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to grade Reading practice.",
      },
      { status: 500 }
    );
  }
}
