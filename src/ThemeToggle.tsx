import { type FC, useState } from 'react'

/** Dark/light theme toggle, persisted in localStorage. */
export const ThemeToggle: FC = () => {
    const [theme, setTheme] = useState<string>(document.documentElement.dataset.theme ?? 'light')

    const toggle = () => {
        const next = theme === 'dark' ? 'light' : 'dark'
        document.documentElement.dataset.theme = next
        localStorage.setItem('theme', next)
        setTheme(next)
    }

    return (
        <button type="button" className="btn btn-ghost btn-circle" onClick={toggle} aria-label="Farbschema wechseln">
            <span
                className={theme === 'dark' ? 'icon-[mdi--weather-sunny] size-6' : 'icon-[mdi--weather-night] size-6'}
            />
        </button>
    )
}
