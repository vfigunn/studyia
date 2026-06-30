import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  Brain, 
  GraduationCap, 
  ChevronRight, 
  ArrowLeft, 
  Sparkles, 
  Play, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Trash2,
  ListRestart,
  BarChart2,
  Calendar,
  Layers,
  MessageSquare,
  ChevronDown,
  Menu,
  X
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import NotebookCreator from "./components/NotebookCreator";
import ModuleDetail from "./components/ModuleDetail";
import QuizEngine from "./components/QuizEngine";
import ChatTutor from "./components/ChatTutor";
import BookReader from "./components/BookReader";
import { Notebook, Module, QuizQuestion, QuizAttempt, ChatMessage, Course } from "./types";

export default function App() {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [showCreator, setShowCreator] = useState(true);
  const [notebookToDelete, setNotebookToDelete] = useState<string | null>(null);
  const [modulesWidth, setModulesWidth] = useState<"normal" | "narrow" | "collapsed">("normal");

  // Responsive collapsible states
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(true);

  // Auto responsive layout alignment on mount & resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
        setIsChatOpen(false);
      } else {
        setIsSidebarOpen(true);
        setIsChatOpen(true);
      }
    };
    handleResize(); // trigger initially
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Loading States
  const [isGeneratingCourse, setIsGeneratingCourse] = useState(false);
  const [isLoadingModuleContent, setIsLoadingModuleContent] = useState(false);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [isChatSending, setIsChatSending] = useState(false);

  // Active module & Quiz States
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<"syllabus" | "quiz">("syllabus");
  const [activeQuizDifficulty, setActiveQuizDifficulty] = useState<"Básico" | "Intermedio" | "Avanzado">("Intermedio");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  // Chat conversation state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [systemAlert, setSystemAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Load Notebooks from client-side dynamic LocalStorage (native persistent offline capability)
  useEffect(() => {
    try {
      const stored = localStorage.getItem("edu_notebooks_data");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotebooks(parsed);
          setActiveNotebookId(parsed[0].id);
          setShowCreator(false);
          
          if (parsed[0].course?.modules && parsed[0].course.modules.length > 0) {
            setActiveModuleId(parsed[0].course.modules[0].id);
          }
        }
      }
    } catch (e) {
      console.error("No se pudieron restaurar los apuntes locales:", e);
    }
  }, []);

  // Save changes to localstorage securely as state changes
  const saveToLocal = (updatedNotebooks: Notebook[]) => {
    try {
      localStorage.setItem("edu_notebooks_data", JSON.stringify(updatedNotebooks));
    } catch (e) {
      console.error("Error al guardar datos localmente:", e);
    }
  };

  // Find active notebook
  const activeNotebook = notebooks.find((nb) => nb.id === activeNotebookId) || null;
  // Find active module
  const activeModule = activeNotebook?.course?.modules.find((m) => m.id === activeModuleId) || null;

  // Initialize a new Notebook on submit
  const handleGenerateNotebook = async (notebookData: Omit<Notebook, "id" | "createdAt" | "quizAttempts"> & { type?: "study" | "reader" }) => {
    setIsGeneratingCourse(true);
    setSystemAlert(null);

    if (notebookData.type === "reader") {
      try {
        const newNotebook: Notebook = {
          id: "nb-" + Date.now(),
          title: notebookData.title || "Libro sin Título",
          description: notebookData.description || "Material de lectura original en modo E-Reader.",
          sources: notebookData.sources,
          textMaterial: notebookData.textMaterial,
          topic: notebookData.topic || "Lectura General",
          createdAt: new Date().toLocaleDateString("es-ES"),
          quizAttempts: [],
          type: "reader"
        };

        const updated = [newNotebook, ...notebooks];
        setNotebooks(updated);
        saveToLocal(updated);
        setActiveNotebookId(newNotebook.id);
        setShowCreator(false);
        setChatHistory([]); // reset chatbot thread
        setActiveModuleId(null);

        setSystemAlert({
          type: "success",
          text: `¡Libro "${newNotebook.title}" cargado con éxito para lectura cómoda en E-Reader!`,
        });
      } catch (error: any) {
        console.error(error);
        setSystemAlert({
          type: "error",
          text: `Error al cargar libro: ${error.message || "Por favor intente nuevamente."}`,
        });
      } finally {
        setIsGeneratingCourse(false);
      }
      return;
    }

    try {
      const response = await fetch("/api/generate-course", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textMaterial: notebookData.textMaterial,
          manualTopic: notebookData.topic,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Falla al compilar el plan de estudio");
      }

      const course: Course = await response.json();

      const newNotebook: Notebook = {
        id: "nb-" + Date.now(),
        title: course.title || notebookData.title,
        description: course.description || notebookData.description,
        sources: notebookData.sources,
        textMaterial: notebookData.textMaterial,
        topic: notebookData.topic,
        createdAt: new Date().toLocaleDateString("es-ES"),
        course: course,
        quizAttempts: [],
        type: "study"
      };

      const updated = [newNotebook, ...notebooks];
      setNotebooks(updated);
      saveToLocal(updated);
      setActiveNotebookId(newNotebook.id);
      setShowCreator(false);
      setChatHistory([]); // reset chatbot thread

      if (course.modules && course.modules.length > 0) {
        setActiveModuleId(course.modules[0].id);
      } else {
        setActiveModuleId(null);
      }

      setSystemAlert({
        type: "success",
        text: `¡Cuaderno "${newNotebook.title}" creado con éxito! Se han generado ${course.modules?.length || 0} módulos interactivos.`,
      });
    } catch (error: any) {
      console.error(error);
      setSystemAlert({
        type: "error",
        text: `Error al generar cuaderno: ${error.message || "Compruebe su conexión a internet o intente reduciendo el tamaño del material."}`,
      });
    } finally {
      setIsGeneratingCourse(false);
    }
  };

  // Generate detailed content for a specific Module onClick (Lazy loading for fast initial experience)
  const handleLoadModuleContent = async () => {
    if (!activeNotebook || !activeModule) return;
    setIsLoadingModuleContent(true);
    setSystemAlert(null);

    try {
      const response = await fetch("/api/generate-module-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textMaterial: activeNotebook.textMaterial,
          courseTitle: activeNotebook.course?.title,
          moduleTitle: activeModule.title,
          moduleSubtopics: activeModule.subtopics,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Falla al compilar los detalles del curso");
      }

      const generatedData = await response.json();

      // Update module structure in notebooks list
      const updatedNotebooks = notebooks.map((nb) => {
        if (nb.id === activeNotebook.id && nb.course) {
          const updatedModules = nb.course.modules.map((m) => {
            if (m.id === activeModuleId) {
              return {
                ...m,
                contentLoaded: true,
                contentMarkdown: generatedData.contentMarkdown,
                keyConcepts: generatedData.keyConcepts,
                flashcards: generatedData.flashcards,
              };
            }
            return m;
          });
          return {
            ...nb,
            course: {
              ...nb.course,
              modules: updatedModules,
            },
          };
        }
        return nb;
      });

      setNotebooks(updatedNotebooks);
      saveToLocal(updatedNotebooks);

      setSystemAlert({
        type: "success",
        text: `¡Contenidos de "${activeModule.title}" generados con éxito! Puedes alternar entre Teoría, Glosario y Memorizar con Flashcards.`,
      });
    } catch (error: any) {
      console.error(error);
      setSystemAlert({
        type: "error",
        text: `Error cargando módulo: ${error.message || "Por favor, vuelve a intentarlo en unos instantes."}`,
      });
    } finally {
      setIsLoadingModuleContent(false);
    }
  };

  // Trigger Quiz generation
  const handleOpenQuiz = async (difficulty: "Básico" | "Intermedio" | "Avanzado") => {
    if (!activeNotebook || !activeModule) return;
    setIsLoadingQuiz(true);
    setSystemAlert(null);
    setActiveQuizDifficulty(difficulty);

    try {
      const response = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textMaterial: activeNotebook.textMaterial,
          courseTitle: activeNotebook.course?.title,
          moduleTitle: activeModule.title,
          difficulty: difficulty,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "No se pudo generar el cuestionario dinámico");
      }

      const quizData = await response.json();
      setQuizQuestions(quizData.questions || []);
      setActiveMode("quiz");
    } catch (error: any) {
      console.error(error);
      setSystemAlert({
        type: "error",
        text: `Error al generar examen interactivo: ${error.message || "Intente con otro nivel o espere."}`,
      });
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  // Record completed quiz results to progress board
  const handleFinishQuiz = (score: number, total: number) => {
    if (!activeNotebook || !activeModule) return;

    const newAttempt: QuizAttempt = {
      id: "att-" + Date.now(),
      moduleId: activeModule.id,
      moduleTitle: activeModule.title,
      difficulty: activeQuizDifficulty,
      score: score,
      total: total,
      date: new Date().toLocaleDateString("es-ES") + " " + new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id === activeNotebook.id) {
        return {
          ...nb,
          quizAttempts: [newAttempt, ...nb.quizAttempts],
        };
      }
      return nb;
    });

    setNotebooks(updatedNotebooks);
    saveToLocal(updatedNotebooks);
    setSystemAlert({
      type: "success",
      text: `Has finalizado tu examen de "${activeModule.title}" con un puntaje de ${score}/${total} (Dificultad: ${activeQuizDifficulty}). ¡Buen esfuerzo!`,
    });
  };

  // Chat message submission using custom server API route
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !activeNotebook) return;

    const userMsg: ChatMessage = {
      id: "chat-" + Date.now(),
      role: "user",
      text: text,
      timestamp: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    };

    const newHistory = [...chatHistory, userMsg];
    setChatHistory(newHistory);
    setIsChatSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textMaterial: activeNotebook.textMaterial,
          courseTitle: activeNotebook.course?.title,
          currentModuleTitle: activeModule?.title || "Conceptos Generales",
          chatHistory: newHistory,
          userMessage: text,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "No se pudo obtener respuesta del chatbot");
      }

      const resData = await response.json();
      const assistantMsg: ChatMessage = {
        id: "chat-" + (Date.now() + 1),
        role: "assistant",
        text: resData.text,
        timestamp: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
      };

      setChatHistory([...newHistory, assistantMsg]);
    } catch (error: any) {
      console.error(error);
      const isApiKeyError = error.message && (
        error.message.includes("GEMINI_API_KEY") || 
        error.message.includes("API key") || 
        error.message.includes("clave de API")
      );
      
      const errorMsg: ChatMessage = {
        id: "chat-err-" + Date.now(),
        role: "assistant",
        text: isApiKeyError 
          ? `⚠️ Error de Configuración: ${error.message}`
          : `Mil disculpas, experimenté un error al conectarme con mis servidores: ${error.message || "Por favor reintenta en breve."}`,
        timestamp: "",
      };
      setChatHistory([...newHistory, errorMsg]);
    } finally {
      setIsChatSending(false);
    }
  };

  // Clear chat logs
  const handleClearHistory = () => {
    setChatHistory([]);
  };

  // Select another notebook
  const handleSelectNotebook = (id: string) => {
    setActiveNotebookId(id);
    setActiveMode("syllabus");
    setChatHistory([]); // Clear chat history to represent the fresh context of newly chosen Notebook
    setSystemAlert(null);
    setShowCreator(false);

    const chosen = notebooks.find((nb) => nb.id === id);
    if (chosen && chosen.course?.modules && chosen.course.modules.length > 0) {
      setActiveModuleId(chosen.course.modules[0].id);
    } else {
      setActiveModuleId(null);
    }
  };

  const handleDeleteNotebook = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotebookToDelete(id);
  };

  const confirmDeleteNotebook = () => {
    if (!notebookToDelete) return;
    const id = notebookToDelete;
    const updated = notebooks.filter((nb) => nb.id !== id);
    setNotebooks(updated);
    saveToLocal(updated);

    if (activeNotebookId === id) {
      if (updated.length > 0) {
        handleSelectNotebook(updated[0].id);
      } else {
        setActiveNotebookId(null);
        setShowCreator(true);
      }
    }
    setNotebookToDelete(null);
  };

  // Calculate accumulated score attempts counted
  const totalAttemptsCount = notebooks.reduce((acc, nb) => acc + nb.quizAttempts.length, 0);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      
      {/* Mobile Sidebar overlay backdrop */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 transition-opacity duration-200"
        />
      )}

      {/* Sidebar container wrapper */}
      <div className={`
        fixed inset-y-0 left-0 z-45 lg:static h-full transition-all duration-300 transform shrink-0
        ${isSidebarOpen 
          ? "translate-x-0 w-full sm:w-80 opacity-100" 
          : "-translate-x-full lg:translate-x-0 w-0 lg:w-0 overflow-hidden opacity-0 pointer-events-none"
        }
      `}>
        <Sidebar
          notebooks={notebooks}
          activeNotebookId={activeNotebookId}
          onSelectNotebook={(id) => {
            handleSelectNotebook(id);
            if (window.innerWidth < 1024) {
              setIsSidebarOpen(false);
            }
          }}
          onCreateNewClick={() => {
            setShowCreator(true);
            setSystemAlert(null);
            if (window.innerWidth < 1024) {
              setIsSidebarOpen(false);
            }
          }}
          onDeleteNotebook={handleDeleteNotebook}
          totalAttemptsCount={totalAttemptsCount}
        />
      </div>

      {/* Main Container Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Dynamic Nav Banner */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-1.5 sm:p-2 hover:bg-slate-100 active:bg-slate-200 text-slate-500 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
              title={isSidebarOpen ? "Ocultar herramientas" : "Mostrar herramientas"}
            >
              <Menu size={18} />
            </button>
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-sm sm:text-base text-indigo-900 font-display font-bold tracking-tight truncate max-w-[140px] sm:max-w-none">
              StudyIA
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {activeNotebook && !showCreator && (
              <button
                onClick={() => setIsChatOpen(!isChatOpen)}
                className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border flex items-center gap-1 sm:gap-1.5 cursor-pointer transition-all ${
                  isChatOpen
                    ? "bg-indigo-500 hover:bg-indigo-600 text-white border-indigo-500 shadow-sm"
                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700 hover:border-slate-300"
                }`}
                title={isChatOpen ? "Ocultar chat" : "Mostrar chat"}
              >
                <MessageSquare size={14} className="shrink-0" />
                <span className="font-sans font-semibold">{isChatOpen ? "Ocultar Chat" : "Compañero IA"}</span>
              </button>
            )}

            {!showCreator && (
              <button
                onClick={() => {
                  setShowCreator(true);
                  setSystemAlert(null);
                }}
                id="btn-recycler-new"
                className="text-[11px] sm:text-xs px-2.5 sm:px-3.5 py-1.5 sm:py-2 hover:bg-gray-100 text-gray-600 font-sans font-semibold rounded-xl border border-gray-200 cursor-pointer transition-colors"
                title="Generar otro cuaderno con distinto contenido"
              >
                + Nuevo Cuaderno
              </button>
            )}
            <span className="text-[10px] text-gray-400 font-medium font-sans hidden sm:inline">
              2026 UTC
            </span>
          </div>
        </header>

        {/* Global Notifications Panel */}
        {systemAlert && (
          <div className="mx-6 mt-4 p-4 rounded-xl text-xs sm:text-sm font-sans flex items-start gap-2.5 shadow-sm border animate-in fade-in slide-in-from-top-1 duration-200 bg-white">
            {systemAlert.type === "success" ? (
              <div className="bg-emerald-50 text-emerald-800 border-emerald-100 flex items-start gap-2 p-3 rounded-lg w-full">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                <p className="font-medium">{systemAlert.text}</p>
              </div>
            ) : (
              (() => {
                const isApiKeyError = systemAlert.text.includes("GEMINI_API_KEY") || 
                                     systemAlert.text.includes("API key") || 
                                     systemAlert.text.includes("clave de API") ||
                                     systemAlert.text.includes("configurada no es válida");
                
                if (isApiKeyError) {
                  return (
                    <div className="bg-amber-50 text-amber-950 border border-amber-200/60 flex flex-col gap-3.5 p-4 rounded-xl w-full">
                      <div className="flex items-start gap-2.5">
                        <HelpCircle size={20} className="text-amber-600 shrink-0 mt-0.5 animate-pulse" />
                        <div>
                          <h4 className="font-bold text-sm text-amber-950">¡Configuración Requerida de la Clave de API de Gemini!</h4>
                          <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                            Para poder interactuar con la Inteligencia Artificial y generar tus cuadernos de estudio, necesitas ingresar una Clave de API válida en el panel de control de la plataforma.
                          </p>
                        </div>
                      </div>
                      
                      <div className="bg-white/90 rounded-lg p-3.5 border border-amber-100 text-xs text-amber-900 space-y-2.5 font-sans shadow-xs">
                        <p className="font-semibold text-amber-950 flex items-center gap-1.5">
                          <span>💡 Pasos sencillos para solucionarlo:</span>
                        </p>
                        <ol className="list-decimal pl-4.5 space-y-1.5 text-amber-800">
                          <li>
                            Obtén una Clave de API gratuita en el sitio de <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="underline text-indigo-600 hover:text-indigo-800 font-bold">Google AI Studio</a>.
                          </li>
                          <li>
                            Abre la pestaña de <b>Settings (⚙️ Configuración / Secrets)</b> en la interfaz superior derecha o lateral de Google AI Studio.
                          </li>
                          <li>
                            Agrega una variable con el nombre exacto de: <code className="bg-amber-100/70 px-1.5 py-0.5 rounded font-mono text-amber-950 font-bold select-all">GEMINI_API_KEY</code>
                          </li>
                          <li>
                            Pega el valor de la clave que obtuviste (suele comenzar con <code className="bg-amber-100/70 px-1 py-0.5 rounded font-mono text-amber-950">AIzaSy</code> o <code className="bg-amber-100/70 px-1 py-0.5 rounded font-mono text-amber-950">AQ.</code>).
                          </li>
                          <li>
                            Presiona <b>Save / Guardar</b> y vuelve a intentar generar tu cuaderno de estudio.
                          </li>
                        </ol>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="bg-red-50 text-red-800 border-red-100 flex items-start gap-2 p-3 rounded-lg w-full">
                    <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                    <p className="font-medium">{systemAlert.text}</p>
                  </div>
                );
              })()
            )}
            <button
              onClick={() => setSystemAlert(null)}
              className="text-gray-400 hover:text-gray-600 shrink-0 cursor-pointer text-lg font-bold p-1 hover:bg-gray-100 rounded-lg transition-colors"
            >
              ×
            </button>
          </div>
        )}

        {/* Outer view swapper */}
        {showCreator ? (
          <div className="flex-1 overflow-y-auto">
            <NotebookCreator
              onGenerateNotebook={handleGenerateNotebook}
              isGenerating={isGeneratingCourse}
            />
          </div>
        ) : activeNotebook ? (
          <div className={`flex-1 flex flex-col lg:flex-row ${
            activeNotebook.type === "reader" ? "overflow-hidden" : "lg:overflow-hidden overflow-y-auto"
          }`}>
            
            {activeNotebook.type === "reader" ? (
              <BookReader notebook={activeNotebook} />
            ) : (
              /* CENTRAL COLUMN: Syllabus, Course syllabus or active quiz */
              <div className="flex-1 lg:overflow-y-auto p-4 sm:p-6 space-y-6">
              
              {activeMode === "quiz" ? (
                /* QUIZ ACTIVE SCREEN */
                <div className="space-y-4">
                  <button
                    onClick={() => setActiveMode("syllabus")}
                    id="btn-quiz-back"
                    className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-indigo-600 font-sans font-semibold cursor-pointer"
                  >
                    <ArrowLeft size={14} /> Volver al temario
                  </button>
                  <QuizEngine
                    questions={quizQuestions}
                    difficulty={activeQuizDifficulty}
                    moduleTitle={activeModule?.title || "Teoría General"}
                    onFinishQuiz={handleFinishQuiz}
                    onClose={() => setActiveMode("syllabus")}
                  />
                </div>
              ) : (
                /* SYLLABUS / STUDYING MODE SCREEN */
                <div className="space-y-6">
                  
                  {/* Notebook header indicator */}
                  <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-slate-900 text-indigo-200 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-sans">
                          Materia Activa
                        </span>
                        {activeNotebook.topic && (
                          <span className="text-xs text-indigo-600 font-semibold font-sans">
                            {activeNotebook.topic}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display font-bold text-xl sm:text-2xl text-gray-900 leading-tight">
                        {activeNotebook.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 font-sans">
                        {activeNotebook.description}
                      </p>
                    </div>

                    <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl shrink-0 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Clock size={16} />
                      </div>
                      <div className="text-xs">
                        <span className="text-gray-400 block tracking-wide uppercase text-[9px] font-bold">Creado el</span>
                        <span className="font-medium text-gray-700 font-mono block">{activeNotebook.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  {/* Vista y Ajustes de Distribución de Ventanas */}
                  <div className="bg-slate-50 border border-[#e5e7eb] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                      <span className="text-xs font-semibold text-gray-700 font-sans">
                        Distribución de Módulos:
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-gray-200">
                      <button
                        type="button"
                        onClick={() => setModulesWidth("normal")}
                        className={`px-3 py-1.5 rounded-md text-[11px] font-semibold font-sans cursor-pointer transition-all ${
                          modulesWidth === "normal"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                        }`}
                        title="Ancho original (1/3)"
                      >
                        Estándar (1/3)
                      </button>
                      <button
                        type="button"
                        onClick={() => setModulesWidth("narrow")}
                        className={`px-3 py-1.5 rounded-md text-[11px] font-semibold font-sans cursor-pointer transition-all ${
                          modulesWidth === "narrow"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                        }`}
                        title="Lista más angosta (1/4)"
                      >
                        Estrecho (1/4)
                      </button>
                      <button
                        type="button"
                        onClick={() => setModulesWidth("collapsed")}
                        className={`px-3 py-1.5 rounded-md text-[11px] font-semibold font-sans cursor-pointer transition-all ${
                          modulesWidth === "collapsed"
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                        }`}
                        title="Ocultar la lista de módulos para expandir teoría al máximo"
                      >
                        Ocultar Lista
                      </button>
                    </div>

                    {modulesWidth === "collapsed" && (
                      <button
                        type="button"
                        onClick={() => setModulesWidth("normal")}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-sans font-semibold cursor-pointer animate-pulse"
                      >
                        Mostrar módulos del curso →
                      </button>
                    )}
                  </div>

                  {/* Syllabus Modular List */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* Left side: Quick module selectors (Syllabus map) */}
                    <div className={`
                      space-y-2 transition-all duration-300
                      ${
                        modulesWidth === "normal"
                          ? "md:col-span-4"
                          : modulesWidth === "narrow"
                          ? "md:col-span-3"
                          : "hidden md:hidden"
                      }
                    `}>
                      <span className="text-xs font-semibold text-gray-400 font-sans tracking-widest uppercase block px-1 mb-1">
                        Syllabus del Curso ({activeNotebook.course?.modules.length || 0} módulos)
                      </span>
                      
                      <div className="space-y-2">
                        {activeNotebook.course?.modules.map((m) => {
                          const isSelected = m.id === activeModuleId;
                          return (
                            <button
                              key={m.id}
                              onClick={() => {
                                setActiveModuleId(m.id);
                                setSystemAlert(null);
                              }}
                              id={`mod-selector-${m.id}`}
                              className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                isSelected
                                  ? "bg-white border-indigo-600 shadow-md translate-x-1"
                                  : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/50"
                              }`}
                            >
                              <div className="space-y-1 pr-2 overflow-hidden font-sans">
                                <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest block font-sans">
                                  {m.id.toUpperCase()}
                                </span>
                                <h4 className="font-display font-semibold text-xs sm:text-sm text-gray-800 line-clamp-1">
                                  {m.title}
                                </h4>
                                <p className="text-[10px] text-gray-400 font-sans line-clamp-1">
                                  {m.description}
                                </p>
                              </div>
                              <ChevronRight size={14} className={isSelected ? "text-indigo-600 font-bold" : "text-gray-300"} />
                            </button>
                          );
                        })}
                      </div>

                      {/* Display historic attempts summary */}
                      {activeNotebook.quizAttempts.length > 0 && (
                        <div className="bg-white border border-[#e5e7eb] rounded-2xl p-4 space-y-3 shadow-sm mt-6">
                          <span className="text-[10px] font-bold text-gray-400 tracking-wider font-sans uppercase block">
                            Historial de Evaluaciones ({activeNotebook.quizAttempts.length})
                          </span>
                          <div className="space-y-1.5 max-h-40 overflow-y-auto">
                            {activeNotebook.quizAttempts.map((att) => (
                              <div key={att.id} className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex items-center justify-between text-xs font-sans">
                                <div className="space-y-0.5 truncate pr-2">
                                  <p className="font-semibold text-gray-700 truncate">{att.moduleTitle}</p>
                                  <div className="flex items-center gap-1.5 text-[9px] text-gray-400">
                                    <span className="font-medium text-indigo-600">{att.difficulty}</span>
                                    <span>•</span>
                                    <span className="font-mono">{att.date}</span>
                                  </div>
                                </div>
                                <span className={`text-[12px] font-bold px-2 py-0.5 rounded-md shrink-0 block text-center font-mono ${
                                  att.score / att.total >= 0.8
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                                    : att.score / att.total >= 0.5
                                    ? "bg-amber-50 text-amber-800 border border-amber-100"
                                    : "bg-red-50 text-red-800 border border-red-100"
                                }`}>
                                  {att.score}/{att.total}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right side: Detailed Module study pane */}
                    <div className={`
                      transition-all duration-300
                      ${
                        modulesWidth === "normal"
                          ? "md:col-span-8"
                          : modulesWidth === "narrow"
                          ? "md:col-span-9"
                          : "md:col-span-12"
                      }
                    `}>
                      {activeModule ? (
                        <ModuleDetail
                          module={activeModule}
                          courseTitle={activeNotebook.course?.title || activeNotebook.title}
                          onLoadContent={handleLoadModuleContent}
                          isLoading={isLoadingModuleContent}
                          onOpenQuiz={handleOpenQuiz}
                        />
                      ) : (
                        <div className="bg-white border border-gray-100 rounded-xl p-8 text-center text-gray-400">
                          Selecciona un módulo a la izquierda para comenzar.
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}
            </div>
            )}

            {/* ADJACENT INTERACTIVE COMPANION COLUMN: Aura, the AI Study assistant chat */}
            {isChatOpen && (
              <div className="fixed lg:static inset-y-0 right-0 z-45 lg:z-auto w-full sm:w-80 md:w-96 lg:w-96 border-l lg:border-t-0 border-[#e5e7eb] bg-white flex flex-col shrink-0 shadow-2xl lg:shadow-none animate-in slide-in-from-right duration-200">
                <div className="p-4 border-b border-[#f3f4f6] bg-slate-50/50 flex items-center justify-between shrink-0">
                  <span className="text-xs font-bold text-gray-500 font-sans uppercase tracking-wider flex items-center gap-1">
                    <MessageSquare size={13} className="text-indigo-600" />
                    Compañero IA de Estudio
                  </span>
                  <button
                    onClick={() => setIsChatOpen(false)}
                    className="p-1 hover:bg-gray-100 text-gray-400 hover:text-gray-650 rounded-lg cursor-pointer transition-colors"
                    title="Minimizar chat"
                  >
                    <X size={14} />
                  </button>
                </div>
                
                <div className="p-4 flex-1 overflow-visible">
                  <ChatTutor
                    courseTitle={activeNotebook.course?.title || activeNotebook.title}
                    activeModuleTitle={activeModule ? activeModule.title : null}
                    chatHistory={chatHistory}
                    onSendMessage={handleSendMessage}
                    onClearHistory={handleClearHistory}
                    isSending={isChatSending}
                  />
                </div>
              </div>
            )}

          </div>
        ) : (
          <div className="p-8 text-center">
            <span className="text-gray-400">Ningún cuaderno activo. Por favor crea uno arriba.</span>
          </div>
        )}
      </main>

      {/* Floating global loading indicator for quiz generation */}
      {isLoadingQuiz && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-xl border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Sparkles className="animate-pulse text-amber-500" size={28} />
            </div>
            <h3 className="font-display font-semibold text-gray-800 text-sm">
              Generando examen personalizado de 5 preguntas...
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-mono">
              Componiendo opciones y explicaciones didácticas
            </p>
          </div>
        </div>
      )}

      {/* Custom modal to confirm notebook deletion (bypasses iframe web window.confirm block) */}
      {notebookToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center shadow-xl border border-gray-100 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Trash2 className="stroke-[2]" size={22} />
            </div>
            <h3 className="font-display font-semibold text-gray-900 text-sm">
              ¿Eliminar cuaderno de estudio?
            </h3>
            <p className="text-xs text-gray-500 mt-2">
              Estás a punto de eliminar permanentemente el cuaderno:
              <span className="block font-medium text-gray-800 mt-1 italic">
                "{notebooks.find(n => n.id === notebookToDelete)?.title || 'Este cuaderno'}"
              </span>
            </p>
            <div className="flex gap-2 mt-5">
              <button
                type="button"
                onClick={() => setNotebookToDelete(null)}
                className="flex-1 py-2 px-3 border border-gray-200 font-medium font-sans rounded-xl text-xs text-gray-500 hover:bg-gray-50 active:bg-gray-100 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteNotebook}
                className="flex-1 py-2 px-3 bg-red-600 hover:bg-red-700 active:bg-red-800 font-medium font-sans rounded-xl text-xs text-white transition-colors cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
