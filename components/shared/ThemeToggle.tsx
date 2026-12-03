"use client";

import React, { useEffect, useState } from "react";

interface ThemeToggleProps {
    variant?: "icon" | "full";
    className?: string;
}

export default function ThemeToggle({ variant = "icon", className = "" }: ThemeToggleProps) {
    const [theme, setTheme] = useState<"light" | "dark">("light");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const readCurrentTheme = (): "light" | "dark" => {
            if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
                return "dark";
            }
            try {
                const stored = localStorage.getItem("theme");
                if (stored === "dark") return "dark";
            } catch {}
            return "light";
        };

        setTheme(readCurrentTheme());
        setMounted(true);

        const handleSync = (e: Event) => {
            const custom = e as CustomEvent<"light" | "dark">;
            if (custom.detail === "dark" || custom.detail === "light") {
                setTheme(custom.detail);
            } else {
                setTheme(readCurrentTheme());
            }
        };

        window.addEventListener("themeChanged", handleSync);
        window.addEventListener("storage", handleSync);
        return () => {
            window.removeEventListener("themeChanged", handleSync);
            window.removeEventListener("storage", handleSync);
        };
    }, []);

    const toggleTheme = () => {
        const nextTheme: "light" | "dark" = theme === "dark" ? "light" : "dark";
        setTheme(nextTheme);

        try {
            localStorage.setItem("theme", nextTheme);
        } catch {}

        if (typeof document !== "undefined") {
            document.documentElement.classList.toggle("dark", nextTheme === "dark");
        }

        window.dispatchEvent(new CustomEvent("themeChanged", { detail: nextTheme }));
    };

    const isDark = mounted && theme === "dark";

    if (variant === "full") {
        return (
            <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className={`flex items-center justify-center gap-2.5 w-full py-3 px-4 rounded-xl border-2 border-gray-200 text-gray-700 font-bold text-xs hover:bg-gray-50 transition-all cursor-pointer active:scale-95 ${className}`}
            >
                {isDark ? (
                    <>
                        <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="4" />
                            <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
                        </svg>
                        <span>Switch to Light Theme</span>
                    </>
                ) : (
                    <>
                        <svg className="w-4 h-4 text-slate-700" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                        </svg>
                        <span>Switch to Dark Theme</span>
                    </>
                )}
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
            title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
            className={`theme-toggle-btn flex-shrink-0 flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border border-gray-200 bg-gray-100/90 hover:bg-gray-200/80 text-gray-700 transition-all cursor-pointer active:scale-95 ${className}`}
        >
            {isDark ? (
                <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="4" />
                    <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
                </svg>
            ) : (
                <svg className="w-4 h-4 text-slate-700" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
            )}
        </button>
    );
}
