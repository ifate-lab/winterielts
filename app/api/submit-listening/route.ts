
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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

    // 2. Secure database client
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

    // 3. Read submitted answers
    const body = await request.json();

    const materialId = Number(body.materialId);
    const answers = body.answers;

    if (
      !Number.isSafeInteger(materialId) ||
      materialId <= 0 ||
      !Array.isArray(answers)
    ) {
      return NextResponse.json(
        { error: "Invalid submission data." },
        { status: 400 }
      );
    }

    // 4. Verify published Listening material
    const { data: material, error: materialError } =
      await adminSupabase
        .from("practice_materials")
        .select("id")
        .eq("id", materialId)
        .eq("skill", "Listening")
        .eq("status", "published")
        .maybeSingle();

    if (materialError) {
      throw new Error(materialError.message);
    }

    if (!material) {
      return NextResponse.json(
        { error: "Listening practice not found." },
        { status: 404 }
      );
    }

    // 5. Get questions
    const { data: questions, error: questionError } =
      await adminSupabase
        .from("practice_questions")
        .select("id, question_text, question_type, question_order")
        .eq("material_id", materialId)
        .order("question_order", { ascending: true });

    if (questionError || !questions?.length) {
      throw new Error(
        questionError?.message || "Questions not found."
      );
    }

    // 6. Get answer keys
    const questionIds = questions.map((q) => q.id);

    const { data: answerKeys, error: keyError } =
      await adminSupabase
        .from("practice_answer_keys")
        .select("question_id, answer, explanation")
        .in("question_id", questionIds);

    if (keyError) {
      throw new Error(keyError.message);
    }

    const keyMap = new Map(
      (answerKeys || []).map((key) => [
        key.question_id,
        key,
      ])
    );

    // 7. Normalize answers
    const normalize = (value: unknown) =>
      String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

    const submittedMap = new Map<number, string>();

    for (const item of answers) {
      if (
        item &&
        Number.isSafeInteger(Number(item.questionId)) &&
        typeof item.answer === "string"
      ) {
        submittedMap.set(
          Number(item.questionId),
          item.answer
        );
      }
    }

    // 8. Grade answers
    let score = 0;

    const review = questions.map((question) => {
      const key = keyMap.get(question.id);

      if (!key) {
        throw new Error(
          `Answer key missing for question ${question.question_order}.`
        );
      }

      const studentAnswer =
        submittedMap.get(question.id) || "";

      const correctAnswer = String(key.answer ?? "");

      const isCorrect =
        normalize(studentAnswer) === normalize(correctAnswer);

      if (isCorrect) score++;

      return {
        question_id: question.id,
        question_text: question.question_text,
        student_answer: studentAnswer,
        correct_answer: correctAnswer,
        is_correct: isCorrect,
        explanation: key.explanation || "",
      };
    });

    const total = questions.length;

    return NextResponse.json({
      success: true,
      score,
      total,
      percentage: Math.round((score / total) * 100),
      review,
    });

  } catch (error) {
    console.error("Listening submission error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to submit listening answers.",
      },
      { status: 500 }
    );
  }
}
