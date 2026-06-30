import React from "react";
import { 
  GraduationCap, 
  FolderPlus, 
  BookOpen, 
  Plus, 
  Trash2, 
  Trophy, 
  FolderClosed,
  FileCheck2,
  Calendar
} from "lucide-react";
import { Notebook } from "../types";

interface SidebarProps {
  notebooks: Notebook[];
  activeNotebookId: string | null;
  onSelectNotebook: (id: string) => void;
  onCreateNewClick: () => void;
  onDeleteNotebook: (id: string, e: React.MouseEvent) => void;
  totalAttemptsCount: number;
}

export default function Sidebar({
  notebooks,
  activeNotebookId,
  onSelectNotebook,
  onCreateNewClick,
  onDeleteNotebook,
  totalAttemptsCount
}: SidebarProps) {
  return (
    <aside className="w-80 border-r border-slate-200 bg-white flex flex-col h-full shrink-0">
      {/* Header and Branding */}
      <div className="p-5 border-b border-slate-100 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
          <img src="/logo.png" alt="StudyIA Logo" className="w-full h-full object-contain" />
        </div>
        <div>
          <h1 className="font-display font-semibold text-slate-900 text-lg leading-tight tracking-tight">
            StudyIA
          </h1>
          <p className="text-[11px] font-sans text-slate-500 font-medium tracking-wide uppercase">
            Compañero de Estudio
          </p>
        </div>
      </div>

      {/* Button to Create New Notebook */}
      <div className="p-4">
        <button
          onClick={onCreateNewClick}
          id="btn-sidebar-create"
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 text-indigo-500 font-display font-medium rounded-xl text-sm transition-colors cursor-pointer border border-dashed border-indigo-200"
        >
          <Plus size={16} />
          Nuevo Cuaderno de Estudio
        </button>
      </div>

      {/* Notebook Section */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 font-sans tracking-wider uppercase">
              Mis Cuadernos ({notebooks.length})
            </span>
          </div>

          {notebooks.length === 0 ? (
            <div className="px-3 py-5 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
              <FolderClosed className="mx-auto text-slate-300 mb-2" size={24} />
              <p className="text-xs text-slate-400 font-medium font-sans">
                No tienes cuadernos creados aún. ¡Crea uno para comenzar!
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {notebooks.map((nb) => {
                const isActive = nb.id === activeNotebookId;
                return (
                  <div
                    key={nb.id}
                    onClick={() => onSelectNotebook(nb.id)}
                    className={`group relative flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all duration-200 ${
                      isActive
                        ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                        : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden pr-8">
                      <BookOpen
                        size={16}
                        className={`shrink-0 ${
                          isActive ? "text-white" : "text-slate-400 group-hover:text-slate-600"
                        }`}
                      />
                      <div className="truncate">
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          <p className={`text-sm font-sans font-medium truncate ${isActive ? "text-white" : "text-slate-800"}`}>
                            {nb.title}
                          </p>
                          {nb.type === "reader" && (
                            <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded shrink-0 uppercase tracking-wider font-sans ${
                              isActive 
                                ? "bg-white/25 text-white" 
                                : "bg-cyan-50 text-cyan-700 border border-cyan-100"
                            }`}>
                              Libro
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] truncate ${isActive ? "text-indigo-100" : "text-slate-400"}`}>
                          {nb.type === "reader" ? "Lectura original completa" : `${nb.sources.length} fuente${nb.sources.length !== 1 ? "s" : ""} o temas`}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={(e) => onDeleteNotebook(nb.id, e)}
                      id={`btn-del-${nb.id}`}
                      className={`absolute right-3 p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isActive
                          ? "hover:bg-indigo-600 text-white"
                          : "opacity-0 group-hover:opacity-100 hover:bg-slate-200 text-slate-400 hover:text-red-500"
                      }`}
                      title="Eliminar cuaderno"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Summary Footer Meta Stats */}
      <div className="mt-auto p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-500 shrink-0">
            <Trophy size={16} />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold font-sans tracking-wider uppercase block">
              Tu Progreso
            </span>
            <span className="text-xs font-sans text-slate-700 font-medium block">
              {totalAttemptsCount} Exámen{totalAttemptsCount !== 1 ? "es" : ""} rendido{totalAttemptsCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
