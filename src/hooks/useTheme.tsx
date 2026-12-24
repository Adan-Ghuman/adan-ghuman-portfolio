import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
    isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'portfolio-theme-v1';

const THEME_TRANSITION_MS = 150;

export function ThemeProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
    const [theme, setTheme] = useState<Theme>(() => {
        try {
            if (typeof window !== 'undefined') {
                const saved = localStorage.getItem(THEME_STORAGE_KEY);
                if (saved === 'light' || saved === 'dark') return saved;
                if (document.documentElement.classList.contains('light')) return 'light';
            }
        } catch {
            // Storage can be blocked (private mode); fall back to the default theme.
        }
        return 'dark';
    });

    const transitionTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const root = window.document.documentElement;
        // Atomic swap: remove only the other class so there is never a frame
        // where neither class is present (which would cause a flash).
        const other = theme === 'dark' ? 'light' : 'dark';
        root.classList.remove(other);
        root.classList.add(theme);
        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // Storage can be blocked (private mode); fall back to the default theme.
        }
    }, [theme]);

    const toggleTheme = () => {
        const root = document.documentElement;

        if (transitionTimeout.current) {
            clearTimeout(transitionTimeout.current);
        }

        root.classList.add('theme-transitioning');

        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

        transitionTimeout.current = setTimeout(() => {
            root.classList.remove('theme-transitioning');
            transitionTimeout.current = null;
        }, THEME_TRANSITION_MS + 50);
    };

    const isDark = theme === 'dark';

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, isDark }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
