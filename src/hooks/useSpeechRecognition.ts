import { useCallback, useEffect, useRef, useState } from "react"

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

type UseSpeechRecognitionOptions = {
    lang?: string
    continuous?: boolean
    interimResults?: boolean
    onFinalTranscript?: (transcript: string) => void
}

export function useSpeechRecognition({
    lang = "de-DE",
    continuous = true,
    interimResults = true,
    onFinalTranscript,
}: UseSpeechRecognitionOptions = {}) {
    const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)
    const shouldStopRef = useRef(false)
    const [finalText, setFinalText] = useState("")
    const [interimText, setInterimText] = useState("")
    const [isListening, setIsListening] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        return () => {
            shouldStopRef.current = true
            recognitionRef.current?.abort()
        }
    }, [])

    const startListening = useCallback(() => {
        if (typeof window === "undefined") {
            setError("unsupported")
            return
        }

        const speechWindow = window as SpeechRecognitionWindow
        const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition

        if (!Recognition) {
            setError("unsupported")
            return
        }

        shouldStopRef.current = false
        setError(null)
        setInterimText("")

        const recognition = new Recognition()
        recognition.lang = lang
        recognition.continuous = continuous
        recognition.interimResults = interimResults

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
                    onFinalTranscript?.(transcript)
                } else {
                    nextInterim += `${nextInterim ? " " : ""}${transcript}`
                }
            }

            setInterimText(nextInterim)
        }

        recognition.onerror = (event) => {
            setError(event.error)
            setIsListening(false)
        }

        recognition.onend = () => {
            if (recognitionRef.current !== recognition) {
                return
            }

            if (continuous && !shouldStopRef.current) {
                try {
                    recognition.start()
                } catch {
                    setIsListening(false)
                    recognitionRef.current = null
                }
            } else {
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
                recognitionError instanceof Error
                    ? recognitionError.message
                    : String(recognitionError),
            )
        }
    }, [continuous, interimResults, lang, onFinalTranscript])

    const stopListening = useCallback(() => {
        shouldStopRef.current = true
        recognitionRef.current?.stop()
    }, [])

    const clearText = useCallback(() => {
        setFinalText("")
        setInterimText("")
        setError(null)
    }, [])

    const displayedText = `${finalText}${finalText && interimText ? " " : ""}${interimText}`

    return {
        finalText,
        interimText,
        displayedText,
        isListening,
        error,
        startListening,
        stopListening,
        clearText,
    }
}
