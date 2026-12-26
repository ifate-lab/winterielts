
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  try {
    // Check login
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

    // Server-side database access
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

    // Get a published Reading passage
    const { data: material, error: materialError } =
      await adminSupabase
        .from("practice_materials")
        .select("id, title, extracted_text")
        .eq("skill", "Reading")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (materialError) {
      throw materialError;
    }

    if (!material) {
      return NextResponse.json(
        { error: "No Reading practice is available yet." },
        { status: 404 }
      );
    }

    // Get questions without answer keys
    const { data: questions, error: questionError } =
      await adminSupabase
        .from("practice_questions")
        .select(
          "id, question_type, question_text, options, question_order"
        )
        .eq("material_id", material.id)
        .order("question_order", { ascending: true });

    if (questionError) {
      throw questionError;
    }

    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { error: "This passage has no questions yet." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      material,
      questions,
    });
  } catch (error) {
    console.error("Reading practice error:", error);

    return NextResponse.json(
      { error: "Failed to load Reading practice." },
      { status: 500 }
    );
  }
}
