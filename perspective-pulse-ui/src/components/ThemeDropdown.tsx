import { useEffect, useRef, useState } from 'react';

type ThemePreference = 'light' | 'dark' | 'auto';

const STORAGE_KEY = 'pp-theme';

export function ThemeDropdown() {
    const [theme, setTheme] = useState<ThemePreference>(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'dark';
    });
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Sync theme with <html data-bs-theme="..."> and OS changes
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const applyTheme = (pref: ThemePreference) => {
            const resolved = pref === 'auto' ? (mediaQuery.matches ? 'dark' : 'light') : pref;
            document.documentElement.setAttribute('data-bs-theme', resolved);
        };

        applyTheme(theme);
        localStorage.setItem(STORAGE_KEY, theme);

        const handleSystemChange = () => {
            if (theme === 'auto') {
                applyTheme('auto');
            }
        };

        mediaQuery.addEventListener('change', handleSystemChange);
        return () => mediaQuery.removeEventListener('change', handleSystemChange);
    }, [theme]);

    // Close dropdown on outside click or Escape key
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const options: { value: ThemePreference; label: string; icon: JSX.Element }[] = [
        {
            value: 'light',
            label: 'Light',
            icon: (
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708" />
                </svg>
            ),
        },
        {
            value: 'dark',
            label: 'Dark',
            icon: (
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278" />
                </svg>
            ),
        },
        {
            value: 'auto',
            label: 'Auto',
            icon: (
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 15A7 7 0 1 0 8 1zm0 1A8 8 0 1 1 8 0a8 8 0 0 1 0 16" />
                </svg>
            ),
        },
    ];

    const activeOption = options.find((opt) => opt.value === theme) || options[1];

    const handleSelect = (value: ThemePreference) => {
        setTheme(value);
        setIsOpen(false);
    };

    return (
        <div className="dropdown" ref={dropdownRef}>
            <button
                className={`btn btn-link nav-link py-2 px-0 px-lg-2 dropdown-toggle d-flex align-items-center gap-2 ${isOpen ? 'show' : ''}`}
                id="bd-theme"
                type="button"
                aria-expanded={isOpen}
                aria-label={`Toggle theme (${activeOption.label})`}
                onClick={() => setIsOpen((prev) => !prev)}
            >
                {activeOption.icon}
                <span className="d-lg-none" id="bd-theme-text">
                    Toggle theme
                </span>
            </button>

            <ul
                className={`dropdown-menu dropdown-menu-end shadow ${isOpen ? 'show' : ''}`}
                aria-labelledby="bd-theme-text"
                style={isOpen ? { position: 'absolute', inset: '0px 0px auto auto', transform: 'translate3d(0px, 40px, 0px)' } : undefined}
            >
                {options.map((opt) => {
                    const isActive = theme === opt.value;
                    return (
                        <li key={opt.value}>
                            <button
                                type="button"
                                className={`dropdown-item d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`}
                                aria-pressed={isActive}
                                onClick={() => handleSelect(opt.value)}
                            >
                                {opt.icon}
                                <span>{opt.label}</span>
                                {isActive && (
                                    <svg
                                        className="ms-auto"
                                        width="16"
                                        height="16"
                                        fill="currentColor"
                                        viewBox="0 0 16 16"
                                        aria-hidden="true"
                                    >
                                        <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0" />
                                    </svg>
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
