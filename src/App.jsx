import React, { useEffect, useState } from "react";
import { Moon, Scale, Sun } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAnalysis } from "./hooks/useAnalysis";
import LandingPage from "./components/LandingPage";
import UploadScreen from "./components/UploadScreen";
import PipelineScreen from "./components/PipelineScreen";
import DashboardScreen from "./components/DashboardScreen";

const ErrorScreen = ({ errorMessage, onDismiss }) => (
  <div className="flex flex-col items-center justify-center h-full">
    <p className="mb-4 text-red-400">Error: {errorMessage}</p>
    <button onClick={onDismiss} className="px-4 py-2 bg-red-600 text-white rounded">
      Dismiss
    </button>
  </div>
);

// Persistent header across app screens
const Header = ({ theme, onToggleTheme }) => (
  <header
    className="fixed top-0 left-0 right-0 z-50"
    style={{ height: 56, background: "var(--color-base)", borderBottom: "1px solid var(--color-border)" }}
  >
    <div className="flex items-center justify-between h-full px-6">
      <div className="flex items-center">
        <Scale size={20} strokeWidth={1.8} style={{ color: "var(--color-brand)", flexShrink: 0 }} />
        <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 600, color: "var(--color-brand)", fontSize: "1.2rem", marginLeft: 10 }}>
          LexGuard
        </h1>
        <span style={{ color: "var(--color-text-muted)", margin: "0 10px", fontSize: "0.6rem" }}>●</span>
        <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>Read before you bleed.</span>
      </div>
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors"
        style={{
          borderColor: "var(--color-border)",
          color: "var(--color-text-primary)",
          background: "var(--color-surface)",
        }}
      >
        {theme === "dark" ? <Sun size={15} style={{ color: "var(--color-brand)" }} /> : <Moon size={15} style={{ color: "var(--color-brand)" }} />}
        <span>{theme === "dark" ? "Light" : "Dark"}</span>
      </button>
    </div>
  </header>
);

/**
 * Root application component handling screen routing and transitions.
 */
const App = () => {
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "dark";
    return localStorage.getItem("lexguard-theme") || "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("lexguard-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const {
    appState,
    rawText,
    fileName,
    analysisResult,
    errorMessage,
    currentStage,
    currentStageLabel,
    isPlainEnglish,
    analyzeFile,
    analyzeText,
    loadDemo,
    enterApp,
    reset,
    togglePlainEnglish,
    dismissError,
  } = useAnalysis();

  const renderScreen = () => {
    switch (appState) {
      case "landing":
        return <LandingPage onEnter={enterApp} theme={theme} onToggleTheme={toggleTheme} />;

      case "idle":
        return <UploadScreen onFileUpload={analyzeFile} onTextSubmit={analyzeText} onLoadDemo={loadDemo} />;

      case "uploading":
      case "analyzing":
        return <PipelineScreen currentStage={currentStage} currentStageLabel={currentStageLabel} fileName={fileName} />;

      case "complete":
        return (
          <DashboardScreen
            analysisResult={analysisResult}
            fileName={fileName}
            rawText={rawText}
            isPlainEnglish={isPlainEnglish}
            onTogglePlainEnglish={togglePlainEnglish}
            onReset={reset}
          />
        );

      case "error":
        return <ErrorScreen errorMessage={errorMessage} onDismiss={dismissError} />;

      default:
        return null;
    }
  };

  const isLanding = appState === "landing";

  return (
    <div className="relative min-h-screen bg-base-bg bg-grid bg-radial-glow" style={{ color: "var(--color-text-primary)" }}>
      {!isLanding && <Header theme={theme} onToggleTheme={toggleTheme} />}
      <AnimatePresence mode="wait">
        <motion.div
          key={appState}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4 }}
          className={isLanding ? "" : "pt-16 w-full min-h-screen"}
        >
          {renderScreen()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default App;
