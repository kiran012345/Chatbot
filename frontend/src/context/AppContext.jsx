import { createContext, useContext, useEffect, useState } from "react";
import { getLanguageOption, LANGUAGE_OPTIONS } from "../config/languages";

const AppContext = createContext(null);

export const SUPPORTED_LANGUAGES = LANGUAGE_OPTIONS;

const LANGUAGE_STORAGE_KEY = "cooperative_connect_language";

export function AppProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = sessionStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && LANGUAGE_OPTIONS.some((item) => item.code === saved)) {
        return saved;
      }
    } catch {
      // Ignore sessionStorage access issues
    }
    return "auto";
  });
  const [searchQuery, setSearchQuery] = useState("");

  const setLanguage = (nextCode) => {
    setLanguageState(nextCode);
    try {
      sessionStorage.setItem(LANGUAGE_STORAGE_KEY, nextCode);
    } catch {
      // Ignore sessionStorage access issues
    }
  };

  useEffect(() => {
    try {
      sessionStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore sessionStorage access issues
    }
  }, [language]);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const closeSidebar = () => setSidebarOpen(false);
  const toggleSidebarCollapsed = () => setSidebarCollapsed((prev) => !prev);

  const currentLanguageConfig = getLanguageOption(language);

  return (
    <AppContext.Provider
      value={{
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
        closeSidebar,
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebarCollapsed,
        language,
        setLanguage,
        currentLanguageConfig,
        selectedLanguageLabel: currentLanguageConfig.nativeName,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}
