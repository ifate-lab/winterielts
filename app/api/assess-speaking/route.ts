
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export const maxDuration = 300;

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

    const formData = await request.formData();

    const audio = formData.get("audio");
    const part = Number(formData.get("part"));
    const questions = formData.get("questions");

    if (
      !(audio instanceof File) ||
      ![1, 2, 3].includes(part) ||
      typeof questions !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid submission" },
        { status: 400 }
      );
    }

    if (audio.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Audio must be smaller than 15 MB." },
        { status: 400 }
      );
    }

    const audioBuffer = Buffer.from(
      await audio.arrayBuffer()
    );

    const base64Audio = audioBuffer.toString("base64");

    const prompt = `
You are an IELTS Speaking examiner.

Assess this candidate's recorded IELTS Speaking Part ${part} response.

QUESTIONS:
${questions}

Evaluate the candidate using the four IELTS Speaking criteria:

1. Fluency and Coherence
2. Lexical Resource
3. Grammatical Range and Accuracy
4. Pronunciation

Give each criterion an estimated band score from 0 to 9.

Pay attention to:
- Speaking fluency, pauses, and repetition.
- Vocabulary range and appropriateness.
- Grammatical accuracy and complexity.
- Pronunciation, clarity, and intelligibility.

Do not invent pronunciation problems if the audio is unclear.
If the audio quality prevents reliable pronunciation assessment,
state this limitation in the feedback.

Return ONLY valid JSON:

{
  "overallBand": 6.5,
  "criteria": [
    {
      "name": "Fluency and Coherence",
      "band": 6.5,
      "feedback": "Specific feedback."
    },
    {
      "name": "Lexical Resource",
      "band": 6.0,
      "feedback": "Specific feedback."
    },
    {
      "name": "Grammatical Range and Accuracy",
      "band": 6.5,
      "feedback": "Specific feedback."
    },
    {
      "name": "Pronunciation",
      "band": 6.0,
      "feedback": "Specific feedback."
    }
  ],
  "transcript": "What the candidate said.",
  "strengths": ["A specific strength."],
  "improvements": ["A specific improvement."],
  "generalFeedback": "Overall feedback."
}

Use actual scores, not the example scores.
Be fair and do not inflate scores.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: audio.type || "audio/webm",
                data: base64Audio,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallBand: { type: Type.NUMBER },
            criteria: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  band: { type: Type.NUMBER },
                  feedback: { type: Type.STRING },
                },
                required: ["name", "band", "feedback"],
              },
            },
            transcript: { type: Type.STRING },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            improvements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            generalFeedback: { type: Type.STRING },
          },
          required: [
            "overallBand",
            "criteria",
            "transcript",
            "strengths",
            "improvements",
            "generalFeedback",
          ],
        },
      },
    });

    const assessment = JSON.parse(response.text || "{}");

    return NextResponse.json({ assessment });

  } catch (error) {
    console.error("Speaking assessment error:", error);

    return NextResponse.json(
      { error: "Failed to assess speaking recording." },
      { status: 500 }
    );
  }
}
