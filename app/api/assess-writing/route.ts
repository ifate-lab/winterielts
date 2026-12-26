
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

    const { taskType, question, essay } = await request.json();

    if (
      !["Task 1", "Task 2"].includes(taskType) ||
      !question ||
      typeof essay !== "string" ||
      essay.trim().length < 20
    ) {
      return NextResponse.json(
        { error: "Please provide a valid question and essay." },
        { status: 400 }
      );
    }

    const prompt = `
You are an experienced IELTS Academic Writing examiner.

Assess the following ${taskType} essay using the official IELTS Academic Writing assessment criteria.

QUESTION:
${question}

CANDIDATE'S ESSAY:
${essay}

Evaluate these four criteria:
1. Task Achievement (Task 1) or Task Response (Task 2)
2. Coherence and Cohesion
3. Lexical Resource
4. Grammatical Range and Accuracy

Give each criterion an estimated band score from 0 to 9.
Give an overall estimated band score using IELTS scoring conventions.

Be fair and realistic. Do not inflate scores.
Consider whether the essay addresses the question, develops ideas,
uses appropriate vocabulary, and demonstrates grammatical accuracy.

Return ONLY valid JSON in this exact structure:

{
  "overallBand": 6.5,
  "criteria": [
    {
      "name": "Task Achievement or Task Response",
      "band": 6.0,
      "feedback": "Specific feedback about this criterion."
    },
    {
      "name": "Coherence and Cohesion",
      "band": 6.5,
      "feedback": "Specific feedback about this criterion."
    },
    {
      "name": "Lexical Resource",
      "band": 6.0,
      "feedback": "Specific feedback about this criterion."
    },
    {
      "name": "Grammatical Range and Accuracy",
      "band": 7.0,
      "feedback": "Specific feedback about this criterion."
    }
  ],
  "strengths": [
    "A specific strength."
  ],
  "improvements": [
    "A specific area that needs improvement."
  ],
  "generalFeedback": "A concise overall assessment."
}

Use actual scores based on the essay, not the example scores.
Do not invent information that is not present in the essay.
`;

    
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
        { error: "Failed to assess your essay." },
        { status: 500 }
      );
    }

    const result = await response.json();

    const aiText =
      result.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiText) {
      throw new Error("Empty AI response");
    }

    const cleanedText = aiText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const assessment = JSON.parse(cleanedText);

    return NextResponse.json({ assessment });
  } catch (error) {
    console.error("Writing assessment error:", error);

    return NextResponse.json(
      { error: "Something went wrong while assessing your essay." },
      { status: 500 }
    );
  }
}
