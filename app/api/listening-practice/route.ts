
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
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

    // 3. Get latest published Listening material
    const { data: material, error: materialError } =
      await adminSupabase
        .from("practice_materials")
        .select("id, title, audio_path, extracted_text")
        .eq("skill", "Listening")
        .eq("status", "published")
        .not("audio_path", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (materialError) {
      throw new Error(materialError.message);
    }

    if (!material) {
      return NextResponse.json(
        { error: "No listening practice available yet." },
        { status: 404 }
      );
    }

    // 4. Create signed audio URL
    const { data: signedAudio, error: audioError } =
      await adminSupabase.storage
        .from("listening-audio")
        .createSignedUrl(material.audio_path, 3600);

    if (audioError || !signedAudio) {
      throw new Error(
        audioError?.message || "Failed to access listening audio."
      );
    }

    // 5. Get questions
    const { data: questions, error: questionError } =
      await adminSupabase
        .from("practice_questions")
        .select("id, question_type, question_text, options, question_order")
        .eq("material_id", material.id)
        .order("question_order", { ascending: true });

    if (questionError) {
      throw new Error(questionError.message);
    }

    // 6. Return safe data only
    return NextResponse.json({
      success: true,
      material_id: material.id,
      title: material.title,
      audio_url: signedAudio.signedUrl,
      exercise_text: material.extracted_text,
      questions: questions || [],
    });

  } catch (error) {
    console.error("Listening practice error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load listening practice.",
      },
      { status: 500 }
    );
  }
}
