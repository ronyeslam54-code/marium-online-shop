"use client";

import { createContext, useContext } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

function applyTheme(next: Theme) {
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", next === "dark");
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("mct_theme", next);
    } catch {
      // ignore storage errors
    }
  }
}

function toggleCurrentTheme() {
  if (typeof document !== "undefined") {
    const isDark = document.documentElement.classList.contains("dark");
    applyTheme(isDark ? "light" : "dark");
  }
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: toggleCurrentTheme,
  setTheme: applyTheme,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const value: ThemeContextType = {
    theme: "light",
    setTheme: applyTheme,
    toggleTheme: toggleCurrentTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var t=localStorage.getItem('mct_theme');if(t==='dark'){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}`,
        }}
      />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}