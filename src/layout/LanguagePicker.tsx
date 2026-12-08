import { useTranslationLanguage } from "../providers/LanguageContext"
import { useTranslation } from "react-i18next"

export default function LanguagePicker() {
    const { language, setLanguage } = useTranslationLanguage()
    const { t } = useTranslation()
    const selectedFlag = language === "en" ? "/flags/gb.png" : "/flags/ua.png"
    const selectedLanguageName = language === "en" ? "English" : "Українська"

    return (
        <details className="relative z-[21] [&>summary::-webkit-details-marker]:hidden">
            <summary
                className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-[#d8cde8] bg-white px-3 py-2 text-sm text-[#08060d] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6b3db5]"
                aria-label={t("languagePicker.ariaLabel", { language: selectedLanguageName })}
            >
                <img className="block h-4 w-6 object-cover" src={selectedFlag} alt="" />
                <span className="font-medium">{selectedLanguageName}</span>
                <span className="text-xs text-[#6b6375]" aria-hidden="true">
                    ▾
                </span>
            </summary>
            <div
                className="absolute top-[calc(100%+0.375rem)] right-0 grid min-w-max rounded-lg border border-[#d8cde8] bg-white p-1 shadow-[0_0.25rem_0.75rem_rgb(0_0_0/12%)]"
                role="group"
                aria-label={t("languagePicker.menuLabel")}
            >
                <button
                    type="button"
                    className="flex items-center gap-2.5 rounded-md border-0 px-3 py-2 text-left font-[inherit] text-inherit bg-transparent hover:bg-[#f3eff9] aria-pressed:bg-[#f3eff9]"
                    aria-pressed={language === "en"}
                    onClick={(event) => {
                        setLanguage("en")
                        event.currentTarget.closest("details")?.removeAttribute("open")
                    }}
                >
                    <img className="block h-4 w-6 object-cover" src="/flags/gb.png" alt="" />
                    English
                </button>
                <button
                    type="button"
                    className="flex items-center gap-2.5 rounded-md border-0 px-3 py-2 text-left font-[inherit] text-inherit bg-transparent hover:bg-[#f3eff9] aria-pressed:bg-[#f3eff9]"
                    aria-pressed={language === "uk"}
                    onClick={(event) => {
                        setLanguage("uk")
                        event.currentTarget.closest("details")?.removeAttribute("open")
                    }}
                >
                    <img className="block h-4 w-6 object-cover" src="/flags/ua.png" alt="" />
                    Українська
                </button>
            </div>
        </details>
    )
}
