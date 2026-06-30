import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ override: true });

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

// Enable JSON parse with larger limit for handling large text materials
app.use(express.json({ limit: "50mb" }));

// Lazy-initialize client and prevent server crashes if the API key is not yet set
let aiClient: GoogleGenAI | null = null;
let currentKeyCached: string | null = null;

function getGenAI(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  const isPlaceholder = !key || key.trim() === "" || key.includes("YOUR_") || key.includes("PLACEHOLDER") || key.length < 10;
  
  if (isPlaceholder) {
    throw new Error("La clave de API (GEMINI_API_KEY) no está configurada o es demasiado corta. Por favor, asegúrate de ingresar una clave de API de Gemini válida en el panel de Configuración > Secrets de la plataforma.");
  }

  // Recreate client if the key changed or wasn't initialized yet
  if (!aiClient || currentKeyCached !== key) {
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    currentKeyCached = key;
  }
  return aiClient;
}

// Models fallback list to guarantee service when gemini-3.5-flash has high demand (503 / UNAVAILABLE)
const MODELS_FALLBACK_LIST = [
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
];

// Robust helper function to generate content with automatic fallback on 503 or unavailable errors
async function generateContentWithFallback(params: {
  contents: string | any[];
  config?: any;
}) {
  let lastError: any = null;
  for (const model of MODELS_FALLBACK_LIST) {
    try {
      console.log(`[Gemini API] Intentando generar contenido con el modelo: ${model}`);
      const response = await getGenAI().models.generateContent({
        model: model,
        contents: params.contents,
        config: params.config,
      });
      console.log(`[Gemini API] Generación de contenido exitosa con el modelo: ${model}`);
      return response;
    } catch (err: any) {
      lastError = err;
      const errorMsg = err?.message || "";
      const errorStr = typeof err === "object" ? JSON.stringify(err) : String(err);
      
      const isInvalidKey = errorMsg.includes("API key not valid") || 
                           errorMsg.includes("API_KEY_INVALID") ||
                           errorStr.includes("API_KEY_INVALID") ||
                           errorStr.includes("API key not valid");
      if (isInvalidKey) {
        throw new Error("La clave de API (GEMINI_API_KEY) configurada no es válida. Por favor, asegúrate de ingresar una clave de API de Gemini válida en el panel de Configuración > Secrets de la plataforma.");
      }

      const isUnavailable = errorMsg.includes("503") || 
                            errorMsg.includes("demand") || 
                            errorMsg.includes("UNAVAILABLE") ||
                            err?.status === "UNAVAILABLE" ||
                            (typeof err?.code === "number" && err.code === 503) ||
                            err?.status === 503;
      if (isUnavailable) {
        console.warn(`[Gemini API] El modelo ${model} está experimentando alta demanda (503). Probando el siguiente modelo en la lista de respaldo...`);
        continue;
      }
      console.warn(`[Gemini API] Error al usar ${model}, intentando con el de respaldo de todos modos:`, err);
    }
  }
  throw lastError || new Error("No se pudo completar la solicitud con ningún modelo disponible.");
}

// Robust helper function to send chat messages with automatic fallback on 503 or unavailable errors
async function sendChatMessageWithFallback(params: {
  history: any[];
  systemInstruction: string;
  userMessage: string;
}) {
  let lastError: any = null;
  for (const model of MODELS_FALLBACK_LIST) {
    try {
      console.log(`[Gemini API Chat] Intentando chat con el modelo: ${model}`);
      const chat = getGenAI().chats.create({
        model: model,
        history: params.history,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: 0.7,
        },
      });
      const result = await chat.sendMessage({
        message: params.userMessage,
      });
      console.log(`[Gemini API Chat] Chat exitoso con el modelo: ${model}`);
      return result;
    } catch (err: any) {
      lastError = err;
      const errorMsg = err?.message || "";
      const errorStr = typeof err === "object" ? JSON.stringify(err) : String(err);
      
      const isInvalidKey = errorMsg.includes("API key not valid") || 
                           errorMsg.includes("API_KEY_INVALID") ||
                           errorStr.includes("API_KEY_INVALID") ||
                           errorStr.includes("API key not valid");
      if (isInvalidKey) {
        throw new Error("La clave de API (GEMINI_API_KEY) configurada no es válida. Por favor, asegúrate de ingresar una clave de API de Gemini válida en el panel de Configuración > Secrets de la plataforma.");
      }

      const isUnavailable = errorMsg.includes("503") || 
                            errorMsg.includes("demand") || 
                            errorMsg.includes("UNAVAILABLE") ||
                            err?.status === "UNAVAILABLE" ||
                            (typeof err?.code === "number" && err.code === 503) ||
                            err?.status === 503;
      if (isUnavailable) {
        console.warn(`[Gemini API Chat] El modelo ${model} está experimentando alta demanda (503). Probando respaldo...`);
        continue;
      }
      console.warn(`[Gemini API Chat] Error al chatear usando ${model}, intentando con el de respaldo de todos modos:`, err);
    }
  }
  throw lastError || new Error("No se pudo completar la sesión de chat con ningún modelo disponible.");
}

// API: Generate structured course (Syllabus) from study materials
app.post("/api/generate-course", async (req, res) => {
  try {
    const { textMaterial, manualTopic } = req.body;

    if (!textMaterial && !manualTopic) {
      return res.status(400).json({ error: "Debe proveer material de estudio o un tema de estudio." });
    }

    const prompt = `
Actúa como un diseñador instruccional experto y pedagogo. Tu tarea es analizar el material de estudio adjunto y el tema del curso para estructurarlo como un curso de estudio formal, dividido en módulos secuenciales y lógicos.

Tema del curso (si se proporciona): ${manualTopic || "Determinar en base al material"}
Material de estudio:
${textMaterial ? textMaterial.substring(0, 80000) : "No hay material de origen detallado, por favor genera un plan de estudio guiado basado en el tema."}

Genera un plan de estudio estructurado con los siguientes elementos:
1. Un título de curso atractivo y profesional.
2. Una descripción global del curso.
3. Entre 3 y 6 módulos de estudio bien diferenciados. Cada módulo debe tener un ID único (ej: "mod-1"), un título descriptivo de la unidad, una breve descripción, y una lista de entre 3 y 5 subtemas clave que se desarrollarán.

Debes responder estrictamente en formato JSON utilizando el esquema especificado. Toda la respuesta debe estar en Español.
`;

    const response = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "description", "modules"],
          properties: {
            title: {
              type: Type.STRING,
              description: "El título general o nombre comercial de la guía de estudio.",
            },
            description: {
              type: Type.STRING,
              description: "Una sinopsis o descripción pedagógica del curso completo.",
            },
            modules: {
              type: Type.ARRAY,
              description: "La lista ordenada de módulos de aprendizaje.",
              items: {
                type: Type.OBJECT,
                required: ["id", "title", "description", "subtopics"],
                properties: {
                  id: { type: Type.STRING, description: "Identificador único corto para el módulo, ej: 'mod-1'" },
                  title: { type: Type.STRING, description: "Título que define el módulo de estudio." },
                  description: { type: Type.STRING, description: "Explicación del alcance de este módulo." },
                  subtopics: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Breves subtemas o puntos de enfoque para este módulo.",
                  },
                },
              },
            },
          },
        },
      },
    });

    const jsonText = response.text?.trim() || "{}";
    const courseData = JSON.parse(jsonText);
    res.json(courseData);
  } catch (error: any) {
    console.error("Error generating course:", error);
    res.status(500).json({ error: error.message || "Error al generar el curso con Gemini" });
  }
});

// API: Generate detailed content for a specific module
app.post("/api/generate-module-content", async (req, res) => {
  try {
    const { textMaterial, courseTitle, moduleTitle, moduleSubtopics } = req.body;

    const prompt = `
Eres un educador de alto rendimiento. Tu meta es desarrollar el contenido teórico y educativo del siguiente módulo para un curso sobre "${courseTitle}".

Módulo a desarrollar: "${moduleTitle}"
Subtemas a cubrir: ${JSON.stringify(moduleSubtopics)}

Usa como contexto de referencia principal el material del usuario:
${textMaterial ? textMaterial.substring(0, 50000) : "No hay material de origen directo. Por favor, actúa como experto escolar y elabora contenido completo de alta calidad académica."}

Desarrolla el módulo entregando los siguientes tres elementos:
1. "contentMarkdown": Una guía de aprendizaje detallada, bien estructurada, clara, redactada de forma impecable e inspiradora. Utiliza encabezados, listas, negritas, ejemplos lógicos y analogías para facilitar la comprensión. Debe ser un material extenso y completo de lectura sobre estos subtemas en español.
2. "keyConcepts": Un glosario con de 4 a 6 conceptos clave del módulo, cada uno con su término y una definición clara y breve.
3. "flashcards": Una colección de 4 a 6 tarjetas de memoria (flashcards) dinámicas con un frente (pregunta, concepto a resolver o término intrigante) y un reverso (explicación directa, respuesta, regla nemotécnica).

Responde estrictamente en JSON con el esquema definido. Todo el contenido debe estar en Español.
`;

    const response = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["contentMarkdown", "keyConcepts", "flashcards"],
          properties: {
            contentMarkdown: {
              type: Type.STRING,
              description: "Guía pedagógica completa redactada de manera rica y estructurada en formato Markdown.",
            },
            keyConcepts: {
              type: Type.ARRAY,
              description: "Conceptos importantes de este módulo para repaso rápido.",
              items: {
                type: Type.OBJECT,
                required: ["term", "definition"],
                properties: {
                  term: { type: Type.STRING },
                  definition: { type: Type.STRING },
                },
              },
            },
            flashcards: {
              type: Type.ARRAY,
              description: "Tarjetas nemotécnicas para autoevaluación activa.",
              items: {
                type: Type.OBJECT,
                required: ["front", "back"],
                properties: {
                  front: { type: Type.STRING, description: "Enunciado del frente." },
                  back: { type: Type.STRING, description: "Respuesta en el dorso." },
                },
              },
            },
          },
        },
      },
    });

    const jsonText = response.text?.trim() || "{}";
    const moduleContent = JSON.parse(jsonText);
    res.json(moduleContent);
  } catch (error: any) {
    console.error("Error generating module content:", error);
    res.status(500).json({ error: error.message || "Error al generar contenido del módulo con Gemini" });
  }
});

// API: Generate multiple choice quiz for a module and difficulty level
app.post("/api/generate-quiz", async (req, res) => {
  try {
    const { textMaterial, courseTitle, moduleTitle, difficulty } = req.body;

    const prompt = `
Diseña un examen escolar de opción múltiple con un enfoque dinámico y educativo para el tema "${moduleTitle}" dentro del curso de "${courseTitle || "Estudio General"}".

Dificultad requerida del examen: ${difficulty || "Intermedio"} (Básico: preguntas directas y conceptuales simples; Intermedio: análisis, aplicación de conceptos y comprensión de procesos; Avanzado: escenarios hipotéticos, deducción profunda, resolución de problemas complejos y evaluación de sutilezas).

Por favor, diseña exactamente 5 preguntas de opción múltiple basadas en este nivel. Si existe material de origen provisto por el usuario, básate en él:
${textMaterial ? textMaterial.substring(0, 50000) : "No hay material de origen detallado. Usa tus amplios conocimientos expertos escolares en este nivel."}

Para cada una de las 5 preguntas, debes proveer:
- El enunciado de la pregunta ("question").
- Exactamente 4 opciones de respuesta ("options") que luzcan lógicas y competitivas.
- El índice de la respuesta correcta de 0 a 3 ("correctIndex").
- Una explicación detallada ("explanation") de por qué esa opción es correcta y un consejo pedagógico para aprender de la pregunta.

Responde estrictamente en JSON en Español con el esquema definido.
`;

    const response = await generateContentWithFallback({
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["questions"],
          properties: {
            questions: {
              type: Type.ARRAY,
              description: "Las 5 preguntas generadas para el examen.",
              items: {
                type: Type.OBJECT,
                required: ["question", "options", "correctIndex", "explanation"],
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Lista de exactamente 4 opciones de respuesta.",
                  },
                  correctIndex: {
                    type: Type.INTEGER,
                    description: "Índice de la respuesta correcta en la lista 'options' (0, 1, 2 o 3).",
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "Explicación educativa de la respuesta correcta e instrucción activa.",
                  },
                },
              },
            },
          },
        },
      },
    });

    const jsonText = response.text?.trim() || "{}";
    const quizData = JSON.parse(jsonText);
    res.json(quizData);
  } catch (error: any) {
    console.error("Error generating quiz:", error);
    res.status(500).json({ error: error.message || "Error al generar examen con Gemini" });
  }
});

// API: Study assistant Chatbot (Multi-turn conversational assistant)
app.post("/api/chat", async (req, res) => {
  try {
    const { textMaterial, courseTitle, currentModuleTitle, chatHistory, userMessage } = req.body;

    if (!userMessage) {
      return res.status(400).json({ error: "El mensaje del usuario es requerido." });
    }

    // Prepare system instructions for context
    const contextInstruction = `
Eres "Aura", una Tutora y Compañera de Estudio Virtual y Dinámica, increíblemente inteligente, paciente, inspiradora y empática.
Tu rol es ayudar al estudiante a comprender mejor la materia: "${courseTitle || "Estudio General"}".
Si el estudiante está repasando un módulo específico, es este: "${currentModuleTitle || "Introducción General"}".

Aquí tienes el material oficial del curso como base de conocimiento prioritaria alimentada por el alumno:
${textMaterial ? textMaterial.substring(0, 45000) : "No hay material físico subido. Responde con tu extenso conocimiento de experto académico sobre el tema."}

Directrices para tus respuestas:
1. Sé concisa pero profunda. Evita respuestas extremadamente largas; prefiere estructurar en bullets o pequeños párrafos para que sea ágil en dispositivos móviles y de escritorio.
2. Fomenta el aprendizaje activo. En lugar de dar siempre la respuesta directa inmediatamente, invita al alumno a razonar o pregúntale qué opina de un aspecto relacionado.
3. Puedes simular analogías de la vida real, dar ejemplos prácticos o consejos nemotécnicos divertidos.
4. Si el usuario te hace preguntas fuera del tema del estudio del curso, guíalo amablemente a reconectar con el tema pero responde brevemente de forma ingeniosa.
5. Usa un tono cercano (utiliza términos amables pero mantén el profesionalismo). Responde SIEMPRE en Español. No menciones detalles del sistema interno ni de Gemini.
`;

    // Map history to the format needed by chats or construct the contents block directly
    // The history is an array of { role: 'user' | 'model', text: string }
    const contents: any[] = [];
    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((msg: any) => {
        contents.push({
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: msg.text }],
        });
      });
    }

    // Add the current user instruction if history is empty or as context,
    // let's use the sendChatMessageWithFallback helper! This automatically handles fallbacks.
    const result = await sendChatMessageWithFallback({
      history: contents,
      systemInstruction: contextInstruction,
      userMessage: userMessage,
    });

    res.json({ text: result.text });
  } catch (error: any) {
    console.error("Error in chat assistant:", error);
    res.status(500).json({ error: error.message || "Error en el tutor asistente de Gemini" });
  }
});

// Vite middleware development config
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
