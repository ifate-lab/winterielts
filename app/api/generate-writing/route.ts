
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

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

    const { taskType, topic } = await request.json();

    if (!["Task 1", "Task 2"].includes(taskType)) {
      return NextResponse.json(
        { error: "Invalid task type" },
        { status: 400 }
      );
    }

    
const prompt =
  taskType === "Task 1"
    ? `Create an original IELTS Academic Writing Task 1 question.

TOPIC: ${topic}

Create realistic visual data related to the selected topic.

Return a JSON object with these fields:
- question: IELTS instructions and a short description of the visual.
- chartType: one of "bar", "line", "pie", or "table".
- chartTitle: a short title.
- data: an array of objects containing category and values.

For bar and line charts, each data object must contain:
- category: category label
- value2010: number
- value2023: number

For pie charts, each data object must contain:
- category: category label
- value: number

For tables, each data object must contain category and relevant numerical values.

Requirements:
- Use realistic IELTS-style data.
- Make the visual relevant to the selected topic.
- Ensure all numerical values are consistent.
- Use clear category labels.
- Do not provide a sample answer.

Return ONLY valid JSON.`

    : `Create one original IELTS Academic Writing Task 2 question.

TOPIC: ${topic}

Requirements:
- Create an authentic IELTS Academic essay question.
- The question must clearly relate to the selected topic.
- Use a realistic issue, argument, or point of view.
- Include an appropriate IELTS instruction such as discuss both views, agree or disagree, or discuss advantages and disadvantages.
- Do not provide a sample answer.

Return only the question text.`;


    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini error:", errorData);

      return NextResponse.json(
        { error: "Failed to generate writing question" },
        { status: 500 }
      );
    }

    const result = await response.json();

    
const aiText =
  result.candidates?.[0]?.content?.parts?.[0]?.text;

if (!aiText) {
  throw new Error("Empty AI response");
}

if (taskType === "Task 1") {
  const cleanedText = aiText
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  const parsed = JSON.parse(cleanedText);

  if (
    !parsed.question ||
    !["bar", "line", "pie", "table"].includes(parsed.chartType) ||
    !Array.isArray(parsed.data) ||
    parsed.data.length === 0
  ) {
    throw new Error("Invalid chart data");
  }

  return NextResponse.json({
    question: parsed.question,
    chartType: parsed.chartType,
    chartTitle: parsed.chartTitle,
    data: parsed.data,
  });
}

return NextResponse.json({
  question: aiText,
});

  } catch (error) {
    console.error("Writing generation error:", error);

    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
