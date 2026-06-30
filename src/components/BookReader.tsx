import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  Minimize2, 
  Type, 
  Search, 
  Bookmark, 
  FileText, 
  ArrowLeft,
  Settings,
  HelpCircle,
  Eye,
  BookmarkCheck
} from "lucide-react";
import { Notebook } from "../types";

interface BookReaderProps {
  notebook: Notebook;
}

export default function BookReader({ notebook }: BookReaderProps) {
  // Split content into reader-friendly pages (approx 2200 characters split nicely on paragraphs)
  const [pages, setPages] = useState<string[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);
  
  // Theme settings (Default to warm eye-friendly sepia)
  const [theme, setTheme] = useState<"sepia" | "light" | "dark">("sepia");
  const [fontSize, setFontSize] = useState<"normal" | "large" | "xlarge">("large");
  const [fontFamily, setFontFamily] = useState<"serif" | "sans" | "mono">("serif");
  
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ page: number; snippet: string }[]>([]);
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [searchHighlightTerm, setSearchHighlightTerm] = useState("");

  // Input jumper
  const [pageInput, setPageInput] = useState("");

  // Split text into pages when textMaterial changes
  useEffect(() => {
    const text = notebook.textMaterial || "";
    if (!text.trim()) {
      setPages(["Este libro no contiene texto para leer."]);
      return;
    }

    let tempPages: string[] = [];

    // Support multiple common explicit page separators including:
    // \x0c (form feed character), \f string representation, [PAGE], [PAGE_BREAK], ---PAGE---, [PAGINA], ===PAGE===
    const pageSeparatorRegex = /[ \t]*\x0c[ \t]*|\n\s*\[PAGINA\]\s*\n|\n\s*\[PAGE\]\s*\n|\n\s*\[PAGE_BREAK\]\s*\n|\n\s*---PAGE---\s*\n|\n\s*===PAGE===\s*\n/i;

    if (pageSeparatorRegex.test(text)) {
      tempPages = text.split(pageSeparatorRegex)
        .map(page => page.trim())
        .filter(page => page.length > 0);
    } else if (text.includes("\f")) {
      tempPages = text.split("\f")
        .map(page => page.trim())
        .filter(page => page.length > 0);
    } else {
      // Split text sensibly by paragraphs, aiming for ~2200 chars per page
      const paragraphs = text.split("\n");
      let currentPage = "";

      for (const para of paragraphs) {
        if ((currentPage + "\n" + para).length > 2200) {
          if (currentPage.trim()) {
            tempPages.push(currentPage.trim());
          }
          currentPage = para;
        } else {
          currentPage = currentPage ? currentPage + "\n" + para : para;
        }
      }
      if (currentPage.trim()) {
        tempPages.push(currentPage.trim());
      }
    }

    if (tempPages.length === 0) {
      tempPages.push(text);
    }

    setPages(tempPages);

    // Retrieve saved bookmark for this notebook ID
    try {
      const savedBookmark = localStorage.getItem(`bookmark_nb_${notebook.id}`);
      if (savedBookmark) {
        const pageIdx = parseInt(savedBookmark, 10);
        if (pageIdx >= 0 && pageIdx < tempPages.length) {
          setCurrentPageIndex(pageIdx);
          setPageInput((pageIdx + 1).toString());
        } else {
          setCurrentPageIndex(0);
          setPageInput("1");
        }
      } else {
        setCurrentPageIndex(0);
        setPageInput("1");
      }
    } catch (e) {
      setCurrentPageIndex(0);
      setPageInput("1");
    }
  }, [notebook.id, notebook.textMaterial]);

  // Keep page input in sync
  useEffect(() => {
    setPageInput((currentPageIndex + 1).toString());
  }, [currentPageIndex]);

  // Handle escape key press to close fullscreen modal easily
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullScreen) {
        setIsFullScreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullScreen]);

  // Handle full screen body overflow scroll blocking
  useEffect(() => {
    if (isFullScreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isFullScreen]);

  const toggleFullScreen = () => {
    setIsFullScreen(!isFullScreen);
  };

  // Handle Keyboard left/right arrows to turn pages
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in search bar or page jumper
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
        return;
      }
      if (e.key === "ArrowRight") {
        handleNextPage();
      } else if (e.key === "ArrowLeft") {
        handlePrevPage();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pages, currentPageIndex]);

  const handleNextPage = () => {
    if (currentPageIndex < pages.length - 1) {
      const nextIdx = currentPageIndex + 1;
      setCurrentPageIndex(nextIdx);
      saveBookmark(nextIdx);
    }
  };

  const handlePrevPage = () => {
    if (currentPageIndex > 0) {
      const prevIdx = currentPageIndex - 1;
      setCurrentPageIndex(prevIdx);
      saveBookmark(prevIdx);
    }
  };

  const handlePageJump = (index: number) => {
    if (index >= 0 && index < pages.length) {
      setCurrentPageIndex(index);
      saveBookmark(index);
    }
  };

  const saveBookmark = (index: number) => {
    try {
      localStorage.setItem(`bookmark_nb_${notebook.id}`, index.toString());
    } catch (e) {
      console.error("No se pudo guardar el marcapáginas local:", e);
    }
  };

  // Trigger search on all pages for query match
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchHighlightTerm("");
      return;
    }

    const matches: { page: number; snippet: string }[] = [];
    const lowerQuery = searchQuery.toLowerCase();
    
    pages.forEach((pText, idx) => {
      if (pText.toLowerCase().includes(lowerQuery)) {
        // Build a snippet around the match
        const foundIndex = pText.toLowerCase().indexOf(lowerQuery);
        const start = Math.max(0, foundIndex - 40);
        const end = Math.min(pText.length, foundIndex + lowerQuery.length + 40);
        let snippet = pText.slice(start, end).replace(/\n/g, " ");
        if (start > 0) snippet = "..." + snippet;
        if (end < pText.length) snippet = snippet + "...";
        
        matches.push({
          page: idx,
          snippet: snippet
        });
      }
    });

    setSearchResults(matches);
    setSearchHighlightTerm(searchQuery);
  };

  // Helper to highlight terms on active page
  const highlightText = (text: string, term: string) => {
    if (!term || !text) return text;
    const parts = text.split(new RegExp(`(${term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === term.toLowerCase() ? (
            <mark key={i} className="bg-amber-200 dark:bg-yellow-700 dark:text-amber-100 rounded-sm px-0.5 animate-pulse font-medium">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const parsePageBlocks = (pageText: string) => {
    if (!pageText) return [];
    
    // Split by lines to analyze structure
    const lines = pageText.split("\n");
    const blocks: { type: "chapter_num" | "chapter_title" | "quote" | "paragraph"; text: string; author?: string }[] = [];
    
    let currentParagraphLines: string[] = [];

    const flushParagraph = () => {
      if (currentParagraphLines.length > 0) {
        blocks.push({
          type: "paragraph",
          text: currentParagraphLines.join(" ").replace(/\s+/g, " ").trim()
        });
        currentParagraphLines = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        flushParagraph();
        continue;
      }

      const isShort = line.length < 55;
      const isUpperCase = line === line.toUpperCase() && /[A-Z]/.test(line);
      const isNumeric = /^\d+$/.test(line);

      // 1. Chapter Number
      if (isNumeric && isShort && currentParagraphLines.length === 0) {
        flushParagraph();
        blocks.push({ type: "chapter_num", text: line });
      } 
      // 2. Chapter Title
      else if (isUpperCase && isShort && currentParagraphLines.length === 0) {
        flushParagraph();
        blocks.push({ type: "chapter_title", text: line });
      } 
      // 3. Right-Aligned Quote
      else if (isShort && (line.startsWith("“") || line.startsWith('"') || line.endsWith("”") || line.endsWith('"') || lines[i].startsWith("    ") || lines[i].startsWith("\t"))) {
        flushParagraph();
        let author = "";
        // Look ahead for potential quote author
        if (i + 1 < lines.length) {
          const nextLine = lines[i+1].trim();
          const isNextShort = nextLine.length < 55;
          const isNextUpper = nextLine === nextLine.toUpperCase() && /[A-Z]/.test(nextLine);
          if (isNextShort && (isNextUpper || nextLine.startsWith("—") || nextLine.startsWith("-"))) {
            author = nextLine;
            i++; // skip next line
          }
        }
        blocks.push({ type: "quote", text: line, author });
      } 
      // 4. Regular paragraph text block accumulators
      else {
        currentParagraphLines.push(line);
      }
    }
    flushParagraph();
    return blocks;
  };

  const renderPageBlocks = (pageText: string) => {
    const blocks = parsePageBlocks(pageText);

    const colors = {
      sepia: {
        num: "text-[#8a4f15]",
        title: "text-[#2a1d0f]",
        quote: "text-[#66523c]",
        author: "text-[#806950]",
        border: "border-[#d8be92]",
        para: "text-[#352617]",
        dropcap: "text-[#8a4f15]"
      },
      dark: {
        num: "text-indigo-400",
        title: "text-slate-100",
        quote: "text-slate-400",
        author: "text-slate-500",
        border: "border-indigo-500/30",
        para: "text-slate-200",
        dropcap: "text-indigo-400"
      },
      light: {
        num: "text-indigo-600",
        title: "text-gray-900",
        quote: "text-gray-500",
        author: "text-gray-400",
        border: "border-indigo-500/20",
        para: "text-gray-800",
        dropcap: "text-indigo-600"
      },
    }[theme];

    if (blocks.length === 0) {
      return (
        <p 
          className={`text-justify leading-relaxed sm:leading-loose tracking-normal ${colors.para} ${
            fontFamily === "serif" ? "font-serif" : fontFamily === "mono" ? "font-mono" : "font-sans"
          }`}
          style={{ textAlign: "justify", textJustify: "inter-word" }}
        >
          {highlightText(pageText, searchHighlightTerm)}
        </p>
      );
    }

    let hasSeenChapterTitle = false;
    let paragraphIndex = 0;

    return (
      <div className="space-y-6 sm:space-y-8 flex flex-col justify-start pb-6">
        {blocks.map((block, idx) => {
          if (block.type === "chapter_title" || block.type === "chapter_num") {
            hasSeenChapterTitle = true;
          }

          switch (block.type) {
            case "chapter_num":
              return (
                <div key={idx} className={`text-center font-serif text-lg sm:text-xl tracking-widest font-bold mt-8 mb-2 opacity-80 shrink-0 ${colors.num}`}>
                  {highlightText(block.text, searchHighlightTerm)}
                </div>
              );
            case "chapter_title":
              return (
                <h2 key={idx} className={`text-center font-serif text-xl sm:text-2xl font-bold tracking-wider uppercase mt-2 mb-10 sm:mb-14 leading-snug shrink-0 ${colors.title}`}>
                  {highlightText(block.text, searchHighlightTerm)}
                </h2>
              );
            case "quote":
              return (
                <div key={idx} className={`ml-auto w-full max-w-sm sm:max-w-md text-right pr-4 sm:pr-8 my-8 italic space-y-2 shrink-0 border-r-2 ${colors.border} pl-4 ${colors.quote}`}>
                  <p className="text-sm sm:text-base leading-relaxed">
                    {highlightText(block.text, searchHighlightTerm)}
                  </p>
                  {block.author && (
                    <p className={`text-[11px] sm:text-xs tracking-wider uppercase font-semibold ${colors.author}`}>
                      — {highlightText(block.author, searchHighlightTerm)}
                    </p>
                  )}
                </div>
              );
            case "paragraph":
            default: {
              const currentParaIndex = paragraphIndex;
              paragraphIndex++;
              
              // In physical books, the first paragraph of a chapter or page does NOT have an indent,
              // but standard subsequent paragraphs have a deep indent. Let's replicate this perfectly!
              const isFirstParagraph = currentParaIndex === 0 && !hasSeenChapterTitle;
              const isChapterFirstParagraph = hasSeenChapterTitle && currentParaIndex === 0;
              const shouldIndent = !isFirstParagraph && !isChapterFirstParagraph;

              // Render elegant drop cap for the first paragraph if it's the chapter start/first paragraph
              if ((isFirstParagraph || isChapterFirstParagraph) && block.text.length > 60 && fontFamily === "serif") {
                const firstChar = block.text.charAt(0);
                const remainingText = block.text.slice(1);
                return (
                  <p 
                    key={idx} 
                    className={`text-justify leading-relaxed sm:leading-loose tracking-normal font-serif ${colors.para}`}
                    style={{ textAlign: "justify", textJustify: "inter-word" }}
                  >
                    <span className={`float-left text-4xl sm:text-5xl font-bold font-serif leading-[0.8] mr-2.5 mt-1 select-none ${colors.dropcap}`}>
                      {firstChar}
                    </span>
                    {highlightText(remainingText, searchHighlightTerm)}
                  </p>
                );
              }

              return (
                <p 
                  key={idx} 
                  className={`
                    text-justify leading-relaxed sm:leading-loose tracking-normal ${colors.para}
                    ${shouldIndent ? "indent-8 sm:indent-12" : "indent-0"}
                    ${fontFamily === "serif" ? "font-serif" : fontFamily === "mono" ? "font-mono" : "font-sans"}
                  `}
                  style={{ textAlign: "justify", textJustify: "inter-word" }}
                >
                  {highlightText(block.text, searchHighlightTerm)}
                </p>
              );
            }
          }
        })}
      </div>
    );
  };

  const textPercentage = pages.length > 1 
    ? Math.round((currentPageIndex / (pages.length - 1)) * 100) 
    : 100;

  const element = (
    <div className={`
      flex-1 h-full min-h-0 flex flex-col overflow-hidden transition-all duration-300 relative
      ${
        theme === "sepia"
          ? "bg-[#faf6eb] text-[#3e2e1c]"
          : theme === "dark"
          ? "bg-[#090d16] text-slate-200"
          : "bg-white text-gray-900 border border-gray-100"
      }
      ${isFullScreen ? "rounded-2xl shadow-xl" : ""}
    `}>
      {/* Control panel header */}
      <div className={`
        px-4 py-3 border-b flex flex-col md:flex-row md:items-center justify-between gap-3 font-sans
        ${
          theme === "sepia"
            ? "border-[#ebdcb9] bg-[#faf5e5]"
            : theme === "dark"
            ? "border-slate-900 bg-slate-950"
            : "border-gray-100 bg-gray-50/70"
        }
      `}>
        {/* App Title & Page state */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
            <FileText size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                Modo E-Reader Lectura
              </span>
              <span className="text-gray-300">•</span>
              <span className="text-[11px] font-medium opacity-75">
                {notebook.sources.length > 0 ? notebook.sources[0].name : "Libro cargado"}
              </span>
            </div>
            <h3 className="font-display font-bold text-xs sm:text-sm line-clamp-1">
              {notebook.title}
            </h3>
          </div>
        </div>

        {/* E-reader responsive tools */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Find Button */}
          <button
            type="button"
            onClick={() => setShowSearchPanel(!showSearchPanel)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold font-sans flex items-center gap-1.5 cursor-pointer transition-all ${
              showSearchPanel 
                ? "bg-indigo-600 text-white" 
                : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
            }`}
          >
            <Search size={13} />
            <span className="hidden sm:inline">Buscar</span>
          </button>

          {/* Theme background buttons */}
          <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setTheme("sepia")}
              className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-all ${
                theme === "sepia" 
                  ? "bg-orange-100 text-orange-950 border border-orange-200 font-bold" 
                  : "opacity-70 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              Sepia
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-all ${
                theme === "light" 
                  ? "bg-white text-gray-900 border border-gray-200 font-bold shadow-2xs" 
                  : "opacity-70 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              Claro
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-all ${
                theme === "dark" 
                  ? "bg-slate-900 text-white border border-slate-800 font-bold" 
                  : "opacity-70 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              Oscuro
            </button>
          </div>

          {/* Font typographies selector */}
          <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setFontFamily("serif")}
              className={`px-2 py-1 rounded cursor-pointer transition-all font-serif ${
                fontFamily === "serif" ? "bg-slate-900 text-white" : "opacity-70"
              }`}
            >
              Serif
            </button>
            <button
              type="button"
              onClick={() => setFontFamily("sans")}
              className={`px-2 py-1 rounded cursor-pointer transition-all font-sans ${
                fontFamily === "sans" ? "bg-slate-900 text-white" : "opacity-70"
              }`}
            >
              Sans
            </button>
            <button
              type="button"
              onClick={() => setFontFamily("mono")}
              className={`px-2 py-1 rounded cursor-pointer transition-all font-mono text-[10px] ${
                fontFamily === "mono" ? "bg-slate-900 text-white" : "opacity-70"
              }`}
            >
              Mono
            </button>
          </div>

          {/* Font sizes indicator */}
          <div className="flex items-center gap-0.5 bg-black/5 dark:bg-white/5 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setFontSize("normal")}
              className={`px-1.5 py-1 text-xs cursor-pointer rounded ${fontSize === "normal" ? "bg-slate-900 text-white" : "opacity-70"}`}
              title="Letra Normal"
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontSize("large")}
              className={`px-1.5 py-1 text-xs cursor-pointer rounded ${fontSize === "large" ? "bg-slate-900 text-white text-sm" : "opacity-70"}`}
              title="Letra Grande"
            >
              A+
            </button>
            <button
              type="button"
              onClick={() => setFontSize("xlarge")}
              className={`px-1.5 py-1 text-xs cursor-pointer rounded ${fontSize === "xlarge" ? "bg-slate-900 text-white text-base" : "opacity-70"}`}
              title="Letra Extra Grande"
            >
              A++
            </button>
          </div>

          {/* Toggle Full Screen */}
          <button
            type="button"
            onClick={toggleFullScreen}
            className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 text-gray-500 hover:text-gray-800 dark:text-gray-300 dark:hover:text-white transition-colors cursor-pointer"
            title={isFullScreen ? "Salir de Pantalla Completa" : "Pantalla Completa de Lectura"}
          >
            {isFullScreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Floating or Docked Search Panel */}
      {showSearchPanel && (
        <div className={`
          border-b p-4 flex flex-col gap-2 transition-all duration-200 font-sans
          ${
            theme === "sepia"
              ? "bg-[#faf0d5] border-[#e6d09e]"
              : theme === "dark"
              ? "bg-slate-900 border-slate-800"
              : "bg-gray-50 border-gray-200"
          }
        `}>
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar frase, definición o palabra clave..."
              className={`
                flex-grow px-3 py-1.5 rounded-lg text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500
                ${
                  theme === "dark"
                    ? "bg-slate-950 text-white border-slate-800"
                    : "bg-white text-gray-900 border-gray-300"
                }
              `}
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg font-sans shadow-xs cursor-pointer"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchResults([]);
                setSearchQuery("");
                setSearchHighlightTerm("");
                setShowSearchPanel(false);
              }}
              className="px-2 py-1.5 text-xs text-gray-500 hover:text-red-500"
            >
              Cerrar
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="space-y-1.5 mt-2 max-h-32 overflow-y-auto">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                Resultados ({searchResults.length} coincidencias)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {searchResults.map((res, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => handlePageJump(res.page)}
                    className={`
                      text-left p-1.5 rounded-lg text-[10.5px] font-sans border flex flex-col gap-0.5 hover:border-indigo-400 cursor-pointer
                      ${
                        theme === "dark"
                          ? "bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-300"
                          : "bg-white hover:bg-indigo-50/55 border-gray-200 text-gray-600"
                      }
                      ${currentPageIndex === res.page ? "border-indigo-500" : ""}
                    `}
                  >
                    <span className="font-bold text-[9px] text-indigo-500">Pág. {res.page + 1}</span>
                    <span className="truncate italic">"{res.snippet}"</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {searchQuery && searchResults.length === 0 && (
            <span className="text-[10px] text-gray-400 italic block mt-1">
              No se encontraron coincidencias en este libro.
            </span>
          )}
        </div>
      )}

      {/* Main book pages canvas - beautifully centered */}
      <div className="flex-1 overflow-hidden flex flex-col justify-center min-h-0 p-2 sm:p-4">
        <div className={`
          w-full max-w-3xl mx-auto h-full flex flex-col justify-between py-4 sm:py-6 px-4 sm:px-10 md:px-16 lg:px-20 rounded-2xl shadow-xs border min-h-0
          ${
            theme === "sepia"
              ? "bg-[#faf6eb] border-gray-200"
              : theme === "dark"
              ? "bg-[#090d16] border-slate-900"
              : "bg-white border-gray-150"
          }
        `}>
          {/* Page Top Margins */}
          <div className={`flex items-center justify-between opacity-60 text-[10px] font-medium font-mono uppercase tracking-widest pb-2 border-b border-black/5 dark:border-white/5 select-none shrink-0 ${
            theme === "sepia" ? "text-[#73532c]" : theme === "dark" ? "text-slate-400" : "text-gray-500"
          }`}>
            <span>{notebook.title}</span>
            <div className="flex items-center gap-1.55">
              <BookmarkCheck size={11} className="text-indigo-500 inline shrink-0" />
              <span>{notebook.sources.length > 0 ? notebook.sources[0].name.slice(0, 20) : "E-Book"}</span>
            </div>
          </div>

          {/* Book Content block */}
          <div className={`
            my-4 font-sans flex-1 overflow-y-auto overflow-x-hidden break-words select-text pr-1 scrollbar-thin
            ${
              fontFamily === "serif"
                ? "font-serif tracking-normal"
                : fontFamily === "mono"
                ? "font-mono text-xs sm:text-xs"
                : "font-sans tracking-wide"
            }
            ${
              fontSize === "normal"
                ? "text-sm sm:text-base"
                : fontSize === "large"
                ? "text-base sm:text-lg"
                : "text-lg sm:text-xl"
            }
          `}>
            {renderPageBlocks(pages[currentPageIndex] || "")}
          </div>

          {/* Centered Page Numbering matching physical books */}
          <div className={`text-center font-serif text-xs opacity-75 tracking-widest py-2 shrink-0 select-none border-b border-black/5 dark:border-white/5 ${
            theme === "sepia" ? "text-[#8a6a42]" : theme === "dark" ? "text-slate-400" : "text-gray-500"
          }`}>
            Página {currentPageIndex + 1}
          </div>

          {/* Page Footer and Book Percentage progress bar */}
          <div className="space-y-4 pt-4 border-t border-black/5 dark:border-white/5 select-none">
            {/* Slider and turning controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-sans text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={currentPageIndex === 0}
                  className="p-1.5 rounded-lg border bg-black/5 hover:bg-black/10 dark:bg-white/5 hover:dark:bg-white/10 disabled:opacity-40 select-none cursor-pointer transition-colors"
                  title="Página Anterior (Flecha Izquierda)"
                >
                  <ChevronLeft size={16} />
                </button>

                <div className="flex items-center gap-1 font-mono text-xs font-semibold">
                  <span>Pág. </span>
                  <input
                    type="text"
                    value={pageInput}
                    onChange={(e) => {
                      setPageInput(e.target.value);
                    }}
                    onBlur={() => {
                      const value = parseInt(pageInput, 10);
                      if (!isNaN(value) && value >= 1 && value <= pages.length) {
                        handlePageJump(value - 1);
                      } else {
                        setPageInput((currentPageIndex + 1).toString());
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const value = parseInt(pageInput, 10);
                        if (!isNaN(value) && value >= 1 && value <= pages.length) {
                          handlePageJump(value - 1);
                          e.currentTarget.blur();
                        }
                      }
                    }}
                    className={`w-10 text-center rounded py-0.5 border text-xs leading-none font-bold ${
                      theme === "dark" 
                        ? "bg-slate-900 border-slate-700 text-white" 
                        : "bg-white border-gray-300 text-gray-800"
                    }`}
                  />
                  <span> de {pages.length}</span>
                </div>

                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPageIndex === pages.length - 1}
                  className="p-1.5 rounded-lg border bg-black/5 hover:bg-black/10 dark:bg-white/5 hover:dark:bg-white/10 disabled:opacity-40 select-none cursor-pointer transition-colors"
                  title="Página Siguiente (Flecha Derecha)"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Slider for quick scrubbing */}
              <div className="flex items-center gap-2 max-w-xs flex-grow font-sans">
                <span className="text-[10px] font-bold opacity-60">Fregado:</span>
                <input
                  type="range"
                  min="0"
                  max={pages.length - 1}
                  value={currentPageIndex}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value, 10);
                    handlePageJump(idx);
                  }}
                  className="flex-grow accent-indigo-600 h-1 rounded-lg bg-gray-200 dark:bg-slate-800 opacity-80 cursor-pointer"
                />
                <span className="font-mono text-[11px] font-bold opacity-80">{textPercentage}%</span>
              </div>
            </div>

            {/* Quick reading help tip */}
            <div className="flex items-center justify-between text-[9px] opacity-40 font-semibold font-sans uppercase tracking-wider">
              <span>Usa las flechas ← y → del teclado para pasar hojas cómodamente</span>
              <span>Marcapáginas guardado automáticamente</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isFullScreen) {
    const modalElement = (
      <div 
        id="reading-mode-modal"
        className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 md:p-8 animate-in fade-in duration-200 cursor-default overflow-hidden select-none"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setIsFullScreen(false);
          }
        }}
      >
        <div className="w-full max-w-4xl h-full max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200 relative overflow-hidden">
          {/* Handy absolute close button on top right of modal overlay */}
          <button
            type="button"
            onClick={() => setIsFullScreen(false)}
            className="absolute -top-3 -right-3 md:-top-4 md:-right-4 w-8 h-8 rounded-full bg-slate-900 text-white hover:bg-indigo-600 flex items-center justify-center shadow-lg transition-transform hover:scale-105 z-50 cursor-pointer border border-white/20 text-xs font-bold leading-none"
            title="Cerrar Modo Lectura (ESC)"
          >
            ×
          </button>
          <div className="w-full h-full flex flex-col overflow-hidden rounded-2xl shadow-2xl">
            {element}
          </div>
        </div>
      </div>
    );
    return createPortal(modalElement, document.body);
  }

  return element;
}
