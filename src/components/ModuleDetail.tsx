import React, { useState } from "react";
import { 
  BookOpen, 
  HelpCircle, 
  Layers, 
  CheckCircle,
  Award,
  ChevronRight,
  Brain,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  Maximize2
} from "lucide-react";
import { Module, Flashcard, KeyConcept } from "../types";

interface ModuleDetailProps {
  module: Module;
  courseTitle: string;
  onLoadContent: () => Promise<void>;
  isLoading: boolean;
  onOpenQuiz: (difficulty: "Básico" | "Intermedio" | "Avanzado") => void;
}

export function renderMarkdown(content: string, fontSize: "normal" | "large" | "xlarge" = "normal"): React.ReactNode[] {
  if (!content) return [];

  const lines = content.split("\n");
  const blocks: { type: "code" | "p" | "h1" | "h2" | "h3" | "h4" | "ul" | "ol" | "blockquote" | "table"; content: string[]; lang?: string }[] = [];
  
  let currentType: "code" | "p" | "h1" | "h2" | "h3" | "h4" | "ul" | "ol" | "blockquote" | "table" = "p";
  let currentLines: string[] = [];
  let codeLang = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Toggle code block
    if (line.trim().startsWith("```")) {
      if (currentType === "code") {
        blocks.push({ type: "code", content: currentLines, lang: codeLang });
        currentLines = [];
        currentType = "p";
      } else {
        if (currentLines.length > 0) {
          blocks.push({ type: currentType, content: currentLines });
        }
        currentLines = [];
        currentType = "code";
        codeLang = line.replace("```", "").trim();
      }
      continue;
    }

    if (currentType === "code") {
      currentLines.push(line);
      continue;
    }

    const trimmed = line.trim();

    if (trimmed === "") {
      if (currentLines.length > 0) {
        blocks.push({ type: currentType, content: currentLines });
        currentLines = [];
      }
      currentType = "p";
      continue;
    }

    // Header checks
    if (line.startsWith("# ")) {
      if (currentLines.length > 0) {
        blocks.push({ type: currentType, content: currentLines });
      }
      blocks.push({ type: "h1", content: [line.substring(2)] });
      currentLines = [];
      currentType = "p";
    } else if (line.startsWith("## ")) {
      if (currentLines.length > 0) {
        blocks.push({ type: currentType, content: currentLines });
      }
      blocks.push({ type: "h2", content: [line.substring(3)] });
      currentLines = [];
      currentType = "p";
    } else if (line.startsWith("### ")) {
      if (currentLines.length > 0) {
        blocks.push({ type: currentType, content: currentLines });
      }
      blocks.push({ type: "h3", content: [line.substring(4)] });
      currentLines = [];
      currentType = "p";
    } else if (line.startsWith("#### ")) {
      if (currentLines.length > 0) {
        blocks.push({ type: currentType, content: currentLines });
      }
      blocks.push({ type: "h4", content: [line.substring(5)] });
      currentLines = [];
      currentType = "p";
    } else if (trimmed.startsWith(">")) {
      if (currentType !== "blockquote") {
        if (currentLines.length > 0) {
          blocks.push({ type: currentType, content: currentLines });
        }
        currentLines = [];
        currentType = "blockquote";
      }
      currentLines.push(trimmed.substring(1).trim());
    } else if (trimmed.startsWith("|")) {
      if (currentType !== "table") {
        if (currentLines.length > 0) {
          blocks.push({ type: currentType, content: currentLines });
        }
        currentLines = [];
        currentType = "table";
      }
      currentLines.push(line);
    } else if (trimmed.startsWith("* ") || trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
      if (currentType !== "ul") {
        if (currentLines.length > 0) {
          blocks.push({ type: currentType, content: currentLines });
        }
        currentLines = [];
        currentType = "ul";
      }
      currentLines.push(trimmed.replace(/^[*•-]\s+/, ""));
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (currentType !== "ol") {
        if (currentLines.length > 0) {
          blocks.push({ type: currentType, content: currentLines });
        }
        currentLines = [];
        currentType = "ol";
      }
      currentLines.push(trimmed.replace(/^\d+\.\s+/, ""));
    } else {
      if (currentType === "ul" || currentType === "ol" || currentType === "blockquote" || currentType === "table") {
        if (currentLines.length > 0) {
          blocks.push({ type: currentType, content: currentLines });
        }
        currentLines = [];
        currentType = "p";
      }
      currentLines.push(line);
    }
  }

  if (currentLines.length > 0) {
    blocks.push({ type: currentType, content: currentLines });
  }

  const renderInlineStyles = (text: string): React.ReactNode => {
    const parts: React.ReactNode[] = [];
    let currentIndex = 0;
    let keyIdx = 0;

    while (currentIndex < text.length) {
      const boldStart = text.indexOf("**", currentIndex);
      const codeStart = text.indexOf("`", currentIndex);

      if (boldStart !== -1 && (codeStart === -1 || boldStart < codeStart)) {
        if (boldStart > currentIndex) {
          parts.push(text.substring(currentIndex, boldStart));
        }
        const boldEnd = text.indexOf("**", boldStart + 2);
        if (boldEnd !== -1) {
          parts.push(
            <strong key={`b-${keyIdx++}`} className="font-bold text-slate-900 bg-indigo-50/20 px-0.5 rounded">
              {text.substring(boldStart + 2, boldEnd)}
            </strong>
          );
          currentIndex = boldEnd + 2;
        } else {
          parts.push("**");
          currentIndex = boldStart + 2;
        }
      } else if (codeStart !== -1 && (boldStart === -1 || codeStart < boldStart)) {
        if (codeStart > currentIndex) {
          parts.push(text.substring(currentIndex, codeStart));
        }
        const codeEnd = text.indexOf("`", codeStart + 1);
        if (codeEnd !== -1) {
          parts.push(
            <code key={`c-${keyIdx++}`} className="font-mono text-xs text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
              {text.substring(codeStart + 1, codeEnd)}
            </code>
          );
          currentIndex = codeEnd + 1;
        } else {
          parts.push("`");
          currentIndex = codeStart + 1;
        }
      } else {
        parts.push(text.substring(currentIndex));
        break;
      }
    }

    return <React.Fragment key={keyIdx}>{parts}</React.Fragment>;
  };

  return blocks.map((block, i) => {
    switch (block.type) {
      case "code":
        return (
          <div key={i} className="my-5 relative block rounded-xl overflow-hidden border border-slate-200 shadow-sm">
            <div className="bg-slate-900 px-4 py-1.5 flex items-center justify-between text-[10px] text-slate-300 font-mono select-none">
              <span>{block.lang || "esquema"}</span>
              <span className="text-indigo-400 font-semibold">• tutor_ia</span>
            </div>
            <pre className={`font-mono bg-slate-950 text-indigo-100 p-5 overflow-x-auto leading-relaxed whitespace-pre font-normal shadow-inner ${
              fontSize === "normal" ? "text-[11px] sm:text-xs" : fontSize === "large" ? "text-xs sm:text-sm" : "text-sm sm:text-base"
            }`}>
              <code>{block.content.join("\n")}</code>
            </pre>
          </div>
        );
      case "h1":
        return (
          <h2 key={i} className={`font-display font-bold text-indigo-900 pt-6 pb-2 border-b-2 border-indigo-100 flex items-center gap-2 ${
            fontSize === "normal" ? "text-2xl" : fontSize === "large" ? "text-3xl" : "text-4xl"
          }`}>
            <span className="w-1.5 h-6 bg-indigo-600 rounded-full" />
            {renderInlineStyles(block.content.join(" "))}
          </h2>
        );
      case "h2":
        return (
          <h3 key={i} className={`font-display font-bold text-slate-900 pt-5 pb-1 border-b border-gray-100 flex items-center gap-1.5 ${
            fontSize === "normal" ? "text-xl" : fontSize === "large" ? "text-2xl" : "text-3xl"
          }`}>
            <span className="w-1.5 h-4 bg-indigo-500 rounded-full" />
            {renderInlineStyles(block.content.join(" "))}
          </h3>
        );
      case "h3":
        return (
          <h4 key={i} className={`font-display font-semibold text-slate-800 pt-4 pb-0.5 animate-none ${
            fontSize === "normal" ? "text-lg" : fontSize === "large" ? "text-xl" : "text-2xl"
          }`}>
            {renderInlineStyles(block.content.join(" "))}
          </h4>
        );
      case "h4":
        return (
          <h5 key={i} className={`font-display font-semibold text-slate-700 pt-3 animate-none ${
            fontSize === "normal" ? "text-base" : fontSize === "large" ? "text-lg" : "text-xl"
          }`}>
            {renderInlineStyles(block.content.join(" "))}
          </h5>
        );
      case "blockquote":
        return (
          <div key={i} className={`my-4 p-4 bg-indigo-50/30 border-l-4 border-indigo-500 rounded-r-xl italic text-slate-700 leading-relaxed animate-none ${
            fontSize === "normal" ? "text-xs sm:text-sm" : fontSize === "large" ? "text-sm sm:text-base" : "text-base sm:text-lg"
          }`}>
            {block.content.map((text, idx) => (
              <p key={idx}>{renderInlineStyles(text)}</p>
            ))}
          </div>
        );
      case "ul":
        return (
          <ul key={i} className="list-disc pl-5 space-y-2 my-3">
            {block.content.map((liText, idx) => (
              <li key={idx} className={`text-slate-600 leading-relaxed ${
                fontSize === "normal" ? "text-xs sm:text-sm" : fontSize === "large" ? "text-sm sm:text-base" : "text-base sm:text-lg"
              }`}>
                {renderInlineStyles(liText)}
              </li>
            ))}
          </ul>
        );
      case "ol":
        return (
          <ol key={i} className="list-decimal pl-5 space-y-2 my-3">
            {block.content.map((liText, idx) => (
              <li key={idx} className={`text-slate-600 leading-relaxed ${
                fontSize === "normal" ? "text-xs sm:text-sm" : fontSize === "large" ? "text-sm sm:text-base" : "text-base sm:text-lg"
              }`}>
                {renderInlineStyles(liText)}
              </li>
            ))}
          </ol>
        );
      case "table": {
        const parseRow = (row: string) => {
          const parts = row.split("|");
          if (row.trim().startsWith("|")) {
            parts.shift();
          }
          if (row.trim().endsWith("|")) {
            parts.pop();
          }
          return parts.map(cell => cell.trim());
        };

        const validRows = block.content.filter(row => row.trim() !== "" && !/^[|:\s-]+$/.test(row));
        if (validRows.length === 0) return null;
        const headers = parseRow(validRows[0]);
        const rows = validRows.slice(1).map(parseRow);

        return (
          <div key={i} className="my-6 border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white">
            <div className="overflow-x-auto overflow-y-hidden">
              <table className={`w-full text-left border-collapse ${
                fontSize === "normal" ? "text-xs sm:text-sm" : fontSize === "large" ? "text-sm sm:text-base" : "text-base sm:text-lg"
              }`}>
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {headers.map((h, hIdx) => (
                      <th key={hIdx} className="px-4 py-3 font-semibold text-slate-700 tracking-wide bg-slate-50">
                        {renderInlineStyles(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx % 2 === 1 ? "bg-slate-50/40 hover:bg-slate-50" : "bg-white hover:bg-slate-50"}>
                      {headers.map((_, colIdx) => (
                        <td key={colIdx} className="px-4 py-3 text-slate-600 leading-relaxed align-top">
                          {renderInlineStyles(row[colIdx] || "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }
      case "p":
      default:
        return (
          <p key={i} className={`text-slate-600 leading-relaxed whitespace-pre-line my-3 ${
            fontSize === "normal" ? "text-xs sm:text-sm" : fontSize === "large" ? "text-sm sm:text-base" : "text-base sm:text-lg"
          }`}>
            {renderInlineStyles(block.content.join("\n"))}
          </p>
        );
    }
  });
}

export default function ModuleDetail({
  module,
  courseTitle,
  onLoadContent,
  isLoading,
  onOpenQuiz
}: ModuleDetailProps) {
  const [activeTab, setActiveTab] = useState<"teoria" | "conceptos" | "flashcards">("teoria");
  const [theoryFontSize, setTheoryFontSize] = useState<"normal" | "large" | "xlarge">("normal");
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [readingTheme, setReadingTheme] = useState<"light" | "sepia" | "dark">("sepia");

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isReadingMode) {
        setIsReadingMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReadingMode]);

  const handleNextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev + 1) % (module.flashcards?.length || 1));
    }, 150);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev - 1 + (module.flashcards?.length || 1)) % (module.flashcards?.length || 1));
    }, 150);
  };

  // Safe TTS speaking for terms (using standard browser Web Speech API)
  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "es-ES";
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Navigation Card & Quick Overview */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-6 sm:p-8 rounded-2xl text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <BookOpen size={120} />
        </div>
        
        <div className="relative z-10 space-y-2">
          <span className="px-2.5 py-1 bg-white/10 text-indigo-200 border border-white/10 rounded-full text-[11px] font-sans font-semibold tracking-wider uppercase block w-fit">
            Unidad de Aprendizaje • {module.id.toUpperCase()}
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white">
            {module.title}
          </h2>
          <p className="text-sm text-slate-300 font-sans max-w-3xl leading-relaxed">
            {module.description}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <span className="text-xs text-indigo-200 font-medium font-sans">
              Subtemas clave:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {module.subtopics.map((st, i) => (
                <span key={i} className="text-[10px] bg-slate-800/80 text-indigo-100 px-2 py-1 rounded-md border border-slate-700/50">
                  {st}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area / Empty State */}
      {!module.contentLoaded ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-4 shadow-sm py-16">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <Brain className="stroke-[1.5]" size={32} />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h3 className="font-display font-semibold text-lg text-gray-800">
              Desarrollar material didáctico
            </h3>
            <p className="text-xs text-gray-500 font-sans leading-relaxed">
              El tutor de IA no ha desglosado aún la teoría para este módulo. Haz clic abajo para crear tu resumen teórico interactivo, glosario de términos y flashcards instantáneas.
            </p>
          </div>

          <button
            onClick={onLoadContent}
            disabled={isLoading}
            id="btn-load-module"
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-display font-semibold rounded-xl text-sm transition-all focus:outline-none flex items-center justify-center gap-2 mx-auto cursor-pointer shadow-sm disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generando material en tiempo real...
              </>
            ) : (
              <>
                <Sparkles size={15} className="text-amber-300" />
                Generar Material de Lectura y Autoevaluación
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Module Content Column */}
          <div className="col-span-1 lg:col-span-9 space-y-6">
            {/* Tabs Selector */}
            <div className="bg-white border border-gray-200 rounded-2xl p-1.5 flex gap-1 shadow-sm">
              <button
                onClick={() => setActiveTab("teoria")}
                id="tab-teoria"
                className={`flex-1 py-2.5 text-center font-display font-semibold rounded-xl text-xs sm:text-sm transition-all cursor-pointer ${
                  activeTab === "teoria"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                📖 Guía de Teoría
              </button>
              <button
                onClick={() => setActiveTab("conceptos")}
                id="tab-conceptos"
                className={`flex-1 py-2.5 text-center font-display font-semibold rounded-xl text-xs sm:text-sm transition-all cursor-pointer ${
                  activeTab === "conceptos"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                🧠 Glosario Clave
              </button>
              <button
                onClick={() => setActiveTab("flashcards")}
                id="tab-flashcards"
                className={`flex-1 py-2.5 text-center font-display font-semibold rounded-xl text-xs sm:text-sm transition-all cursor-pointer ${
                  activeTab === "flashcards"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                🎴 Flashcards
              </button>
            </div>

            {/* TAB PANES */}
            {activeTab === "teoria" && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-sans">
                      Lectura Recomendada
                    </span>
                    <span className="hidden sm:inline text-gray-300">•</span>
                    <span className="text-slate-400 text-xs font-sans">
                      Apuntes del Curso
                    </span>
                  </div>

                  {/* Font Size & Reading Mode Selector */}
                  <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                    <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-400 font-sans px-1.5 font-medium">Letra:</span>
                      <button
                        type="button"
                        onClick={() => setTheoryFontSize("normal")}
                        className={`px-2 py-0.5 rounded text-xs font-semibold font-sans cursor-pointer transition-all ${
                          theoryFontSize === "normal"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-gray-550 hover:bg-gray-150 hover:text-gray-800"
                        }`}
                        title="Tamaño normal"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheoryFontSize("large")}
                        className={`px-2 py-0.5 rounded text-xs font-semibold font-sans cursor-pointer transition-all ${
                          theoryFontSize === "large"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-gray-550 hover:bg-gray-150 hover:text-gray-800"
                        }`}
                        title="Tamaño grande"
                      >
                        A+
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheoryFontSize("xlarge")}
                        className={`px-2 py-0.5 rounded text-xs font-semibold font-sans cursor-pointer transition-all ${
                          theoryFontSize === "xlarge"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-gray-550 hover:bg-gray-150 hover:text-gray-800"
                        }`}
                        title="Tamaño extra grande"
                      >
                        A++
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsReadingMode(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 text-indigo-700 hover:text-indigo-800 text-xs font-semibold rounded-lg font-sans transition-all cursor-pointer border border-indigo-100 shadow-3xs"
                      title="Activar Modo Lectura centrado a pantalla completa"
                    >
                      <Maximize2 size={13} className="stroke-[2.5]" />
                      <span>Modo Lectura</span>
                    </button>
                  </div>
                </div>
                
                {/* Simulated Markdown renderer */}
                <div className="prose prose-sm max-w-none prose-slate text-gray-700 leading-relaxed font-sans space-y-4">
                  {module.contentMarkdown ? (
                    renderMarkdown(module.contentMarkdown, theoryFontSize)
                  ) : (
                    <p className="text-gray-500 text-sm">No se pudo cargar la teoría del módulo.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "conceptos" && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="font-display font-bold text-lg text-gray-900">
                    Glosario de Conceptos Críticos
                  </h3>
                  <p className="text-xs text-gray-400 font-sans mt-0.5">
                    Conceptos que debes dominar para pasar tus exámenes con éxito.
                  </p>
                </div>

                <div className="space-y-3">
                  {module.keyConcepts?.map((concept, i) => (
                    <div 
                      key={i} 
                      className="p-4 bg-gray-50/50 hover:bg-slate-50 border border-gray-100 rounded-xl transition-all flex items-start gap-3 group"
                    >
                      <button 
                        onClick={() => speakText(concept.term + ". " + concept.definition)}
                        className="p-1.5 bg-white border border-gray-200 hover:border-indigo-400 text-gray-500 hover:text-indigo-600 rounded-lg shrink-0 cursor-pointer transition-colors"
                        title="Escuchar audio del término"
                        id={`btn-audio-term-${i}`}
                      >
                        <Volume2 size={13} />
                      </button>
                      <div className="space-y-0.5">
                        <h4 className="font-display font-semibold text-sm text-indigo-600">
                          {concept.term}
                        </h4>
                        <p className="text-xs text-gray-600 leading-relaxed font-sans">
                          {concept.definition}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "flashcards" && (
              <div className="space-y-4">
                <div className="text-center">
                  <h3 className="font-display font-semibold text-gray-800">
                    Tarjetas Nemotécnicas
                  </h3>
                  <p className="text-xs text-gray-400 font-sans">
                    Haz clic en la tarjeta para voltearla y evaluar tu retención de memoria.
                  </p>
                </div>

                {/* Card Flip Component */}
                {module.flashcards && module.flashcards.length > 0 ? (
                  <div className="max-w-md mx-auto space-y-4">
                    <div 
                      onClick={() => setIsFlipped(!isFlipped)}
                      className="h-64 cursor-pointer relative perspective"
                    >
                      <div className={`w-full h-full duration-500 transform-style preserve-3d relative ${isFlipped ? "rotate-y-180" : ""}`}>
                        {/* Front Side */}
                        <div className={`absolute inset-0 backface-hidden bg-gradient-to-br from-indigo-50 to-white hover:from-white border-2 border-indigo-100 hover:border-indigo-300 rounded-2xl p-6 flex flex-col justify-between shadow-sm transition-all duration-350 ${
                          isFlipped ? "opacity-0 invisible pointer-events-none" : "opacity-100"
                        }`}>
                          <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded-full w-fit uppercase font-sans">
                            Pregunta / Concepto
                          </span>
                          <p className="font-display font-semibold text-center text-gray-800 text-base sm:text-lg px-2 leading-snug">
                            {module.flashcards[currentCardIndex].front}
                          </p>
                          <span className="text-[11px] text-gray-400 font-sans text-center underline">
                            Clic para ver reverso
                          </span>
                        </div>

                        {/* Back Side (Flipped) */}
                        <div className={`absolute inset-0 backface-hidden rotate-y-180 bg-slate-900 border-2 border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-lg transition-all duration-350 ${
                          isFlipped ? "opacity-100" : "opacity-0 invisible pointer-events-none"
                        }`}>
                          <span className="text-[10px] bg-slate-800 text-indigo-300 font-bold px-2 py-0.5 rounded-full w-fit uppercase font-sans">
                            Respuesta / Explicación
                          </span>
                          <p className="font-sans text-center text-indigo-50 text-xs sm:text-sm leading-relaxed px-2 overflow-y-auto max-h-36">
                            {module.flashcards[currentCardIndex].back}
                          </p>
                          <span className="text-[11px] text-indigo-300/60 font-sans text-center">
                            Clic para ver pregunta
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Navigation Contols */}
                    <div className="flex items-center justify-between px-3">
                      <button
                        onClick={handlePrevCard}
                        id="btn-flashcard-prev"
                        className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 font-sans font-medium rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Anterior
                      </button>
                      <span className="text-xs text-gray-400 font-mono">
                        {currentCardIndex + 1} de {module.flashcards.length}
                      </span>
                      <button
                        onClick={handleNextCard}
                        id="btn-flashcard-next"
                        className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 font-sans font-medium rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-xs text-gray-400">Sin flashcards registradas para este módulo.</p>
                )}
              </div>
            )}
          </div>

          {/* Sidebar / Quizzes Action Panel */}
          <div className="col-span-1 lg:col-span-3 space-y-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 border-b border-gray-50 pb-3">
                <Award size={18} />
                <h3 className="font-display font-semibold text-gray-800 text-sm">
                  Evaluación de conocimiento
                </h3>
              </div>

              <p className="text-xs text-gray-500 font-sans leading-relaxed">
                Rinde un examen de opción múltiple con 5 preguntas dinámicas estructuradas por IA. Selecciona un nivel de acuerdo a tu progreso de estudio:
              </p>

              <div className="space-y-2 pt-1">
                <button
                  onClick={() => onOpenQuiz("Básico")}
                  id="btn-quiz-easy"
                  className="w-full flex items-center justify-between p-3 border border-emerald-100 bg-emerald-50/20 hover:bg-emerald-50 text-emerald-700 font-sans font-medium rounded-xl text-xs text-left cursor-pointer transition-all hover:translate-x-1"
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold block text-[13px]">Básico 🟢</span>
                    <span className="text-[10px] text-emerald-600 font-normal">Sencillo, definiciones básicas y terminología</span>
                  </div>
                  <ChevronRight size={14} />
                </button>

                <button
                  onClick={() => onOpenQuiz("Intermedio")}
                  id="btn-quiz-medium"
                  className="w-full flex items-center justify-between p-3 border border-amber-100 bg-amber-50/25 hover:bg-amber-50 text-amber-700 font-sans font-medium rounded-xl text-xs text-left cursor-pointer transition-all hover:translate-x-1"
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold block text-[13px]">Intermedio 🟡</span>
                    <span className="text-[10px] text-amber-600 font-normal">Análisis, procesos y aplicación de conceptos</span>
                  </div>
                  <ChevronRight size={14} />
                </button>

                <button
                  onClick={() => onOpenQuiz("Avanzado")}
                  id="btn-quiz-hard"
                  className="w-full flex items-center justify-between p-3 border border-rose-100 bg-rose-50/30 hover:bg-rose-50 text-rose-700 font-sans font-medium rounded-xl text-xs text-left cursor-pointer transition-all hover:translate-x-1"
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold block text-[13px]">Avanzado 🔴</span>
                    <span className="text-[10px] text-rose-600 font-normal">Casos hipotéticos, deducción y problemas avanzados</span>
                  </div>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Quick Pedagogical Tip */}
            <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl text-xs text-indigo-700 font-sans space-y-1">
              <span className="font-semibold block">💡 Consejo de aprendizaje:</span>
              <p className="leading-relaxed">
                Repasa primero las Flashcards para entrenar tu memoria intermedia y luego ponte a prueba con el examen Intermedio para consolidar la teoría.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODO LECTURA OVERLAY (CENTRE-PANTALLA COMPLETA) */}
      {isReadingMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex justify-center overflow-y-auto p-3 sm:p-6 md:p-10 animate-in fade-in duration-200">
          <div className={`
            w-full max-w-5xl xl:max-w-6xl rounded-2xl shadow-2xl flex flex-col my-auto transition-all duration-300 border animate-in zoom-in-95 duration-200
            ${
              readingTheme === "sepia"
                ? "bg-[#faf6eb] border-[#ebdcb9] text-[#3e2e1c]"
                : readingTheme === "dark"
                ? "bg-slate-950 border-slate-800 text-slate-200"
                : "bg-white border-gray-200 text-gray-900"
            }
          `}>
            {/* Elegant Header with Controls */}
            <div className={`
              sticky top-0 z-10 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b rounded-t-2xl backdrop-blur-md
              ${
                readingTheme === "sepia"
                  ? "bg-[#faf6eb]/90 border-[#ebdcb9]"
                  : readingTheme === "dark"
                  ? "bg-slate-950/90 border-slate-900"
                  : "bg-white/90 border-gray-150"
              }
            `}>
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase block font-sans">
                  Modo Lectura Activo • {module.id.toUpperCase()}
                </span>
                <h3 className="font-display font-bold text-sm sm:text-base leading-tight">
                  {module.title}
                </h3>
              </div>

              {/* Controls bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Background color picker */}
                <div className="flex items-center gap-1.5 bg-black/5 dark:bg-white/5 p-1 rounded-lg">
                  <span className="text-[10px] font-sans opacity-70">Fondo:</span>
                  <button
                    type="button"
                    onClick={() => setReadingTheme("light")}
                    className={`w-5 h-5 rounded-full bg-white border cursor-pointer flex items-center justify-center transition-transform ${
                      readingTheme === "light" ? "scale-110 border-blue-600 ring-2 ring-indigo-100" : "border-gray-300"
                    }`}
                    title="Fondo Blanco"
                  />
                  <button
                    type="button"
                    onClick={() => setReadingTheme("sepia")}
                    className={`w-5 h-5 rounded-full bg-[#f6efe0] border cursor-pointer flex items-center justify-center transition-transform ${
                      readingTheme === "sepia" ? "scale-110 border-[#c5aa7a] ring-2 ring-amber-100" : "border-gray-300"
                    }`}
                    title="Fondo Sepia"
                  />
                  <button
                    type="button"
                    onClick={() => setReadingTheme("dark")}
                    className={`w-5 h-5 rounded-full bg-slate-900 border cursor-pointer flex items-center justify-center transition-transform ${
                      readingTheme === "dark" ? "scale-110 border-white ring-2 ring-slate-800" : "border-slate-700"
                    }`}
                    title="Fondo Oscuro"
                  />
                </div>

                {/* Font Size inside Reading Mode */}
                <div className="flex items-center gap-0.5 bg-black/5 dark:bg-white/5 p-1 rounded-lg">
                  <span className="text-[10px] font-sans opacity-70 px-1">Letra:</span>
                  <button
                    type="button"
                    onClick={() => setTheoryFontSize("normal")}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold font-sans cursor-pointer transition-all ${
                      theoryFontSize === "normal"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "opacity-70 hover:bg-black/5"
                    }`}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheoryFontSize("large")}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold font-sans cursor-pointer transition-all ${
                      theoryFontSize === "large"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "opacity-70 hover:bg-black/5"
                    }`}
                  >
                    A+
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheoryFontSize("xlarge")}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold font-sans cursor-pointer transition-all ${
                      theoryFontSize === "xlarge"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "opacity-70 hover:bg-black/5"
                    }`}
                  >
                    A++
                  </button>
                </div>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setIsReadingMode(false)}
                  className="flex items-center justify-center p-1.5 rounded-lg text-gray-500 hover:bg-black/5 dark:hover:bg-white/5 hover:text-red-500 transition-colors cursor-pointer ml-1"
                  title="Salir del modo lectura"
                >
                  <X size={18} className="stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* Scrollable Document Content */}
            <div className="p-6 sm:p-10 md:p-16 overflow-y-auto max-h-[75vh] font-sans space-y-6">
              <div className="prose max-w-none space-y-5">
                {module.contentMarkdown ? (
                  renderMarkdown(module.contentMarkdown, theoryFontSize)
                ) : (
                  <p className="text-gray-500 text-sm italic">Cargando apuntes detallados...</p>
                )}
              </div>
            </div>

            {/* Footnote bar */}
            <div className={`
              px-6 py-3 text-center text-[10px] uppercase tracking-wider font-semibold border-t rounded-b-2xl font-mono
              ${
                readingTheme === "sepia"
                  ? "border-[#ebdcb9] text-[#8c7456]"
                  : readingTheme === "dark"
                  ? "border-slate-900 text-slate-550"
                  : "border-gray-150 text-gray-400"
              }
            `}>
              Fin del material • Presiona ESC o el botón 'X' para volver
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
