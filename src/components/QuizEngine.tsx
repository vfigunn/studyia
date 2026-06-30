import React, { useState } from "react";
import { 
  Trophy, 
  HelpCircle, 
  Check, 
  X, 
  ArrowRight, 
  ChevronRight, 
  AlertCircle,
  Award,
  Sparkles,
  BookOpen
} from "lucide-react";
import { QuizQuestion, QuizAttempt } from "../types";

interface QuizEngineProps {
  questions: QuizQuestion[];
  difficulty: "Básico" | "Intermedio" | "Avanzado";
  moduleTitle: string;
  onFinishQuiz: (score: number, total: number) => void;
  onClose: () => void;
}

export default function QuizEngine({
  questions,
  difficulty,
  moduleTitle,
  onFinishQuiz,
  onClose
}: QuizEngineProps) {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [hasSubmittedAnswer, setHasSubmittedAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [wrongAnswersCount, setWrongAnswersCount] = useState(0);

  // For review/re-evaluation
  const activeQuestion = questions[currentQuestionIdx];

  const handleSelectOption = (idx: number) => {
    if (hasSubmittedAnswer) return;
    setSelectedOptionIdx(idx);
  };

  const handleConfirmAnswer = () => {
    if (selectedOptionIdx === null || hasSubmittedAnswer) return;

    setHasSubmittedAnswer(true);
    const isCorrect = selectedOptionIdx === activeQuestion.correctIndex;
    if (isCorrect) {
      setScore((prev) => prev + 1);
    } else {
      setWrongAnswersCount((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIdx + 1 < questions.length) {
      setCurrentQuestionIdx((prev) => prev + 1);
      setSelectedOptionIdx(null);
      setHasSubmittedAnswer(false);
    } else {
      setIsQuizCompleted(true);
      onFinishQuiz(score, questions.length);
    }
  };

  // Diagnostic grading comments
  const getGradeMeta = () => {
    const finalScore = score;
    const ratio = finalScore / questions.length;
    if (ratio === 1) {
      return {
        title: "¡Exclente! Puntaje Perfecto 🏆",
        desc: "¡Has dominado completamente el contenido avanzado de este módulo! Estás listo para cualquier desafío real.",
        colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
        iconColor: "text-emerald-500",
      };
    } else if (ratio >= 0.75) {
      return {
        title: "¡Muy bien hecho! ⭐",
        desc: "Demuestras un entendimiento sobresaliente del tema de estudio. Sigue repasando los pequeños detalles del glosario.",
        colorClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
        iconColor: "text-indigo-500",
      };
    } else if (ratio >= 0.5) {
      return {
        title: "Aprobado / Progreso Regular 📈",
        desc: "Tienes una base decente, pero aún hay conceptos que se te escapan. Te recomendamos utilizar el chat con Aura para aclarar tus dudas.",
        colorClass: "bg-amber-50 text-amber-800 border-amber-200",
        iconColor: "text-amber-500",
      };
    } else {
      return {
        title: "Necesitas Repaso Adicional 📚",
        desc: "¡No te desanimes! El aprendizaje es un proceso. Te recomendamos volver a repasar la guía teórica y las Flashcards antes de intentarlo de nuevo.",
        colorClass: "bg-red-50 text-red-800 border-red-200",
        iconColor: "text-red-500",
      };
    }
  };

  const gradeMeta = getGradeMeta();

  return (
    <div className="max-w-2xl mx-auto py-4 px-4 font-sans">
      {/* Quiz Progress & Detail */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="p-5 bg-gradient-to-r from-indigo-50 to-slate-50 border-b border-gray-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block mb-0.5">
              Examen dinámico • Nivel {difficulty.toUpperCase()}
            </span>
            <h3 className="font-display font-semibold text-gray-800 text-sm sm:text-base max-w-md truncate">
              {moduleTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-xs px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-100 text-gray-500 rounded-xl transition-colors cursor-pointer"
          >
            Salir
          </button>
        </div>

        {/* Progress bar */}
        {!isQuizCompleted && (
          <div className="w-full bg-gray-100 h-1">
            <div 
              className="bg-indigo-600 h-1 transition-all duration-300"
              style={{ width: `${((currentQuestionIdx) / questions.length) * 100}%` }}
            />
          </div>
        )}

        {/* Active Quiz Content */}
        {!isQuizCompleted ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-400 uppercase tracking-wider font-sans">
              <span>Pregunta {currentQuestionIdx + 1} de {questions.length}</span>
              <span className="font-mono text-indigo-600">Correctas: {score}</span>
            </div>

            <div className="space-y-4">
              <h4 className="font-display font-semibold text-gray-900 text-base sm:text-lg leading-snug">
                {activeQuestion?.question}
              </h4>

              {/* Multiple Choice Options List */}
              <div className="space-y-2.5">
                {activeQuestion?.options.map((option, idx) => {
                  const isSelected = selectedOptionIdx === idx;
                  let optionStyle = "border-gray-200 bg-gray-50/50 hover:bg-gray-50 text-gray-700";

                  if (hasSubmittedAnswer) {
                    if (idx === activeQuestion.correctIndex) {
                      // Correct selection highlight
                      optionStyle = "border-emerald-200 bg-emerald-50 text-emerald-800 font-medium";
                    } else if (isSelected) {
                      // Selected wrong option
                      optionStyle = "border-rose-200 bg-rose-50 text-rose-800 font-medium";
                    } else {
                      optionStyle = "border-gray-100 bg-white text-gray-400 opacity-60";
                    }
                  } else if (isSelected) {
                    optionStyle = "border-indigo-600 bg-indigo-50/80 text-indigo-900 font-medium ring-2 ring-indigo-600/10";
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      disabled={hasSubmittedAnswer}
                      id={`btn-opt-${idx}`}
                      className={`w-full flex items-start gap-3 p-4 border rounded-xl text-left text-xs sm:text-sm text-gray-700 transition-all focus:outline-none cursor-pointer ${optionStyle}`}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border text-xs ${
                        hasSubmittedAnswer && idx === activeQuestion.correctIndex
                          ? "bg-emerald-500 text-white border-transparent"
                          : hasSubmittedAnswer && isSelected
                          ? "bg-rose-500 text-white border-transparent"
                          : isSelected
                          ? "bg-indigo-600 text-white border-transparent"
                          : "bg-white border-gray-300 text-gray-500"
                      }`}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="font-sans leading-relaxed">{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Explanations & Next Steps */}
            {hasSubmittedAnswer && (
              <div className="p-4 bg-slate-50 border border-gray-100 rounded-xl space-y-2 animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  {selectedOptionIdx === activeQuestion.correctIndex ? (
                    <span className="text-xs font-semibold text-emerald-600 font-sans flex items-center gap-1">
                      <Check size={14} /> ¡Respuesta Correcta!
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-rose-600 font-sans flex items-center gap-1">
                      <X size={14} /> Respuesta Incorrecta
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-600 leading-relaxed font-sans">
                  {activeQuestion.explanation}
                </p>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex items-center justify-end pt-3">
              {!hasSubmittedAnswer ? (
                <button
                  onClick={handleConfirmAnswer}
                  disabled={selectedOptionIdx === null}
                  id="btn-confirm-answer"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 text-white font-display font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  Confirmar Respuesta
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  id="btn-next-question"
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-display font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  {currentQuestionIdx + 1 === questions.length ? "Finalizar Examen" : "Siguiente pregunta"}
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Finished State */
          <div className="p-6 sm:p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-indigo-50 border border-indigo-100/50 rounded-2xl flex items-center justify-center text-indigo-600 mx-auto shadow-sm">
              <Trophy size={40} className="stroke-[1.5]" />
            </div>

            <div className="space-y-2 max-w-sm mx-auto">
              <h3 className="font-display font-bold text-2xl text-gray-900">
                ¡Examen Terminado!
              </h3>
              <p className="text-indigo-600 font-display font-bold text-lg">
                Puntaje: {score} / {questions.length} respuestas correctas
              </p>
              <p className="text-xs text-gray-400 font-sans">
                Nivel de dificultad: {difficulty}
              </p>
            </div>

            <div className={`p-4 border rounded-xl text-left space-y-1.5 text-xs font-sans ${gradeMeta.colorClass}`}>
              <h4 className="font-bold flex items-center gap-1.5">
                <Award size={15} className={gradeMeta.iconColor} />
                {gradeMeta.title}
              </h4>
              <p className="leading-relaxed opacity-90">{gradeMeta.desc}</p>
            </div>

            <div className="pt-4 flex items-center justify-center gap-3">
              <button
                onClick={onClose}
                id="btn-quiz-finish-close"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-display font-medium rounded-xl text-xs transition-colors cursor-pointer shadow-sm"
              >
                Cerrar y ver temario
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
