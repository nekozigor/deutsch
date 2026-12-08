import { useTranslation } from "react-i18next"
import { useSpeechRecognition } from "../hooks/useSpeechRecognition"

export default function SpeechToText() {
    const { t } = useTranslation()
    const { displayedText, isListening, error, startListening, stopListening, clearText } =
        useSpeechRecognition()
    const localizedError =
        error === "unsupported"
            ? t("speechToText.unsupported")
            : error
              ? t("speechToText.error", { message: error })
              : null

    return (
        <section className="speech-to-text" aria-labelledby="speech-to-text-title">
            <h1 id="speech-to-text-title">{t("speechToText.title")}</h1>
            <p className="speech-to-text__description">{t("speechToText.description")}</p>

            <div className="speech-to-text__controls">
                <button
                    type="button"
                    className="speech-to-text__listen"
                    onClick={isListening ? stopListening : startListening}
                >
                    {isListening ? t("speechToText.stop") : t("speechToText.start")}
                </button>
                <button type="button" onClick={clearText} disabled={!displayedText && !error}>
                    {t("speechToText.clear")}
                </button>
            </div>

            {isListening && (
                <p className="speech-to-text__status" role="status">
                    {t("speechToText.listening")}
                </p>
            )}
            {localizedError && (
                <p className="speech-to-text__error" role="alert">
                    {localizedError}
                </p>
            )}

            <div
                className="speech-to-text__output"
                aria-label={t("speechToText.outputLabel")}
                aria-live="polite"
            >
                {displayedText || (
                    <span className="speech-to-text__placeholder">
                        {t("speechToText.placeholder")}
                    </span>
                )}
            </div>
        </section>
    )
}
