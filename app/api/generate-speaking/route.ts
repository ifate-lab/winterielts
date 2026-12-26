
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("Authorization")
      ?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: { user }, error } =
      await supabase.auth.getUser(token);

    if (error || !user) {
      return NextResponse.json(
        { error: "Invalid session" },
        { status: 401 }
      );
    }

    const { part, topic } = await request.json();

    if (![1, 2, 3].includes(part)) {
      return NextResponse.json(
        { error: "Invalid speaking part" },
        { status: 400 }
      );
    }

    const instructions = {
      1: `Generate 5 IELTS Speaking Part 1 questions.
Use short, familiar interview topics.
Questions should be personal and conversational.
Topic: ${topic}`,

      2: `Generate ONE authentic IELTS Speaking Part 2 cue card.
Include a topic and exactly four bullet points describing what the candidate should talk about.
The topic should allow a 1-2 minute response.
Topic: ${topic}`,

      3: `Generate 5 IELTS Speaking Part 3 discussion questions.
Questions should be analytical, abstract, and encourage extended answers.
Connect them to the topic: ${topic}`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: instructions[part as 1 | 2 | 3],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["title", "questions"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");

    if (!result.title || !Array.isArray(result.questions) || !result.questions.length) {
      throw new Error("Invalid AI response");
    }

    return NextResponse.json({
      title: result.title,
      questions: result.questions,
    });

  } catch (error) {
    console.error("Speaking generation error:", error);

    return NextResponse.json(
      { error: "Failed to generate speaking questions." },
      { status: 500 }
    );
  }
}
