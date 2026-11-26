import { createRoute } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { supabase } from "../supabaseClient"
import { type Database } from "../types/supabase"
import { Route as rootRoute } from "./__root"

type Gender = Database["public"]["Enums"]["gender_enum"]
type TranslationSet = Record<Database["public"]["Enums"]["translation_code"], string>
type WordEntry = {
    word: string
    translations: TranslationSet
}
type VerbEntry = {
    word: string
    translations: TranslationSet
    auxiliary_verb: "haben" | "sein"
    is_irregular?: boolean
    presens_3sg?: string
    praeteritum_3sg?: string
    perfekt_form?: string
}
type WordInsertFile = {
    topic: string
    words: (WordEntry & { gender: Gender })[]
    verbs: VerbEntry[]
}
type SentenceExercise = {
    source: Record<"en" | "uk", string>
    answer: string[]
    tiles?: { id: string; word: string }[]
}
type SentenceDistractors = {
    declension: string[]
    verbs: string[]
    nouns: string[]
}
type SentenceInsertFile = {
    topic: string
    distractors?: SentenceDistractors
    sentences: SentenceExercise[]
}

function validateInsertFile(file: {
    topic: string
    words: (WordEntry & { gender: string })[]
    verbs: (Omit<VerbEntry, "auxiliary_verb"> & { auxiliary_verb: string })[]
}): WordInsertFile {
    const validateTranslations = (word: string, translations: TranslationSet) => {
        for (const language of ["ua", "en"] as const) {
            if (!translations[language].trim()) {
                throw new Error(`Missing ${language} translation for "${word}".`)
            }
        }

        return translations
    }

    return {
        topic: file.topic,
        words: file.words.map(({ word, gender, translations }) => {
            if (gender !== "m" && gender !== "f" && gender !== "n") {
                throw new Error(`Invalid gender for "${word}".`)
            }

            return { word, gender, translations: validateTranslations(word, translations) }
        }),
        verbs: file.verbs.map((verb) => {
            if (verb.auxiliary_verb !== "haben" && verb.auxiliary_verb !== "sein") {
                throw new Error(`Invalid auxiliary verb for "${verb.word}".`)
            }

            return {
                ...verb,
                translations: validateTranslations(verb.word, verb.translations),
                auxiliary_verb: verb.auxiliary_verb,
            }
        }),
    }
}

const wordInsertFiles = Object.entries(
    import.meta.glob<WordInsertFile>("../../inserts/words/*.json", {
        eager: true,
        import: "default",
    }),
)
    .sort(([firstPath], [secondPath]) => firstPath.localeCompare(secondPath))
    .map(([, file]) => validateInsertFile(file))

const sentenceInsertFiles = Object.entries(
    import.meta.glob<SentenceInsertFile>("../../inserts/sentences/*.json", {
        eager: true,
        import: "default",
    }),
)
    .sort(([firstPath], [secondPath]) => firstPath.localeCompare(secondPath))
    .map(([, file]) => file)

const getWordKey = (
    partOfSpeech: Database["public"]["Enums"]["part_of_speech_enum"],
    word: string,
) => `${partOfSpeech}:${word}`

function createSentenceSlug(germanText: string) {
    let hash = 0
    for (let index = 0; index < germanText.length; index += 1) {
        hash = Math.imul(hash, 31) + germanText.charCodeAt(index)
    }

    const suffix = (hash >>> 0).toString(36)
    const slugBase =
        germanText
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/ß/g, "ss")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "sentence"

    return `${slugBase.slice(0, 99 - suffix.length)}-${suffix}`
}

function stripPunctuation(token: string) {
    return token.replace(/\p{P}/gu, "")
}

function chooseDecoys(
    candidates: string[],
    answer: string[],
    count: number,
    offset: number,
    lowercase: boolean,
) {
    if (candidates.length === 0) {
        return []
    }

    const answerWords = new Set(answer.map((word) => word.toLowerCase()))
    const start = offset % candidates.length
    const rotatedCandidates = [...candidates.slice(start), ...candidates.slice(0, start)]
    const decoys: string[] = []

    for (const candidate of rotatedCandidates) {
        const cleaned = stripPunctuation(candidate)
        const token = lowercase ? cleaned.toLowerCase() : cleaned
        if (
            !token ||
            answerWords.has(token.toLowerCase()) ||
            decoys.some((decoy) => decoy.toLowerCase() === token.toLowerCase())
        ) {
            continue
        }

        decoys.push(token)
        if (decoys.length === count) {
            break
        }
    }

    return decoys
}

async function importWordFile(file: WordInsertFile) {
    const entries = [
        ...file.words.map(({ word }) => ({
            word,
            part_of_speech: "noun" as const,
        })),
        ...file.verbs.map(({ word }) => ({
            word,
            part_of_speech: "verb" as const,
        })),
    ]
    const names = entries.map(({ word }) => word)
    const { data: existingWords, error: existingWordsError } = await supabase
        .from("words")
        .select("id, word, part_of_speech")
        .in("part_of_speech", ["noun", "verb"])
        .in("word", names)

    if (existingWordsError) {
        throw existingWordsError
    }

    const wordIds = new Map(
        existingWords.map(({ id, word, part_of_speech }) => [getWordKey(part_of_speech, word), id]),
    )
    const newEntries = entries.filter(
        ({ word, part_of_speech }) => !wordIds.has(getWordKey(part_of_speech, word)),
    )

    if (newEntries.length > 0) {
        const { data: insertedWords, error: insertWordsError } = await supabase
            .from("words")
            .insert(newEntries)
            .select("id, word, part_of_speech")

        if (insertWordsError) {
            throw insertWordsError
        }

        for (const { id, word, part_of_speech } of insertedWords) {
            wordIds.set(getWordKey(part_of_speech, word), id)
        }
    }

    const nouns = file.words.map(({ word, gender }) => {
        const wordId = wordIds.get(getWordKey("noun", word))
        if (wordId === undefined) {
            throw new Error(`Could not find the ID for word "${word}".`)
        }
        return { word_id: wordId, gender }
    })

    const { error: nounsError } = await supabase
        .from("nouns")
        .upsert(nouns, { onConflict: "word_id" })

    if (nounsError) {
        throw nounsError
    }

    const verbs = file.verbs.map(({ word, translations: _translations, ...verb }) => {
        const wordId = wordIds.get(getWordKey("verb", word))
        if (wordId === undefined) {
            throw new Error(`Could not find the ID for verb "${word}".`)
        }
        return { word_id: wordId, ...verb }
    })

    const { error: verbsError } = await supabase
        .from("verbs")
        .upsert(verbs, { onConflict: "word_id" })

    if (verbsError) {
        throw verbsError
    }

    const wordTranslations = [
        ...file.words.map(({ word, translations }) => ({
            wordId: wordIds.get(getWordKey("noun", word)),
            word,
            translations,
        })),
        ...file.verbs.map(({ word, translations }) => ({
            wordId: wordIds.get(getWordKey("verb", word)),
            word,
            translations,
        })),
    ].flatMap(({ wordId, word, translations }) => {
        if (wordId === undefined) {
            throw new Error(`Could not find the ID for word "${word}" to save its translation.`)
        }

        return (["ua", "en"] as const).map((language_code) => ({
            word_id: wordId,
            language_code,
            translation_text: translations[language_code],
        }))
    })

    const { error: translationsError } = await supabase
        .from("words_translate")
        .upsert(wordTranslations, {
            onConflict: "word_id,language_code,translation_text",
            ignoreDuplicates: true,
        })

    if (translationsError) {
        throw translationsError
    }

    const { data: tag, error: tagError } = await supabase
        .from("tags")
        .upsert({ name: file.topic }, { onConflict: "name" })
        .select("id")
        .single()

    if (tagError) {
        throw tagError
    }

    const wordTags = [...nouns, ...verbs].map(({ word_id }) => ({
        word_id,
        tag_id: tag.id,
    }))
    const { error: wordTagsError } = await supabase
        .from("word_tags")
        .upsert(wordTags, { onConflict: "word_id,tag_id" })

    if (wordTagsError) {
        throw wordTagsError
    }

    return { nouns: nouns.length, verbs: verbs.length }
}

async function importSentenceFile(file: SentenceInsertFile) {
    const germanSentences = file.sentences.map(({ answer }) => answer.join(" "))
    const { data: existingSentences, error: existingSentencesError } = await supabase
        .from("sentences")
        .select("id, german_text")
        .in("german_text", germanSentences)

    if (existingSentencesError) {
        throw existingSentencesError
    }

    const sentenceIds = new Map(existingSentences.map(({ id, german_text }) => [german_text, id]))
    const newSentences = germanSentences
        .filter((german_text) => !sentenceIds.has(german_text))
        .map((german_text) => ({ german_text, slug: createSentenceSlug(german_text) }))

    if (newSentences.length > 0) {
        const { data: insertedSentences, error: insertSentencesError } = await supabase
            .from("sentences")
            .insert(newSentences)
            .select("id, german_text")

        if (insertSentencesError) {
            throw insertSentencesError
        }

        for (const { id, german_text } of insertedSentences) {
            sentenceIds.set(german_text, id)
        }
    }

    const sentenceTranslations = file.sentences.flatMap(({ source, answer }) => {
        const german_text = answer.join(" ")
        const sentenceId = sentenceIds.get(german_text)
        if (sentenceId === undefined) {
            throw new Error(`Could not find the ID for sentence "${german_text}".`)
        }

        return [
            { sentence_id: sentenceId, language_code: "ua" as const, translation_text: source.uk },
            { sentence_id: sentenceId, language_code: "en" as const, translation_text: source.en },
        ]
    })

    const { error: translationsError } = await supabase
        .from("sentence_translations")
        .upsert(sentenceTranslations, {
            onConflict: "sentence_id,language_code,translation_text",
            ignoreDuplicates: true,
        })

    if (translationsError) {
        throw translationsError
    }

    const { data: tag, error: tagError } = await supabase
        .from("tags")
        .upsert({ name: file.topic }, { onConflict: "name" })
        .select("id")
        .single()

    if (tagError) {
        throw tagError
    }

    const sentenceTags = germanSentences.map((german_text) => {
        const sentenceId = sentenceIds.get(german_text)
        if (sentenceId === undefined) {
            throw new Error(`Could not find the ID for sentence "${german_text}".`)
        }
        return { sentence_id: sentenceId, tag_id: tag.id }
    })
    const { error: sentenceTagsError } = await supabase
        .from("sentence_tags")
        .upsert(sentenceTags, { onConflict: "sentence_id,tag_id" })

    if (sentenceTagsError) {
        throw sentenceTagsError
    }

    const getSentenceId = (germanText: string) => {
        const sentenceId = sentenceIds.get(germanText)
        if (sentenceId === undefined) {
            throw new Error(`Could not find the ID for sentence "${germanText}".`)
        }
        return sentenceId
    }

    const sentenceTokens = file.sentences.flatMap(({ answer, tiles }, sentenceIndex) => {
        const germanText = answer.join(" ")
        const sentenceId = getSentenceId(germanText)
        const answerTokens = answer.map((token, index) => {
            const cleaned = stripPunctuation(token)
            return index === 0 ? cleaned.toLowerCase() : cleaned
        })
        let decoyTokens: string[]

        if (file.distractors) {
            decoyTokens = [
                ...chooseDecoys(file.distractors.declension, answerTokens, 2, sentenceIndex, true),
                ...chooseDecoys(file.distractors.verbs, answerTokens, 1, sentenceIndex, true),
                ...chooseDecoys(file.distractors.nouns, answerTokens, 1, sentenceIndex, false),
            ]
        } else {
            const remainingAnswerTokens = new Map<string, number>()
            for (const token of answerTokens) {
                const normalized = token.toLowerCase()
                remainingAnswerTokens.set(
                    normalized,
                    (remainingAnswerTokens.get(normalized) ?? 0) + 1,
                )
            }

            decoyTokens = []
            for (const { word } of tiles ?? []) {
                const cleaned = stripPunctuation(word)
                const normalized = cleaned.toLowerCase()
                const remainingCount = remainingAnswerTokens.get(normalized) ?? 0
                if (remainingCount > 0) {
                    remainingAnswerTokens.set(normalized, remainingCount - 1)
                } else if (!decoyTokens.includes(cleaned)) {
                    decoyTokens.push(cleaned)
                }
            }
        }

        return [
            ...answerTokens.map((token_text, index) => ({
                sentence_id: sentenceId,
                token_text,
                position: index + 1,
            })),
            ...decoyTokens.map((token_text) => ({
                sentence_id: sentenceId,
                token_text,
                position: null,
            })),
        ]
    })

    const sentenceIdsToReplace = [
        ...new Set(file.sentences.map(({ answer }) => getSentenceId(answer.join(" ")))),
    ]
    const { error: deleteSentenceTokensError } = await supabase
        .from("sentence_tokens")
        .delete()
        .in("sentence_id", sentenceIdsToReplace)

    if (deleteSentenceTokensError) {
        throw deleteSentenceTokensError
    }

    const { error: sentenceTokensError } = await supabase
        .from("sentence_tokens")
        .insert(sentenceTokens)

    if (sentenceTokensError) {
        throw sentenceTokensError
    }

    return file.sentences.length
}

// oxlint-disable-next-line react/only-export-components
function ImportWordsPage() {
    const { t } = useTranslation()
    const [isLoading, setIsLoading] = useState(false)
    const [status, setStatus] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    const importAll = async () => {
        setIsLoading(true)
        setStatus(null)
        setError(null)

        let importedWordFiles = 0
        let importedSentenceFiles = 0
        let nounCount = 0
        let verbCount = 0
        let sentenceCount = 0
        const failures: string[] = []

        try {
            for (const file of wordInsertFiles) {
                try {
                    const counts = await importWordFile(file)
                    importedWordFiles += 1
                    nounCount += counts.nouns
                    verbCount += counts.verbs
                } catch (importError) {
                    const message =
                        importError instanceof Error
                            ? importError.message
                            : t("importWords.fallbackError")
                    failures.push(`${file.topic}: ${message}`)
                }
            }

            for (const file of sentenceInsertFiles) {
                try {
                    sentenceCount += await importSentenceFile(file)
                    importedSentenceFiles += 1
                } catch (importError) {
                    const message =
                        importError instanceof Error
                            ? importError.message
                            : t("importWords.fallbackError")
                    failures.push(`${file.topic}: ${message}`)
                }
            }

            setStatus(
                t("importWords.complete", {
                    wordFiles: importedWordFiles,
                    sentenceFiles: importedSentenceFiles,
                    nouns: nounCount,
                    verbs: verbCount,
                    sentences: sentenceCount,
                }),
            )
            if (failures.length > 0) {
                setError(t("importWords.error", { message: failures.join(" | ") }))
            }
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <main className="page">
            <section className="word-import">
                <h1>{t("importWords.title")}</h1>
                <p>{t("importWords.description")}</p>

                <div className="word-import__topics">
                    <button type="button" onClick={importAll} disabled={isLoading}>
                        {isLoading ? t("importWords.loading") : t("importWords.loadAll")}
                    </button>
                </div>

                {status && <p role="status">{status}</p>}
                {error && <p role="alert">{error}</p>}
            </section>
        </main>
    )
}

export const Route = createRoute({
    getParentRoute: () => rootRoute,
    path: "/import-words",
    component: ImportWordsPage,
})
