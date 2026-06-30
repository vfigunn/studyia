import React, { useState, useRef, useEffect } from "react";
import { 
  Send, 
  Sparkles, 
  Brain, 
  Volume2, 
  CornerDownRight, 
  Trash2,
  Minimize2,
  Maximize2,
  RefreshCw,
  Clock
} from "lucide-react";
import { ChatMessage } from "../types";
import { renderMarkdown } from "./ModuleDetail";

interface ChatTutorProps {
  courseTitle: string;
  activeModuleTitle: string | null;
  chatHistory: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  onClearHistory: () => void;
  isSending: boolean;
}

export default function ChatTutor({
  courseTitle,
  activeModuleTitle,
  chatHistory,
  onSendMessage,
  onClearHistory,
  isSending
}: ChatTutorProps) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested quick prompts based on education
  const suggestions = [
    "Dame una analogía sencilla de este tema.",
    "Ponme a prueba con una pregunta rápida sorpresa.",
    "¿Cuáles son los 3 puntos más importantes para recordar?",
    "Hazme una regla nemotécnica para memorizar esto."
  ];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;
    const msg = inputText.trim();
    setInputText("");
    await onSendMessage(msg);
  };

  const handleSuggestionClass = (prompt: string) => {
    if (isSending) return;
    setInputText(prompt);
  };

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isSending]);

  // Safe TTS speaking for assistance
  const speakText = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "es-ES";
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="border border-gray-200 bg-white rounded-2xl flex flex-col h-[600px] shadow-sm overflow-hidden font-sans">
      {/* Dynamic Header */}
      <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-sm relative">
            <span className="font-display font-bold text-xs tracking-wide">A</span>
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900" title="Aura en línea" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-sm leading-tight">
              Aura • Asistente Virtual
            </h3>
            <p className="text-[10px] text-slate-400 font-sans">
              Apoyo en: <span className="text-indigo-200 font-medium truncate max-w-[140px] inline-block align-bottom">{activeModuleTitle || courseTitle || "Estudio General"}</span>
            </p>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <button
            onClick={onClearHistory}
            id="btn-tutor-clear"
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
            title="Limpiar chat"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      {/* Message Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
        {chatHistory.length === 0 ? (
          <div className="py-10 text-center space-y-4 max-w-sm mx-auto">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Brain size={24} className="stroke-[1.5]" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display font-semibold text-gray-800 text-sm">
                ¡Hola! Soy Aura, tu tutora de estudio 🧠
              </h4>
              <p className="text-xs text-gray-500 font-sans leading-relaxed">
                Estoy lista para explicarte conceptos difíciles, darte ejemplos prácticos, simular debates o ayudarte a resolver dudas específicas basándome en tus fuentes oficiales.
              </p>
            </div>
            <div className="text-left p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl text-[11px] text-indigo-700 leading-relaxed font-sans">
              <span className="font-semibold block mb-0.5">💡 Consejo Activo:</span>
              Pregúntame cosas como: <span className="italic font-medium">"¿puedes explicarme el tercer concepto usando una analogía cotidiana?"</span> o envíame partes que no comprendas.
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {chatHistory.map((msg) => {
              const isAssistant = msg.role === "assistant";
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isAssistant ? "justify-start" : "justify-end"}`}
                >
                  {isAssistant && (
                    <div className="w-7 h-7 rounded-md bg-indigo-100 border border-indigo-100 flex items-center justify-center text-indigo-700 text-xs shrink-0 font-bold self-end font-sans">
                      A
                    </div>
                  )}

                  <div className="group relative max-w-[85%]">
                    <div
                      className={`p-3 rounded-2xl text-xs sm:text-sm font-sans leading-relaxed ${
                        isAssistant
                          ? "bg-white border border-gray-200 text-gray-800 rounded-bl-sm"
                          : "bg-indigo-600 text-white rounded-br-sm shadow-sm"
                      }`}
                    >
                      {isAssistant ? (
                        <div className="prose prose-sm max-w-none text-gray-800 leading-relaxed space-y-2">
                          {renderMarkdown(msg.text, "normal")}
                        </div>
                      ) : (
                        <p className="whitespace-pre-line">{msg.text}</p>
                      )}
                    </div>

                    {/* Simple Micro Helpers (Speak message) */}
                    {isAssistant && (
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => speakText(msg.text)}
                          className="p-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-500 rounded cursor-pointer"
                          title="Escuchar respuesta"
                          id={`btn-chat-speak-${msg.id}`}
                        >
                          <Volume2 size={10} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Typing Placeholder */}
        {isSending && (
          <div className="flex gap-2.5 justify-start">
            <div className="w-7 h-7 rounded-md bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs shrink-0 font-bold self-end animate-pulse font-sans">
              A
            </div>
            <div className="p-3 bg-white border border-gray-200 text-gray-500 rounded-2xl rounded-bl-sm text-xs sm:text-sm font-sans flex items-center gap-1.5 shadow-sm">
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Suggestions pills */}
      <div className="px-4 py-2 border-t border-gray-100 bg-gray-50/50 flex gap-2 overflow-x-auto shrink-0 touch-pan-x whitespace-nowrap scrollbar-none">
        {suggestions.map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSuggestionClass(prompt)}
            disabled={isSending}
            id={`btn-sugg-${i}`}
            className="text-[10px] sm:text-xs px-2.5 py-1 bg-white hover:bg-indigo-50 border border-gray-200 hover:border-indigo-300 text-gray-600 rounded-full cursor-pointer transition-colors shrink-0 font-medium"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input box */}
      <form onSubmit={handleSend} className="p-3 border-t border-gray-200 flex gap-2 bg-white shrink-0">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Escribe tu duda o peguntar algo..."
          disabled={isSending}
          className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl text-xs sm:text-sm focus:outline-none text-gray-800 font-sans"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isSending}
          id="btn-tutor-send"
          className="p-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded-xl transition-all cursor-pointer shadow-sm flex items-center justify-center shrink-0"
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
