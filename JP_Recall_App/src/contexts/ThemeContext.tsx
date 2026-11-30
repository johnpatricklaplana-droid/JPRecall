import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

const THEME_STORAGE_KEY = "jprecall-theme-preference";

export type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = Exclude<ThemePreference, "system">;

type ThemeContextValue = {
    preference: ThemePreference;
    setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemePreference(value: string | null): value is ThemePreference {
    return value === "system" || value === "light" || value === "dark";
}

function readThemePreference(): ThemePreference {
    const storedPreference = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(storedPreference) ? storedPreference : "system";
}

export function ThemeProvider({ children }: Readonly<{ children: ReactNode }>) {
    const [preference, setCurrentPreference] = useState(readThemePreference);

    useEffect(() => {
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        const applyTheme = () => {
            const theme: ResolvedTheme =
                preference === "system"
                    ? mediaQuery.matches ? "dark" : "light"
                    : preference;

            document.documentElement.dataset.theme = theme;
        };

        applyTheme();
        if (preference !== "system") return;

        mediaQuery.addEventListener("change", applyTheme);
        return () => mediaQuery.removeEventListener("change", applyTheme);
    }, [preference]);

    const setPreference = useCallback((nextPreference: ThemePreference) => {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
        setCurrentPreference(nextPreference);
    }, []);

    useEffect(() => {
        const handleStorage = (event: StorageEvent) => {
            if (event.key !== THEME_STORAGE_KEY) return;
            setCurrentPreference(
                isThemePreference(event.newValue) ? event.newValue : "system"
            );
        };

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    return (
        <ThemeContext.Provider value={{ preference, setPreference }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider.");
    }

    return context;
}
