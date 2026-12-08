import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useTranslationLanguage } from "../../providers/LanguageContext"
import { fetchGermanSentences } from "../../db/functions"
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition"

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
    const [speechError, setSpeechError] = useState<string | null>(null)

    const handleFinalTranscript = useCallback(
        (transcript: string) => {
            const spokenWords = transcript.trim().split(/\s+/).filter(Boolean)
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
        },
        [bankTiles, t],
    )

    const {
        isListening,
        error: recognitionError,
        startListening,
        stopListening,
    } = useSpeechRecognition({
        interimResults: false,
        onFinalTranscript: handleFinalTranscript,
    })

    const startSpeechRecognition = useCallback(() => {
        setSpeechError(null)
        startListening()
    }, [startListening])

    useEffect(() => {
        if (!recognitionError) {
            return
        }

        setSpeechError(
            recognitionError === "unsupported"
                ? t("wordBankTest.speechUnsupported")
                : t("wordBankTest.speechError", { message: recognitionError }),
        )
    }, [recognitionError, t])

    useEffect(() => {
        let cancelled = false

        const loadSentences = async () => {
            setIsLoading(true)
            setLoadError(null)

            const data = await fetchGermanSentences()

            if (cancelled) {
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

    const exercise = exercises[questionIndex]

    if (isLoading) {
        return (
            <section className="mx-auto max-w-[44rem] text-center">
                <p role="status">{t("wordBankTest.loading")}</p>
            </section>
        )
    }

    if (loadError) {
        return (
            <section className="mx-auto max-w-[44rem] text-center">
                <p role="alert">{t("wordBankTest.loadError", { message: loadError })}</p>
                <button
                    type="button"
                    className="min-h-11 rounded-lg border border-[#c9bddb] bg-white px-4 py-2 font-semibold"
                    onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                >
                    {t("wordBankTest.retry")}
                </button>
            </section>
        )
    }

    if (exercises.length === 0) {
        return (
            <section className="mx-auto max-w-[44rem] text-center">
                <p role="status">{t("wordBankTest.empty")}</p>
                <button
                    type="button"
                    className="min-h-11 rounded-lg border border-[#c9bddb] bg-white px-4 py-2 font-semibold"
                    onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                >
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

    const stopSpeechRecognition = stopListening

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
        <section className="box-border min-h-[31rem] w-full rounded-xl border border-[#d8cde8] bg-white p-8 text-center shadow-[0_0.35rem_0.9rem_rgb(34_18_54/12%)] max-sm:min-h-0 max-sm:p-3">
            {isFinished ? (
                <div
                    className="mt-8 rounded-2xl border border-[#d8cde8] bg-white p-8"
                    role="status"
                >
                    <p className="mt-0 text-xl font-bold text-[#08060d]">
                        {t("wordBankTest.finished")}
                    </p>
                    <button
                        type="button"
                        className="min-h-11 rounded-lg border border-[#c9bddb] bg-white px-4 py-2 font-semibold"
                        onClick={restart}
                    >
                        {t("wordBankTest.restart")}
                    </button>
                </div>
            ) : (
                <>
                    <div className="flex items-center gap-4 rounded-2xl border border-[#d8cde8] bg-white px-6 py-5 text-left shadow-[0_4px_0_#b9a6d1] max-sm:p-3">
                        <span
                            className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#6b3db5] text-xl text-white"
                            aria-hidden="true"
                        >
                            ↗
                        </span>
                        <p className="m-0 text-xl font-semibold text-[#08060d] max-sm:text-[1.05rem]">
                            {exercise.source[language]}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="mx-auto mt-5 grid h-[3.75rem] w-[3.75rem] place-items-center rounded-full border-0 bg-[#6b3db5] p-3 text-white disabled:cursor-default disabled:opacity-65 aria-pressed:bg-[#c62828]"
                        aria-pressed={isListening}
                        aria-label={
                            isListening
                                ? t("wordBankTest.stopListening")
                                : t("wordBankTest.speakAnswer")
                        }
                        title={
                            isListening
                                ? t("wordBankTest.stopListening")
                                : t("wordBankTest.speakAnswer")
                        }
                        disabled={answerStatus === "correct"}
                        onClick={isListening ? stopSpeechRecognition : startSpeechRecognition}
                    >
                        {isListening ? (
                            <svg
                                className="h-7 w-7 fill-current stroke-current stroke-[1.8]"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <rect x="7" y="7" width="10" height="10" rx="1" />
                            </svg>
                        ) : (
                            <svg
                                className="h-7 w-7 fill-current stroke-current stroke-[1.8] [&_path]:fill-none"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <rect x="9" y="3" width="6" height="11" rx="3" />
                                <path d="M5.5 11.5v.5a6.5 6.5 0 0 0 13 0v-.5" />
                                <path d="M12 18.5V21M8.5 21h7" />
                            </svg>
                        )}
                    </button>
                    {isListening && <p role="status">{t("wordBankTest.listening")}</p>}
                    {speechError && <p role="alert">{speechError}</p>}

                    <div
                        className="flex min-h-20 flex-wrap content-center justify-center gap-[0.55rem] border-b-2 border-[#cfc5dd] p-3"
                        aria-label={t("wordBankTest.answerLabel")}
                    >
                        {selectedTiles.length === 0 ? (
                            <span className="text-[#81798b]">{t("wordBankTest.placeholder")}</span>
                        ) : (
                            selectedTiles.map((tile, index) => {
                                const positionClass =
                                    answerStatus === null
                                        ? ""
                                        : tile.word === exercise.answer[index]
                                          ? " border-[#16803c] bg-[#16803c] text-white opacity-100"
                                          : " border-[#c62828] bg-[#c62828] text-white"

                                return (
                                    <button
                                        key={tile.id}
                                        className={`min-h-11 w-max justify-self-center rounded-[0.65rem] border border-[#c9bddb] border-b-[3px] px-3 py-2 font-semibold text-[#352a44] disabled:cursor-default disabled:opacity-65${positionClass || " bg-white"}`}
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
                        className="my-6 flex flex-wrap justify-center gap-[0.65rem_0.5rem]"
                        aria-label={t("wordBankTest.wordBankLabel")}
                    >
                        {bankTiles.map((tile) => {
                            const isSelected = selectedTiles.some(({ id }) => id === tile.id)

                            return (
                                <button
                                    key={tile.id}
                                    className={
                                        isSelected
                                            ? "min-h-11 w-max justify-self-center rounded-[0.65rem] border border-[#c9c4d0] border-b-[#aaa4b2] border-b-[3px] bg-[#e8e6eb] px-3 py-2 font-semibold text-[#77717f] opacity-100"
                                            : "min-h-11 w-max justify-self-center rounded-[0.65rem] border border-[#c9bddb] border-b-[3px] bg-white px-3 py-2 font-semibold text-[#352a44] hover:bg-[#f7f3fc] disabled:cursor-default disabled:opacity-65"
                                    }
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

                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                        {answerStatus === "correct" ? (
                            <button
                                type="button"
                                className="min-h-11 min-w-40 rounded-[0.65rem] border border-[#6b3db5] border-b-[#4a2784] border-b-[3px] bg-[#6b3db5] px-4 py-2 font-semibold text-white"
                                onClick={advance}
                            >
                                {t(
                                    questionIndex === exercises.length - 1
                                        ? "wordBankTest.finish"
                                        : "wordBankTest.continue",
                                )}
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="min-h-11 min-w-40 rounded-[0.65rem] border border-[#6b3db5] border-b-[#4a2784] border-b-[3px] bg-[#6b3db5] px-4 py-2 font-semibold text-white disabled:border-[#b6a8ca] disabled:bg-[#b6a8ca]"
                                onClick={checkAnswer}
                                disabled={selectedTiles.length === 0}
                            >
                                {t("wordBankTest.check")}
                            </button>
                        )}
                        <button
                            type="button"
                            className="min-h-11 rounded-[0.65rem] border border-[#c9bddb] border-b-[3px] bg-white px-4 py-2 font-semibold text-[#6b3db5] disabled:cursor-default disabled:opacity-65"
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
                            className={
                                answerStatus === "correct"
                                    ? "mt-4 min-h-6 font-bold text-[#16803c]"
                                    : "mt-4 min-h-6 font-bold text-[#b42318]"
                            }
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
