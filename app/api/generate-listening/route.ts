import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export const maxDuration = 300;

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

// Convert raw PCM audio into a playable WAV file.
function pcmToWav(
  pcmData: Buffer,
  sampleRate: number
): Buffer {
  const header = Buffer.alloc(44);

  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmData.length, 40);

  return Buffer.concat([header, pcmData]);
}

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

    // 2. Secure server-side database client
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

     
const allowedQuestionTypes = [
  "multiple_choice",
  "note_completion",
  "form_completion",
  "summary_completion",
  "sentence_completion",
  "spelling",
  "short_answer",
];

const questionType = allowedQuestionTypes.includes(body.questionType)
  ? body.questionType
  : "multiple_choice";

const questionTypeInstructions: Record<string, string> = {
  multiple_choice: "Create multiple-choice questions with exactly four options (A, B, C, D).",
  note_completion: `
Create an authentic IELTS Listening Note Completion exercise.

FORMAT REQUIREMENTS:
- Create structured notes with a clear main heading.
- Organize information using headings and subheadings.
- Use bullet points and short phrases, NOT continuous paragraphs.
- Include numbered gaps for missing information.
- Gaps should test specific details such as names, dates, locations, numbers, processes, or keywords.
- Every question must correspond to one numbered gap.
- Keep the notes concise and well-organized.
- Do not create a summary paragraph.
- The listening script must contain all the information needed to complete the notes.
`,
  form_completion: "Create form completion questions involving details such as names, dates, addresses, or numbers.",
  summary_completion: `
Create an authentic IELTS Listening Summary Completion exercise.

FORMAT REQUIREMENTS:
- Create ONE coherent summary paragraph about the listening topic.
- Use complete, connected sentences.
- Insert numbered gaps naturally within the paragraph.
- Each gap must represent one missing word or short phrase.
- The paragraph must summarize the main ideas, explanations, or processes from the audio.
- Do NOT use bullet points, headings, tables, or note-style formatting.
- Every question must correspond to one numbered gap.
- The listening script must contain all the information needed to complete the summary.
`,
  sentence_completion: "Create sentence completion questions with one or more missing words in each sentence.",
  spelling: `
Create an IELTS Listening spelling practice.

IMPORTANT SPEAKER INSTRUCTIONS:
- The speaker MUST explicitly spell out names, places, street names, surnames, or other words letter by letter.
- The speaker must pronounce each individual letter separately.
- Use natural conversational dialogue, such as someone asking how to spell a name or confirming a booking.
- Example: "Could you spell your surname for me?"
  "Certainly. It's M-A-C-K-E-N-Z-I-E."
- Include realistic spelling interactions throughout the audio.
- Do NOT simply pronounce the complete word without spelling it.
- Do NOT make questions where students only guess the spelling from context.

QUESTION INSTRUCTIONS:
- Each question asks the student to write the complete correctly spelled word.
- Answers must match the exact spelling.
- Use a mixture of names, addresses, places, and surnames.
- Avoid multiple-choice questions.
`,
  short_answer: "Create short-answer questions requiring concise factual answers.",
};


    // 4. Generate listening script and questions
    console.time("LISTENING TEXT GENERATION");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are an expert IELTS Academic Listening test designer.

Create ONE original IELTS Listening practice.

SETTINGS:
- Topic: ${topic}
- Difficulty: Band ${difficulty}
- Exactly ${questionCount} questions.

LISTENING SCRIPT:
- Create a natural spoken academic English listening script.
- Approximately 450-600 words.
- Use ONE speaker giving a university talk or informative academic presentation.
- Make it sound natural when spoken aloud.
- Include relevant details, examples, names, dates, numbers, and explanations.
- Do not include stage directions or speaker labels.
- All answers must be explicitly supported by the script.
- Do not make the answers too obvious by repeating the question wording.

EXERCISE TEXT:
- Create the complete visual exercise in the exercise_text field.
- For note_completion: use a main heading, subheadings, and bullet points with numbered blanks such as [1], [2], [3].
- For summary_completion: write one coherent paragraph with numbered blanks such as [1], [2], [3] naturally inserted.
- Do not include answers in exercise_text.
- Every numbered blank must correspond to one question.
QUESTIONS:
- Generate ONLY this question type: ${questionType}
- Question type instructions: ${questionTypeInstructions[questionType]}
- All ${questionCount} questions must use the same question type.
- Do not mix different question types.
- For multiple_choice, provide exactly four options (A, B, C, D).
- For all other question types, use null for options.
- Make each question follow authentic IELTS Listening conventions.


Every question must have:
- question_type
- question_text
- options
- answer
- explanation
- confidence

ANSWER RULES:
- Answers must be exact words or phrases from the listening script whenever possible.
- For multiple_choice, answer using A, B, C, or D.
- Keep completion answers concise.
- Do not create questions that require outside knowledge.

Return ONLY valid JSON:

{
  "listening_title": "Title",
  "listening_script": "Complete spoken script",
  "questions": [
    {
      "question_type": "multiple_choice",
      "question_text": "Question",
      "options": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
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
            listening_title: {
              type: Type.STRING,
            },
            listening_script: {
              type: Type.STRING,
            },
            exercise_text: {
               type: Type.STRING,},
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question_type: {
                    type: Type.STRING,
                    enum: [questionType],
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
            "listening_title",
            "listening_script",
            "exercise_text",
            "questions",
          ],
        },
      },
    });

    console.timeEnd("LISTENING TEXT GENERATION");

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsed = JSON.parse(response.text);

    if (
      !parsed.listening_title ||
      !parsed.listening_script ||
      !parsed.exercise_text ||
      !Array.isArray(parsed.questions) ||
      parsed.questions.length !== questionCount ||
      parsed.questions.some(
    (q: { question_type: string }) =>
      q.question_type !== questionType
  )
 ) {
  throw new Error(
    "Gemini returned an invalid listening practice structure."
  );
}

    // 5. Generate audio using Gemini TTS
    console.time("LISTENING AUDIO GENERATION");

    
const audioResponse = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent?key=${process.env.GEMINI_API_KEY}`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `
Read the following IELTS listening script naturally and clearly.
Use a consistent English-speaking voice and a moderate speaking pace.

${parsed.listening_script}
              `,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Charon",
            },
          },
        },
      },
    }),
  }
);

if (!audioResponse.ok) {
  const errorData = await audioResponse.text();
  throw new Error(`TTS API error: ${errorData}`);
}

const audioData = await audioResponse.json();

const audioPart = audioData.candidates?.[0]?.content?.parts?.find(
  (part: { inlineData?: { data?: string } }) =>
    part.inlineData?.data
);

if (!audioPart?.inlineData?.data) {
  throw new Error("Gemini TTS did not return audio data.");
}

const audioBuffer = Buffer.from(
  audioPart.inlineData.data,
  "base64"
);
const wavBuffer = audioBuffer;


    // 6. Upload audio to private Supabase Storage
    console.time("AUDIO UPLOAD");

    const audioPath = `${user.id}/${crypto.randomUUID()}.wav`;

    const { error: uploadError } = await adminSupabase.storage
      .from("listening-audio")
      .upload(audioPath, wavBuffer, {
        contentType: "audio/wav",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(
        `Failed to upload listening audio: ${uploadError.message}`
      );
    }

    console.timeEnd("AUDIO UPLOAD");

    // 7. Save listening material
    console.time("DATABASE SAVING");

    const { data: material, error: materialError } =
      await adminSupabase
        .from("practice_materials")
        .insert({
          uploaded_by: user.id,
          title: parsed.listening_title,
          skill: "Listening",
          extracted_text: parsed.exercise_script,
          listening_script: parsed.listening_script,
          audio_path: audioPath,
          status: "published",
        })
        .select("id")
        .single();

    if (materialError || !material) {
      throw new Error(
        materialError?.message ||
          "Failed to save listening material."
      );
    }

    // 8. Save questions and answer keys separately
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

      const options = Array.isArray(q.options)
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
          questionError?.message ||
            "Failed to save listening question."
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

    console.timeEnd("DATABASE SAVING");

    // 9. Return safe data only
    return NextResponse.json({
      success: true,
      material_id: material.id,
      listening_title: parsed.listening_title,
      topic,
      difficulty: `Band ${difficulty}`,
      questions: safeQuestions,
    });
  } catch (error) {
    console.error("Listening generation error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate listening practice.",
      },
      { status: 500 }
    );
  }
}