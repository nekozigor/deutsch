import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useTranslationLanguage } from "../../providers/LanguageContext"
import { supabase } from "../../supabaseClient"

type WordTile = {
    id: string
    word: string
}

type Exercise = {
    id: number
    source: Record<"en" | "uk", string>
    answer: string[]
    tiles: WordTile[]
}

type SpeechRecognitionResult = {
    isFinal: boolean
    0: { transcript: string }
}
type SpeechRecognitionResultList = {
    [index: number]: SpeechRecognitionResult
    length: number
}
type SpeechRecognitionEvent = {
    resultIndex: number
    results: SpeechRecognitionResultList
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
}
type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition
type SpeechRecognitionWindow = Window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
}

function normalizeSpokenWord(word: string) {
    return word.replace(/\p{P}/gu, "").toLocaleLowerCase("de-DE")
}

function normalizeGermanPhonetics(word: string) {
    return word.replace(/ck/g, "k").replace(/g(?=t$)/g, "k")
}

function getEditDistance(first: string, second: string) {
    let previousRow = Array.from({ length: second.length + 1 }, (_, index) => index)

    for (let firstIndex = 0; firstIndex < first.length; firstIndex += 1) {
        const currentRow = [firstIndex + 1]

        for (let secondIndex = 0; secondIndex < second.length; secondIndex += 1) {
            const substitutionCost = first[firstIndex] === second[secondIndex] ? 0 : 1
            currentRow.push(
                Math.min(
                    currentRow[secondIndex] + 1,
                    previousRow[secondIndex + 1] + 1,
                    previousRow[secondIndex] + substitutionCost,
                ),
            )
        }

        previousRow = currentRow
    }

    return previousRow[second.length]
}

function findSpeechMatch(spokenWord: string, tiles: WordTile[]) {
    const normalizedWord = normalizeSpokenWord(spokenWord)
    const exactMatch = tiles.find(({ word }) => normalizeSpokenWord(word) === normalizedWord)
    if (exactMatch) {
        return exactMatch
    }

    const phoneticWord = normalizeGermanPhonetics(normalizedWord)
    const phoneticMatches = tiles.filter(
        ({ word }) => normalizeGermanPhonetics(normalizeSpokenWord(word)) === phoneticWord,
    )
    if (phoneticMatches.length === 1) {
        return phoneticMatches[0]
    }

    const nearestMatches = tiles
        .map((tile) => ({
            tile,
            distance: getEditDistance(normalizedWord, normalizeSpokenWord(tile.word)),
        }))
        .sort((first, second) => first.distance - second.distance)
    const nearest = nearestMatches[0]
    const maxDistance = Math.max(1, Math.floor(normalizedWord.length * 0.25))

    if (
        !nearest ||
        nearest.distance > maxDistance ||
        nearestMatches[1]?.distance === nearest.distance
    ) {
        return undefined
    }

    return nearest.tile
}

function shuffleItems<T>(items: T[]) {
    const shuffled = [...items]

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        ;[shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]]
    }

    return shuffled
}

function shuffleTiles(tiles: WordTile[]) {
    return shuffleItems(tiles)
}

export default function TranslationWordBankTest() {
    const { t } = useTranslation()
    const { language } = useTranslationLanguage()
    const [exercises, setExercises] = useState<Exercise[]>([])
    const [questionIndex, setQuestionIndex] = useState(0)
    const [bankTiles, setBankTiles] = useState<WordTile[]>([])
    const [selectedTiles, setSelectedTiles] = useState<WordTile[]>([])
    const [answerStatus, setAnswerStatus] = useState<"correct" | "incorrect" | null>(null)
    const [isFinished, setIsFinished] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [loadAttempt, setLoadAttempt] = useState(0)
    const [isListening, setIsListening] = useState(false)
    const [speechError, setSpeechError] = useState<string | null>(null)
    const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)

    useEffect(() => {
        let cancelled = false

        const loadSentences = async () => {
            setIsLoading(true)
            setLoadError(null)

            const { data, error } = await supabase
                .from("sentences")
                .select(
                    "id, german_text, sentence_translations(language_code, translation_text), sentence_tags!inner(tags!inner(name)), sentence_tokens!inner(id, token_text, position)",
                )
                .eq("sentence_tags.tags.name", "Wechselpräpositionen")
                .order("id")

            if (cancelled) {
                return
            }

            if (error) {
                setLoadError(error.message)
                setIsLoading(false)
                return
            }

            try {
                const loadedExercises = shuffleItems(
                    data.map(({ id, sentence_translations, sentence_tokens }) => {
                        const english = sentence_translations.find(
                            ({ language_code }) => language_code === "en",
                        )?.translation_text
                        const ukrainian = sentence_translations.find(
                            ({ language_code }) => language_code === "ua",
                        )?.translation_text

                        if (!english || !ukrainian) {
                            throw new Error(`Sentence ${id} is missing a translation.`)
                        }

                        const answer = sentence_tokens
                            .filter(({ position }) => position !== null)
                            .sort((first, second) => (first.position ?? 0) - (second.position ?? 0))
                            .map(({ token_text }) => token_text)
                        if (answer.length === 0) {
                            throw new Error(`Sentence ${id} has no answer tokens.`)
                        }

                        return {
                            id,
                            source: { en: english, uk: ukrainian },
                            answer,
                            tiles: sentence_tokens.map(({ id: tokenId, token_text }) => ({
                                id: String(tokenId),
                                word: token_text,
                            })),
                        }
                    }),
                )

                setExercises(loadedExercises)
                setQuestionIndex(0)
                setSelectedTiles([])
                setAnswerStatus(null)
                setIsFinished(false)
                if (loadedExercises.length > 0) {
                    setBankTiles(shuffleTiles(loadedExercises[0].tiles))
                }
            } catch (loadError) {
                setLoadError(loadError instanceof Error ? loadError.message : String(loadError))
            } finally {
                setIsLoading(false)
            }
        }

        void loadSentences()
        return () => {
            cancelled = true
        }
    }, [loadAttempt])

    useEffect(() => {
        return () => {
            const recognition = recognitionRef.current
            if (recognition) {
                recognition.onend = null
                recognition.onerror = null
                recognition.onresult = null
                recognition.stop()
            }
        }
    }, [])

    const exercise = exercises[questionIndex]

    if (isLoading) {
        return (
            <section className="word-bank-test">
                <h1>{t("wordBankTest.title")}</h1>
                <p role="status">{t("wordBankTest.loading")}</p>
            </section>
        )
    }

    if (loadError) {
        return (
            <section className="word-bank-test">
                <h1>{t("wordBankTest.title")}</h1>
                <p role="alert">{t("wordBankTest.loadError", { message: loadError })}</p>
                <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
                    {t("wordBankTest.retry")}
                </button>
            </section>
        )
    }

    if (exercises.length === 0) {
        return (
            <section className="word-bank-test">
                <h1>{t("wordBankTest.title")}</h1>
                <p role="status">{t("wordBankTest.empty")}</p>
                <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
                    {t("wordBankTest.retry")}
                </button>
            </section>
        )
    }

    const selectTile = (tile: WordTile) => {
        if (answerStatus === "correct" || selectedTiles.some(({ id }) => id === tile.id)) {
            return
        }

        setSelectedTiles((tiles) => [...tiles, tile])
        setAnswerStatus(null)
        setSpeechError(null)
    }

    const removeTile = (tile: WordTile) => {
        if (answerStatus === "correct") {
            return
        }

        setSelectedTiles((tiles) => tiles.filter(({ id }) => id !== tile.id))
        setAnswerStatus(null)
        setSpeechError(null)
    }

    const checkAnswer = () => {
        const answer = selectedTiles.map(({ word }) => word).join(" ")
        const correctAnswer = exercise.answer.join(" ")
        setAnswerStatus(answer === correctAnswer ? "correct" : "incorrect")
    }

    const startSpeechRecognition = () => {
        const speechWindow = window as SpeechRecognitionWindow
        const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition

        if (!Recognition) {
            setSpeechError(t("wordBankTest.speechUnsupported"))
            return
        }

        setSpeechError(null)
        const recognition = new Recognition()
        recognition.lang = "de-DE"
        recognition.continuous = false
        recognition.interimResults = false
        recognition.onresult = (event) => {
            const result = event.results[event.resultIndex]
            if (!result?.isFinal) {
                return
            }

            const spokenWords = (result[0]?.transcript ?? "").trim().split(/\s+/).filter(Boolean)
            if (spokenWords.length === 0) {
                setSpeechError(t("wordBankTest.speechEmpty"))
                return
            }

            const availableTiles = [...bankTiles]
            const matchedTiles: WordTile[] = []
            for (const spokenWord of spokenWords) {
                const match = findSpeechMatch(spokenWord, availableTiles)
                if (!match) {
                    setSpeechError(t("wordBankTest.speechWordNotFound", { word: spokenWord }))
                    return
                }

                matchedTiles.push(match)
                availableTiles.splice(availableTiles.indexOf(match), 1)
            }

            setSelectedTiles(matchedTiles)
            setAnswerStatus(null)
            setSpeechError(null)
        }
        recognition.onerror = (event) => {
            setSpeechError(t("wordBankTest.speechError", { message: event.error }))
        }
        recognition.onend = () => {
            if (recognitionRef.current === recognition) {
                setIsListening(false)
                recognitionRef.current = null
            }
        }

        try {
            recognition.start()
            recognitionRef.current = recognition
            setIsListening(true)
        } catch (error) {
            setSpeechError(
                t("wordBankTest.speechError", {
                    message: error instanceof Error ? error.message : String(error),
                }),
            )
        }
    }

    const stopSpeechRecognition = () => {
        recognitionRef.current?.stop()
    }

    const advance = () => {
        stopSpeechRecognition()
        if (questionIndex === exercises.length - 1) {
            setIsFinished(true)
            return
        }

        const nextIndex = questionIndex + 1
        setQuestionIndex(nextIndex)
        setBankTiles(shuffleTiles(exercises[nextIndex].tiles))
        setSelectedTiles([])
        setAnswerStatus(null)
    }

    const restart = () => {
        stopSpeechRecognition()
        setQuestionIndex(0)
        setBankTiles(shuffleTiles(exercises[0].tiles))
        setSelectedTiles([])
        setAnswerStatus(null)
        setIsFinished(false)
    }

    return (
        <section className="word-bank-test">
            <h1>{t("wordBankTest.title")}</h1>
            <p>{t("wordBankTest.description")}</p>

            {isFinished ? (
                <div className="word-bank-test__finished" role="status">
                    <p>{t("wordBankTest.finished")}</p>
                    <button type="button" onClick={restart}>
                        {t("wordBankTest.restart")}
                    </button>
                </div>
            ) : (
                <>
                    <div className="word-bank-test__progress">
                        <span>
                            {t("wordBankTest.progress", {
                                current: questionIndex + 1,
                                total: exercises.length,
                            })}
                        </span>
                        <div
                            className="word-bank-test__progress-track"
                            role="progressbar"
                            aria-valuemin={1}
                            aria-valuemax={exercises.length}
                            aria-valuenow={questionIndex + 1}
                        >
                            <div
                                style={{
                                    width: `${((questionIndex + 1) / exercises.length) * 100}%`,
                                }}
                            />
                        </div>
                    </div>

                    <div className="word-bank-test__prompt">
                        <span aria-hidden="true">↗</span>
                        <p>{exercise.source[language]}</p>
                    </div>

                    <p className="word-bank-test__instruction">{t("wordBankTest.instruction")}</p>

                    <button
                        type="button"
                        aria-pressed={isListening}
                        disabled={answerStatus === "correct"}
                        onClick={isListening ? stopSpeechRecognition : startSpeechRecognition}
                    >
                        {isListening
                            ? t("wordBankTest.stopListening")
                            : t("wordBankTest.speakAnswer")}
                    </button>
                    {isListening && <p role="status">{t("wordBankTest.listening")}</p>}
                    {speechError && <p role="alert">{speechError}</p>}

                    <div
                        className="word-bank-test__answer"
                        aria-label={t("wordBankTest.answerLabel")}
                    >
                        {selectedTiles.length === 0 ? (
                            <span className="word-bank-test__placeholder">
                                {t("wordBankTest.placeholder")}
                            </span>
                        ) : (
                            selectedTiles.map((tile, index) => {
                                const positionClass =
                                    answerStatus === null
                                        ? ""
                                        : tile.word === exercise.answer[index]
                                          ? " word-bank-test__tile--correct"
                                          : " word-bank-test__tile--incorrect"

                                return (
                                    <button
                                        key={tile.id}
                                        className={`word-bank-test__tile${positionClass}`}
                                        type="button"
                                        aria-label={t("wordBankTest.removeWord", {
                                            word: tile.word,
                                        })}
                                        disabled={answerStatus === "correct"}
                                        onClick={() => removeTile(tile)}
                                    >
                                        {tile.word}
                                    </button>
                                )
                            })
                        )}
                    </div>

                    <div
                        className="word-bank-test__tiles"
                        aria-label={t("wordBankTest.wordBankLabel")}
                    >
                        {bankTiles.map((tile) => {
                            const isSelected = selectedTiles.some(({ id }) => id === tile.id)

                            return (
                                <button
                                    key={tile.id}
                                    className={`word-bank-test__tile${isSelected ? " word-bank-test__tile--selected" : ""}`}
                                    type="button"
                                    aria-pressed={isSelected}
                                    disabled={isSelected || answerStatus === "correct"}
                                    onClick={() => selectTile(tile)}
                                >
                                    {tile.word}
                                </button>
                            )
                        })}
                    </div>

                    <div className="word-bank-test__actions">
                        {answerStatus === "correct" ? (
                            <button type="button" onClick={advance}>
                                {t(
                                    questionIndex === exercises.length - 1
                                        ? "wordBankTest.finish"
                                        : "wordBankTest.continue",
                                )}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={checkAnswer}
                                disabled={selectedTiles.length === 0}
                            >
                                {t("wordBankTest.check")}
                            </button>
                        )}
                        <button
                            type="button"
                            className="word-bank-test__clear"
                            onClick={() => {
                                setSelectedTiles([])
                                setAnswerStatus(null)
                                setSpeechError(null)
                            }}
                            disabled={selectedTiles.length === 0 || answerStatus === "correct"}
                        >
                            {t("wordBankTest.clear")}
                        </button>
                    </div>

                    {answerStatus && (
                        <p
                            className={`word-bank-test__feedback word-bank-test__feedback--${answerStatus}`}
                            role="status"
                            aria-live="polite"
                        >
                            {t(`wordBankTest.${answerStatus}`)}
                        </p>
                    )}
                </>
            )}
        </section>
    )
}
