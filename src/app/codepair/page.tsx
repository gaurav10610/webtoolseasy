"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  CodePairClient,
  CodePairStatus,
  RemoteCursorState,
} from "@/lib/codepair/codePairClient";
import { P2PPersistence } from "@/lib/p2p/p2pState";
import { P2PConnectionHeader } from "@/components/p2p/P2PConnectionHeader";
import {
  SupportedLanguageId,
  LANGUAGE_REGISTRY,
  CODEPAIR_TEMPLATES,
  executeCodeInBrowser,
  ExecutionResult,
  isCodeFromDifferentLanguage,
  normalizeCodeSnippet,
} from "@/lib/codepair/compilerEngine";
import type { editor } from "monaco-editor";

// Dynamically load Monaco Editor with zero SSR
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[400px] bg-slate-950 flex flex-col items-center justify-center text-slate-400 font-mono text-sm space-y-3">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      <div>Loading CodePair IDE...</div>
    </div>
  ),
});

// Dynamically load MarkdownRenderer with zero SSR
const MarkdownRenderer = dynamic(
  () => import("@/components/MarkdownRenderer").then((m) => m.MarkdownRenderer),
  {
    ssr: false,
    loading: () => (
      <div className="p-6 text-slate-400 font-mono text-xs">Loading Markdown preview...</div>
    ),
  }
);

function CodePairContent() {
  useSearchParams();

  // Core connection state
  const [roomId, setRoomId] = useState<string>("");
  const [status, setStatus] = useState<CodePairStatus>("disconnected");
  const [isRestoredSession, setIsRestoredSession] = useState<boolean>(false);
  const [partner, setPartner] = useState<{
    peerId: string;
    username: string;
    color: string;
  } | null>(null);

  // Editor state
  const [language, setLanguage] = useState<SupportedLanguageId>("javascript");
  const [code, setCode] = useState<string>(CODEPAIR_TEMPLATES.javascript);
  const languageBuffersRef = useRef<Partial<Record<SupportedLanguageId, string>>>({});
  const [theme, setTheme] = useState<"vs-dark" | "light">("vs-dark");
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [copyFeedback, setCopyFeedback] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Compiler & Execution State
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [compilerStatus, setCompilerStatus] = useState<string>("");
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [activeOutputTab, setActiveOutputTab] = useState<"output" | "tables" | "preview">("output");
  const [activeSqlTableIndex, setActiveSqlTableIndex] = useState<number>(0);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");

  // Refs
  const clientRef = useRef<CodePairClient | null>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof import("monaco-editor") | null>(null);
  const docVersionRef = useRef<number>(1);
  const isRemoteChangeRef = useRef<boolean>(false);
  const isProgrammaticChangeRef = useRef<boolean>(false);
  const remoteDecorationsRef = useRef<string[]>([]);
  const codeRef = useRef<string>(code);
  const languageRef = useRef<SupportedLanguageId>(language);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Connect to room and sync state
  const connectToRoom = useCallback(
    (targetRoomId: string) => {
      const codeClean = P2PPersistence.normalizeRoomCode(targetRoomId);
      if (codeClean.length < 3) {
        setErrorMessage("Please enter a valid room code (at least 3 characters).");
        return;
      }
      setErrorMessage("");

      if (
        clientRef.current &&
        clientRef.current.roomId === codeClean &&
        clientRef.current.status !== "disconnected" &&
        clientRef.current.status !== "error" &&
        clientRef.current.status !== "reconnecting"
      ) {
        return;
      }

      if (clientRef.current && clientRef.current.roomId === codeClean) {
        void clientRef.current.joinRoom(codeClean);
        return;
      }

      if (clientRef.current) {
        clientRef.current.leaveRoom();
      }

      const client = new CodePairClient(undefined, undefined, {
        onStatusChange: (s) => {
          setStatus(s);
          if (s === "connected") {
            setErrorMessage("");
          }
        },
        onPeerConnected: (peer) => {
          setPartner(peer);
          setErrorMessage("");
          setCopyFeedback(`Collaborator connected: ${peer.username}!`);
          setTimeout(() => setCopyFeedback(""), 4000);
        },
        onPeerDisconnected: () => {
          setPartner(null);
          if (editorRef.current) {
            remoteDecorationsRef.current = editorRef.current.deltaDecorations(
              remoteDecorationsRef.current,
              []
            );
          }
        },
        onDocSyncRequired: () => ({
          code: editorRef.current ? editorRef.current.getValue() : codeRef.current,
          language: languageRef.current,
          version: docVersionRef.current,
        }),
        onRemoteCodeChange: (newCode, version) => {
          docVersionRef.current = Math.max(docVersionRef.current, version);
          if (editorRef.current && editorRef.current.getValue() !== newCode) {
            isRemoteChangeRef.current = true;
            const model = editorRef.current.getModel();
            if (model) {
              const currentPosition = editorRef.current.getPosition();
              const selections = editorRef.current.getSelections();

              editorRef.current.executeEdits("remote-peer", [
                {
                  range: model.getFullModelRange(),
                  text: newCode,
                  forceMoveMarkers: true,
                },
              ]);

              if (currentPosition) {
                editorRef.current.setPosition(currentPosition);
              }
              if (selections) {
                editorRef.current.setSelections(selections);
              }
            } else {
              editorRef.current.setValue(newCode);
            }
            codeRef.current = newCode;
            setCode(newCode);
            P2PPersistence.saveState("codepair_code", newCode);
            isRemoteChangeRef.current = false;
          }
        },
        onRemoteLanguageChange: (newLang) => {
          const validLang = newLang as SupportedLanguageId;
          languageRef.current = validLang;
          setLanguage(validLang);
          P2PPersistence.saveState("codepair_language", validLang);

          // Synchronize output tab for previewable languages
          if (validLang === "html" || validLang === "markdown") {
            setActiveOutputTab("preview");
            setShowPreview(true);
          } else if (validLang === "sql") {
            setActiveOutputTab("tables");
          } else {
            setActiveOutputTab("output");
          }
        },
        onRemoteCursor: (cursor) => {
          renderRemoteCursor(cursor);
        },
        onError: (err) => {
          setErrorMessage(err);
        },
      });

      clientRef.current = client;
      setRoomId(codeClean);

      P2PPersistence.saveSession("codepair", {
        roomId: codeClean,
        metadata: { language: languageRef.current },
      });
      P2PPersistence.syncUrl({ room: codeClean });

      void client.joinRoom(codeClean);
    },
    []
  );

  // Render remote partner's cursor & selection using Monaco deltaDecorations
  const renderRemoteCursor = (cursor: RemoteCursorState) => {
    if (!editorRef.current || !monacoRef.current) return;

    const monaco = monacoRef.current;
    const newDecorations: editor.IModelDeltaDecoration[] = [];

    newDecorations.push({
      range: new monaco.Range(cursor.line, cursor.column, cursor.line, cursor.column),
      options: {
        className: "codepair-remote-cursor",
        hoverMessage: { value: `**${cursor.username}**` },
        isWholeLine: false,
        zIndex: 10,
      },
    });

    if (cursor.selection) {
      newDecorations.push({
        range: new monaco.Range(
          cursor.selection.startLine,
          cursor.selection.startColumn,
          cursor.selection.endLine,
          cursor.selection.endColumn
        ),
        options: {
          className: "codepair-remote-selection",
          isWholeLine: false,
          zIndex: 5,
        },
      });
    }

    remoteDecorationsRef.current = editorRef.current.deltaDecorations(
      remoteDecorationsRef.current,
      newDecorations
    );
  };

  // Restore State from Browser Memory & Handle URL on Initial Mount
  useEffect(() => {
    const savedCode = P2PPersistence.loadState<string>("codepair_code");
    const savedLang = P2PPersistence.loadState<SupportedLanguageId>("codepair_language");
    const savedTheme = P2PPersistence.loadState<"vs-dark" | "light">("codepair_theme");
    const savedBuffers = P2PPersistence.loadState<Partial<Record<SupportedLanguageId, string>>>("codepair_lang_buffers");

    const validLang = savedLang && LANGUAGE_REGISTRY.some((l) => l.id === savedLang) ? savedLang : "javascript";
    languageRef.current = validLang;
    setLanguage(validLang);

    if (savedTheme) {
      setTheme(savedTheme);
    }

    const buffers: Partial<Record<SupportedLanguageId, string>> = savedBuffers || {};

    // Sanitize any stale or cross-language contaminated buffers from old browser cache
    for (const key of Object.keys(buffers) as SupportedLanguageId[]) {
      if (buffers[key] && isCodeFromDifferentLanguage(buffers[key]!, key)) {
        delete buffers[key];
      }
    }

    // Determine initial code:
    // 1. If buffer has a custom snippet for validLang, use it.
    // 2. If savedCode exists and doesn't belong to another language template, use it.
    // 3. Otherwise, use validLang's official starter template!
    let initialCode = buffers[validLang];
    if (!initialCode && savedCode) {
      if (!isCodeFromDifferentLanguage(savedCode, validLang)) {
        initialCode = savedCode;
      }
    }
    if (!initialCode) {
      initialCode = CODEPAIR_TEMPLATES[validLang] || CODEPAIR_TEMPLATES.javascript;
    }

    languageBuffersRef.current = buffers;
    codeRef.current = initialCode;
    setCode(initialCode);
    P2PPersistence.saveState("codepair_lang_buffers", buffers);
    P2PPersistence.saveState("codepair_code", initialCode);
    P2PPersistence.saveState("codepair_language", validLang);

    if (savedCode && !isCodeFromDifferentLanguage(savedCode, validLang)) {
      setIsRestoredSession(true);
    }

    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get("room");
    const savedSession = P2PPersistence.loadSession("codepair");

    const targetRoom = urlRoom || savedSession?.roomId || "";
    if (targetRoom) {
      if (!urlRoom && savedSession?.roomId) {
        setIsRestoredSession(true);
      }
      connectToRoom(targetRoom);
    }

    const handleBeforeUnload = () => {
      if (codeRef.current) {
        P2PPersistence.saveState("codepair_code", codeRef.current);
        P2PPersistence.saveState("codepair_language", languageRef.current);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      clientRef.current?.leaveRoom();
    };
  }, [connectToRoom]);

  // Handle local text edits inside Monaco
  const handleEditorChange = (value: string | undefined) => {
    const nextCode = value ?? "";
    codeRef.current = nextCode;
    setCode(nextCode);

    P2PPersistence.saveState("codepair_code", nextCode);

    if (isProgrammaticChangeRef.current) return;

    // Save into language buffers if customized away from default template
    const currentLang = languageRef.current;
    const defaultTemplate = CODEPAIR_TEMPLATES[currentLang] || "";
    const isDefault = normalizeCodeSnippet(nextCode) === normalizeCodeSnippet(defaultTemplate);

    const nextBuffers: Partial<Record<SupportedLanguageId, string>> = {
      ...languageBuffersRef.current,
      [currentLang]: isDefault ? undefined : nextCode,
    };
    languageBuffersRef.current = nextBuffers;
    P2PPersistence.saveState("codepair_lang_buffers", nextBuffers);

    if (isRemoteChangeRef.current) return;

    docVersionRef.current += 1;
    if (clientRef.current && clientRef.current.status === "connected") {
      clientRef.current.broadcastCodeChange(nextCode, docVersionRef.current);
    }
  };

  // Handle editor mount & attach cursor/selection listeners
  const handleEditorDidMount = (
    editorInstance: editor.IStandaloneCodeEditor,
    monaco: typeof import("monaco-editor")
  ) => {
    editorRef.current = editorInstance;
    monacoRef.current = monaco;

    // Sanitize any cross-language contamination on editor mount
    const currentVal = editorInstance.getValue();
    if (
      isCodeFromDifferentLanguage(currentVal, languageRef.current) ||
      (codeRef.current && currentVal !== codeRef.current)
    ) {
      isProgrammaticChangeRef.current = true;
      try {
        editorInstance.setValue(codeRef.current);
      } finally {
        setTimeout(() => {
          isProgrammaticChangeRef.current = false;
        }, 50);
      }
    }

    editorInstance.onDidChangeCursorPosition((e) => {
      if (!clientRef.current || clientRef.current.status !== "connected") return;
      const selection = editorInstance.getSelection();

      clientRef.current.broadcastCursor({
        peerId: clientRef.current.peerId,
        username: clientRef.current.username,
        color: clientRef.current.userColor,
        line: e.position.lineNumber,
        column: e.position.column,
        selection: selection
          ? {
              startLine: selection.startLineNumber,
              startColumn: selection.startColumn,
              endLine: selection.endLineNumber,
              endColumn: selection.endColumn,
            }
          : null,
      });
    });
  };

  // Language switcher
  const handleLanguageChange = (newLang: SupportedLanguageId) => {
    const prevLang = language;
    if (newLang === prevLang) return;

    // Immediately update language ref & state
    languageRef.current = newLang;
    setLanguage(newLang);
    P2PPersistence.saveState("codepair_language", newLang);

    // Current code in editor
    const currentCode = editorRef.current ? editorRef.current.getValue() : code;

    // Check if current code was the default starter template of prevLang (or of any other language)
    const isUnmodifiedTemplate =
      !currentCode.trim() ||
      normalizeCodeSnippet(currentCode) === normalizeCodeSnippet(CODEPAIR_TEMPLATES[prevLang]) ||
      isCodeFromDifferentLanguage(currentCode, prevLang);

    // Save customized code for prevLang, or leave cleared if it was a default/other template
    const nextBuffers: Partial<Record<SupportedLanguageId, string>> = {
      ...languageBuffersRef.current,
      [prevLang]: isUnmodifiedTemplate ? undefined : currentCode,
    };

    // Clean up any cross-language contaminations from all buffers
    for (const key of Object.keys(nextBuffers) as SupportedLanguageId[]) {
      if (nextBuffers[key] && isCodeFromDifferentLanguage(nextBuffers[key]!, key)) {
        delete nextBuffers[key];
      }
    }

    languageBuffersRef.current = nextBuffers;
    P2PPersistence.saveState("codepair_lang_buffers", nextBuffers);

    // Determine code for newLang:
    // If the user previously wrote custom code for newLang, restore it.
    // Otherwise, always load the default template for newLang!
    const targetTemplate = CODEPAIR_TEMPLATES[newLang] || CODEPAIR_TEMPLATES.javascript;
    let nextCode = nextBuffers[newLang];

    // If nextCode is missing or belongs to a different language, force targetTemplate!
    if (!nextCode || !nextCode.trim() || isCodeFromDifferentLanguage(nextCode, newLang)) {
      nextCode = targetTemplate;
    }

    codeRef.current = nextCode;
    setCode(nextCode);

    if (editorRef.current) {
      isProgrammaticChangeRef.current = true;
      try {
        editorRef.current.setValue(nextCode);
      } finally {
        setTimeout(() => {
          isProgrammaticChangeRef.current = false;
        }, 50);
      }
    }
    P2PPersistence.saveState("codepair_code", nextCode);

    // Clear previous execution results for the new language
    setExecutionResult(null);

    // Default right pane tab depending on language
    if (newLang === "html" || newLang === "markdown") {
      setActiveOutputTab("preview");
      setShowPreview(true);
    } else if (newLang === "sql") {
      setActiveOutputTab("tables");
    } else {
      setActiveOutputTab("output");
    }

    if (clientRef.current && clientRef.current.status === "connected") {
      clientRef.current.broadcastLanguageChange(newLang);
      docVersionRef.current += 1;
      clientRef.current.broadcastCodeChange(nextCode, docVersionRef.current);
    }
  };

  // Reset to default template
  const handleResetTemplate = () => {
    const template = CODEPAIR_TEMPLATES[language] || CODEPAIR_TEMPLATES.javascript;
    codeRef.current = template;
    setCode(template);
    if (editorRef.current) {
      isProgrammaticChangeRef.current = true;
      try {
        editorRef.current.setValue(template);
      } finally {
        setTimeout(() => {
          isProgrammaticChangeRef.current = false;
        }, 50);
      }
    }
    const nextBuffers = { ...languageBuffersRef.current };
    delete nextBuffers[language];
    languageBuffersRef.current = nextBuffers;
    P2PPersistence.saveState("codepair_lang_buffers", nextBuffers);

    P2PPersistence.saveState("codepair_code", template);
    setIsRestoredSession(false);
    setExecutionResult(null);

    if (clientRef.current && clientRef.current.status === "connected") {
      docVersionRef.current += 1;
      clientRef.current.broadcastCodeChange(template, docVersionRef.current);
    }
  };

  // Create new room
  const handleCreateRoom = () => {
    const newCode = CodePairClient.generateRoomCode();
    connectToRoom(newCode);
  };

  // Leave room
  const handleLeaveRoom = () => {
    clientRef.current?.leaveRoom();
    setRoomId("");
    setPartner(null);
    setStatus("disconnected");
    P2PPersistence.clearSession("codepair");
    P2PPersistence.syncUrl({ room: null });
  };

  // In-Browser Code Execution Handler
  const handleRunCode = async () => {
    setIsCompiling(true);
    setCompilerStatus("Initializing execution engine...");
    setShowPreview(true);

    try {
      const result = await executeCodeInBrowser(language, code, (statusMsg) => {
        setCompilerStatus(statusMsg);
      });

      setExecutionResult(result);

      if (language === "sql" && result.sqlTables && result.sqlTables.length > 0) {
        setActiveOutputTab("tables");
        setActiveSqlTableIndex(0);
      } else if (language === "html" || language === "markdown") {
        setActiveOutputTab("preview");
      } else {
        setActiveOutputTab("output");
      }
    } catch (err) {
      console.error("Execution error:", err);
    } finally {
      setIsCompiling(false);
      setCompilerStatus("");
    }
  };

  // 1-Click Code Formatter / Beautifier
  const handleFormatCode = () => {
    try {
      if (language === "json") {
        const parsed = JSON.parse(code);
        const formatted = JSON.stringify(parsed, null, 2);
        setCode(formatted);
        editorRef.current?.setValue(formatted);
        P2PPersistence.saveState("codepair_code", formatted);
        setCopyFeedback("Formatted JSON with 2-space indentation");
        setTimeout(() => setCopyFeedback(""), 2500);
      } else if (editorRef.current) {
        editorRef.current.getAction("editor.action.formatDocument")?.run();
        setCopyFeedback("Auto-formatted code structure");
        setTimeout(() => setCopyFeedback(""), 2500);
      }
    } catch {
      setCopyFeedback("Could not format: please fix syntax errors first");
      setTimeout(() => setCopyFeedback(""), 3000);
    }
  };

  // Minify JSON
  const handleMinifyJson = () => {
    try {
      const parsed = JSON.parse(code);
      const minified = JSON.stringify(parsed);
      setCode(minified);
      editorRef.current?.setValue(minified);
      P2PPersistence.saveState("codepair_code", minified);
      setCopyFeedback("Minified JSON to compact single-line");
      setTimeout(() => setCopyFeedback(""), 2500);
    } catch {
      setCopyFeedback("Invalid JSON syntax");
      setTimeout(() => setCopyFeedback(""), 3000);
    }
  };

  const currentLangInfo = LANGUAGE_REGISTRY.find((l) => l.id === language);
  const isRunnable = Boolean(currentLangInfo?.canExecute);

  return (
    <div className="flex flex-col min-h-[calc(100vh-100px)] md:h-[calc(100vh-100px)] w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden md:overflow-hidden shadow-xl font-sans">
      {/* Dynamic Cursor CSS */}
      <style jsx global>{`
        .codepair-remote-cursor {
          border-left: 2px solid ${partner?.color || "#3b82f6"};
          animation: blink 1s step-end infinite;
          margin-left: -1px;
        }
        .codepair-remote-selection {
          background-color: ${partner?.color ? `${partner.color}33` : "rgba(59, 130, 246, 0.25)"};
        }
        @keyframes blink {
          from, to { border-color: transparent }
          50% { border-color: ${partner?.color || "#3b82f6"} }
        }
      `}</style>

      {/* Uniform P2P Connection Header - Consistent Toolbar Header */}
      <P2PConnectionHeader
        appName="CodePair"
        appBadge="IDE"
        appIcon={<span>⚡</span>}
        status={status}
        roomId={roomId}
        peerName={partner?.username}
        peerDetails={partner ? "Collaborator" : undefined}
        isRestoredSession={isRestoredSession}
        diagnostics={clientRef.current?.getDiagnostics()}
        onNewRoom={handleCreateRoom}
        onLeaveRoom={handleLeaveRoom}
        onReconnect={() => {
          if (roomId) {
            setErrorMessage("");
            void clientRef.current?.joinRoom(roomId);
          }
        }}
        onJoinRoom={connectToRoom}
        isSticky={false}
        className="rounded-t-2xl shrink-0"
        shareUrl={
          typeof window !== "undefined" && roomId
            ? `${window.location.origin}/codepair?room=${roomId}`
            : undefined
        }
      >
        {/* Comprehensive Language Selector with Categories */}
        <select
          value={language}
          onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguageId)}
          aria-label="Select programming language"
          className="min-h-8 shrink-0 w-auto whitespace-nowrap bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg px-2 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1.5 focus:ring-blue-500 cursor-pointer font-medium shadow-2xs transition-colors"
        >
          <optgroup label="Web & Scripting (In-Browser Runtimes)">
            {LANGUAGE_REGISTRY.filter((l) => l.category === "Web & Scripting").map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.icon} {lang.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Data, Query & Markup">
            {LANGUAGE_REGISTRY.filter((l) => l.category === "Data & Markup").map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.icon} {lang.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Systems & Backend (JS Demo Preview)">
            {LANGUAGE_REGISTRY.filter((l) => l.category === "Systems & Backend").map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.icon} {lang.name}
              </option>
            ))}
          </optgroup>
        </select>

        {/* In-Browser Run Button */}
        {isRunnable && (
          <button
            type="button"
            onClick={handleRunCode}
            disabled={isCompiling}
            className={`min-h-8 px-2.5 py-1 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus:ring-1.5 focus:ring-offset-1 focus:ring-offset-slate-950 ${
              isCompiling
                ? "bg-amber-600 animate-pulse focus:ring-amber-500"
                : language === "sql"
                ? "bg-indigo-600 hover:bg-indigo-500 focus:ring-indigo-500"
                : "bg-emerald-600 hover:bg-emerald-500 focus:ring-emerald-500"
            }`}
            title={`Compile and execute ${currentLangInfo?.name} in browser WebAssembly / Sandbox`}
          >
            {isCompiling ? (
              <>
                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Running...</span>
              </>
            ) : language === "sql" ? (
              <>
                <span>⚡</span>
                <span>Run Query</span>
              </>
            ) : (
              <>
                <span>▶</span>
                <span>Run Code</span>
              </>
            )}
          </button>
        )}

        {/* JSON Specific Tools */}
        {language === "json" && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleFormatCode}
              className="min-h-8 px-2.5 py-1 inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Format JSON with 2-space indentation"
            >
              Format
            </button>
            <button
              type="button"
              onClick={handleMinifyJson}
              className="min-h-8 px-2.5 py-1 inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Minify JSON"
            >
              Minify
            </button>
          </div>
        )}

        {/* Output / Preview Pane Toggle */}
        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className={`min-h-8 px-2.5 py-1 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border shadow-2xs whitespace-nowrap shrink-0 ${
            showPreview
              ? "bg-blue-600 hover:bg-blue-500 text-white border-blue-500"
              : "bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700"
          }`}
          title="Toggle Output and Live Sandbox Pane"
        >
          <span>👁️</span>
          <span className="hidden sm:inline">
            {language === "html" || language === "markdown" ? "Preview" : "Output"}
          </span>
        </button>

        {/* Theme Selector */}
        <button
          type="button"
          onClick={() => {
            const nextTheme = theme === "vs-dark" ? "light" : "vs-dark";
            setTheme(nextTheme);
            P2PPersistence.saveState("codepair_theme", nextTheme);
          }}
          className="min-h-8 px-2.5 py-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Toggle Editor Theme"
        >
          <span>{theme === "vs-dark" ? "🌙" : "☀️"}</span>
          <span className="hidden sm:inline">{theme === "vs-dark" ? "Dark" : "Light"}</span>
        </button>

        {/* Reset Template Option */}
        <button
          type="button"
          onClick={handleResetTemplate}
          className="min-h-8 px-2.5 py-1 inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-300 dark:hover:border-rose-800/60 hover:text-rose-600 dark:hover:text-rose-400 text-slate-600 dark:text-slate-400 text-xs font-medium shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Reset to default language starter template"
        >
          <span>↺</span>
          <span className="hidden sm:inline">Reset</span>
        </button>
      </P2PConnectionHeader>

      {/* Compiler Status Notification Banner */}
      {compilerStatus && (
        <div className="bg-amber-600/90 text-white text-xs py-1 px-4 flex items-center justify-center gap-2 animate-pulse font-mono">
          <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          <span>{compilerStatus}</span>
        </div>
      )}

      {/* Action Feedback Banner */}
      {copyFeedback && (
        <div className="bg-blue-600/90 text-white text-xs py-1.5 px-4 text-center font-medium animate-in fade-in duration-200">
          {copyFeedback}
        </div>
      )}

      {/* Connection / Input Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="bg-rose-600/95 text-white text-xs py-1.5 px-4 flex items-center justify-between gap-3 font-medium"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="font-bold hover:opacity-80 cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Workspace (Monaco Editor + Live Output / Sandbox) */}
      <div className="flex-1 flex flex-col md:flex-row md:overflow-hidden relative">
        {/* Monaco Code Editor Pane */}
        <div
          className={`w-full min-h-[340px] h-[340px] md:h-full md:flex-1 md:min-h-0 relative ${
            showPreview ? "md:w-1/2" : "md:w-full"
          }`}
        >
          <MonacoEditor
            height="100%"
            language={language}
            value={code}
            theme={theme}
            onChange={handleEditorChange}
            onMount={handleEditorDidMount}
            options={{
              fontSize: 14,
              lineNumbers: "on",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: "on",
              folding: true,
              smoothScrolling: true,
              scrollbar: {
                alwaysConsumeMouseWheel: false,
              },
              cursorBlinking: "smooth",
              formatOnPaste: true,
              padding: { top: 12, bottom: 12 },
            }}
          />
        </div>

        {/* Live Preview / Output Pane */}
        {showPreview && (
          <div className="w-full min-h-[300px] h-[300px] md:w-1/2 md:h-full md:min-h-0 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 flex flex-col">
            {/* Output Header Tabs */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/95 border-b border-slate-800 text-xs text-slate-400 shrink-0">
              <div className="flex items-center gap-1.5">
                {/* Preview Tab (for HTML & Markdown) */}
                {(language === "html" || language === "markdown") && (
                  <button
                    type="button"
                    onClick={() => setActiveOutputTab("preview")}
                    className={`h-7 px-2.5 rounded-lg transition-colors cursor-pointer font-medium text-xs inline-flex items-center gap-1.5 ${
                      activeOutputTab === "preview"
                        ? "bg-slate-800 text-blue-400 border border-blue-500/30"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <span>👁️</span>
                    <span>{language === "html" ? "DOM Preview" : "Markdown"}</span>
                  </button>
                )}

                {/* Console Output Tab */}
                <button
                  type="button"
                  onClick={() => setActiveOutputTab("output")}
                  className={`h-7 px-2.5 rounded-lg transition-colors cursor-pointer font-medium text-xs inline-flex items-center gap-1.5 ${
                    activeOutputTab === "output"
                      ? "bg-slate-800 text-blue-400 border border-blue-500/30"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                  }`}
                >
                  <span>📟</span>
                  <span>Terminal Output</span>
                  {executionResult?.logs && executionResult.logs.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-slate-700 text-slate-200 rounded-full text-[10px]">
                      {executionResult.logs.length}
                    </span>
                  )}
                </button>

                {/* SQL Result Tables Tab */}
                {language === "sql" && (
                  <button
                    type="button"
                    onClick={() => setActiveOutputTab("tables")}
                    className={`h-7 px-2.5 rounded-lg transition-colors cursor-pointer font-medium text-xs inline-flex items-center gap-1.5 ${
                      activeOutputTab === "tables"
                        ? "bg-slate-800 text-indigo-400 border border-indigo-500/30"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <span>🗄️</span>
                    <span>Query Results</span>
                    {executionResult?.sqlTables && executionResult.sqlTables.length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 bg-indigo-900/80 text-indigo-200 rounded-full text-[10px]">
                        {executionResult.sqlTables.length}
                      </span>
                    )}
                  </button>
                )}
              </div>

              {/* Execution Latency & Actions */}
              <div className="flex items-center gap-2">
                {executionResult?.executionTimeMs !== undefined && (
                  <span className="text-[11px] font-mono text-emerald-400 font-medium">
                    ⚡ {executionResult.executionTimeMs}ms
                  </span>
                )}
                {language === "html" && activeOutputTab === "preview" && (
                  <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`h-6 px-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                        previewDevice === "desktop" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                      }`}
                      title="Desktop view"
                    >
                      🖥️
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`h-6 px-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                        previewDevice === "mobile" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                      }`}
                      title="Mobile view (375px)"
                    >
                      📱
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setExecutionResult(null)}
                  className="h-7 px-2 rounded-lg hover:bg-slate-800 hover:text-slate-200 text-slate-400 cursor-pointer text-xs transition-colors"
                  title="Clear output"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 h-full min-h-0 bg-slate-950 overflow-auto relative">
              {/* TAB 1: HTML LIVE PREVIEW */}
              {activeOutputTab === "preview" && language === "html" && (
                <div
                  className={`h-full mx-auto transition-all duration-200 bg-white ${
                    previewDevice === "mobile"
                      ? "max-w-[375px] shadow-2xl border-x border-slate-700"
                      : "w-full"
                  }`}
                >
                  <iframe
                    title="CodePair Live HTML Preview"
                    srcDoc={code}
                    sandbox="allow-scripts allow-modals"
                    className="w-full h-full border-none"
                  />
                </div>
              )}

              {/* TAB 2: MARKDOWN LIVE PREVIEW */}
              {activeOutputTab === "preview" && language === "markdown" && (
                <div className="p-6 h-full overflow-y-auto text-slate-200 prose prose-invert prose-sm max-w-none">
                  <MarkdownRenderer content={code} />
                </div>
              )}

              {/* TAB 3: SQL TABLES VIEWER */}
              {activeOutputTab === "tables" && language === "sql" && (
                <div className="p-4 h-full flex flex-col space-y-3 font-mono text-xs">
                  {executionResult?.sqlTables && executionResult.sqlTables.length > 0 ? (
                    <>
                      {/* Multiple Tables Selector */}
                      {executionResult.sqlTables.length > 1 && (
                        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                          {executionResult.sqlTables.map((tbl, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setActiveSqlTableIndex(i)}
                              className={`px-2.5 py-1 rounded text-[11px] cursor-pointer font-medium ${
                                activeSqlTableIndex === i
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-800 text-slate-400 hover:text-slate-200"
                              }`}
                            >
                              Result #{i + 1} ({tbl.rowsCount} rows)
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Render Active Table */}
                      {(() => {
                        const table = executionResult.sqlTables[activeSqlTableIndex];
                        if (!table) return null;
                        return (
                          <div className="flex-1 flex flex-col space-y-2 overflow-hidden">
                            <div className="text-[11px] text-slate-400 flex justify-between items-center">
                              <span>Showing {table.rowsCount} row(s)</span>
                              <span className="text-emerald-400">SQLite in-memory query</span>
                            </div>
                            <div className="flex-1 overflow-auto rounded-lg border border-slate-800 bg-slate-900/50">
                              <table data-testid="sql-results-table" className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="bg-slate-800/80 text-slate-200 text-[11px] border-b border-slate-700 sticky top-0">
                                    <th className="py-2 px-3 text-slate-500 w-10 text-center">#</th>
                                    {table.columns.map((col, idx) => (
                                      <th key={idx} className="py-2 px-3 font-semibold">
                                        {col}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {table.values.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={table.columns.length + 1}
                                        className="py-6 text-center text-slate-500 text-xs"
                                      >
                                        Query returned 0 rows.
                                      </td>
                                    </tr>
                                  ) : (
                                    table.values.map((row, rIdx) => (
                                      <tr
                                        key={rIdx}
                                        className="border-b border-slate-800/60 hover:bg-slate-800/40 text-slate-300 text-xs"
                                      >
                                        <td className="py-1.5 px-3 text-slate-600 text-center text-[10px]">
                                          {rIdx + 1}
                                        </td>
                                        {row.map((cell, cIdx) => (
                                          <td key={cIdx} className="py-1.5 px-3 whitespace-nowrap">
                                            {cell === null ? (
                                              <span className="text-slate-600 italic">NULL</span>
                                            ) : (
                                              String(cell)
                                            )}
                                          </td>
                                        ))}
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-2">
                      <div className="text-3xl">🗄️</div>
                      <div className="font-semibold text-slate-300">SQLite WebAssembly Database Ready</div>
                      <p className="text-xs text-slate-500 max-w-xs text-center">
                        Click <span className="text-indigo-400 font-bold">⚡ Run Query</span> to create tables, insert data, and query in-memory database.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: TERMINAL OUTPUT CONSOLE (JS, TS, Python, Lua, JSON, etc.) */}
              {activeOutputTab === "output" && (
                <div data-testid="codepair-terminal" className="p-4 h-full flex flex-col font-mono text-xs overflow-y-auto space-y-1.5">
                  {executionResult?.logs && executionResult.logs.length > 0 ? (
                    executionResult.logs.map((log, idx) => (
                      <div
                        key={idx}
                        className={`leading-relaxed flex items-start gap-2 ${
                          log.type === "error"
                            ? "text-rose-400 bg-rose-950/20 px-2 py-1 rounded border-l-2 border-rose-500"
                            : log.type === "warn"
                            ? "text-amber-400 bg-amber-950/20 px-2 py-1 rounded border-l-2 border-amber-500"
                            : log.type === "info"
                            ? "text-sky-300 bg-sky-950/20 px-2 py-1 rounded"
                            : "text-slate-300"
                        }`}
                      >
                        <span className="opacity-40 select-none shrink-0 font-bold">›</span>
                        <span className="whitespace-pre-wrap break-words">{log.text}</span>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-3 p-6 text-center">
                      <div className="text-3xl">{currentLangInfo?.icon || "💻"}</div>
                      <div className="font-semibold text-slate-200 text-sm">
                        {currentLangInfo?.name} Workspace
                      </div>
                      <p className="text-xs text-slate-400 max-w-sm">
                        {isRunnable ? (
                          <>
                            Powered by <span className="text-emerald-400 font-semibold">{currentLangInfo?.engineName}</span>. Click{" "}
                            <span className="text-emerald-400 font-bold">▶ Run Code</span> to compile and execute directly inside your browser.
                          </>
                        ) : (
                          <>
                            Full syntax highlighting and zero-cloud multi-cursor pair programming active.
                          </>
                        )}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Status & Privacy Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-slate-950 border-t border-slate-800/80 text-[11px] text-slate-500 font-mono shrink-0">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-slate-400">
            <span className="text-emerald-500">●</span> 100% P2P WebRTC DataChannel
          </span>
          <span className="hidden sm:inline text-slate-600">•</span>
          <span className="hidden sm:inline">Zero Cloud Code Storage</span>
          <span className="hidden md:inline text-slate-600">•</span>
          <span className="hidden md:inline text-slate-400">
            Engine: {currentLangInfo?.engineName || "Client-Side"}
          </span>
        </div>

        <div className="flex items-center gap-3 text-slate-400">
          <span>Lang: {currentLangInfo?.name || language}</span>
          <span>•</span>
          <span>Lines: {code.split("\n").length}</span>
        </div>
      </div>
    </div>
  );
}

export default function CodePairPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-[calc(100vh-64px)] w-full flex-col items-center justify-center bg-slate-950 text-slate-400 font-mono text-sm space-y-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <div>Loading CodePair IDE...</div>
        </div>
      }
    >
      <CodePairContent />
    </React.Suspense>
  );
}
