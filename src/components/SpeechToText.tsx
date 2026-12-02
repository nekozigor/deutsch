import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

type SpeechRecognitionResult = {
    isFinal: boolean
    0: { transcript: string }
}

type SpeechRecognitionEvent = {
    resultIndex: number
    results: {
        [index: number]: SpeechRecognitionResult
        length: number
    }
}

type SpeechRecognitionErrorEvent = {
    error: string
}

type BrowserSpeechRecognition = {
    lang: string
    continuous: boolean
    interimResults: boolean
    onresult: ((event: SpeechRecognitionEvent) => void) | null
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
    onend: (() => void) | null
    start: () => void
    stop: () => void
    abort: () => void
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition
type SpeechRecognitionWindow = Window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
}

export default function SpeechToText() {
    const { t } = useTranslation()
    const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)
    const [finalText, setFinalText] = useState("")
    const [interimText, setInterimText] = useState("")
    const [isListening, setIsListening] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        return () => {
            recognitionRef.current?.abort()
        }
    }, [])

    const startListening = () => {
        const speechWindow = window as SpeechRecognitionWindow
        const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition

        if (!Recognition) {
            setError(t("speechToText.unsupported"))
            return
        }

        setError(null)
        setInterimText("")

        const recognition = new Recognition()
        recognition.lang = "de-DE"
        recognition.continuous = true
        recognition.interimResults = true

        recognition.onresult = (event) => {
            let nextInterim = ""

            for (let index = event.resultIndex; index < event.results.length; index += 1) {
                const result = event.results[index]
                const transcript = result?.[0]?.transcript.trim() ?? ""
                if (!transcript) {
                    continue
                }

                if (result.isFinal) {
                    setFinalText((text) => `${text}${text ? " " : ""}${transcript}`)
                } else {
                    nextInterim += `${nextInterim ? " " : ""}${transcript}`
                }
            }

            setInterimText(nextInterim)
        }

        recognition.onerror = (event) => {
            setError(t("speechToText.error", { message: event.error }))
            setIsListening(false)
        }

        recognition.onend = () => {
            if (recognitionRef.current === recognition) {
                setIsListening(false)
                setInterimText("")
                recognitionRef.current = null
            }
        }

        try {
            recognition.start()
            recognitionRef.current = recognition
            setIsListening(true)
        } catch (recognitionError) {
            setError(
                t("speechToText.error", {
                    message:
                        recognitionError instanceof Error
                            ? recognitionError.message
                            : String(recognitionError),
                }),
            )
        }
    }

    const stopListening = () => {
        recognitionRef.current?.stop()
    }

    const clearText = () => {
        setFinalText("")
        setInterimText("")
        setError(null)
    }

    const displayedText = `${finalText}${finalText && interimText ? " " : ""}${interimText}`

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
            {error && (
                <p className="speech-to-text__error" role="alert">
                    {error}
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
