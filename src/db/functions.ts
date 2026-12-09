import { and, asc, eq, inArray } from "drizzle-orm"
import { createServerFn } from "@tanstack/react-start"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { db } from "./index"
import {
    nouns,
    verbs,
    sentences,
    sentences as sentencesTable,
    sentenceTags,
    sentenceTokens,
    sentenceTranslations,
    tags,
    words,
    wordTags,
    wordsTranslate,
} from "./schema"

async function getOrCreateTag(name: string) {
    let insertedTag: { id: number } | undefined
    try {
        ;[insertedTag] = await db
            .insert(tags)
            .values({ name })
            .onConflictDoNothing()
            .returning({ id: tags.id })
    } catch (error) {
        const cause = error instanceof Error && error.cause ? error.cause : error
        console.error(`Failed to insert tag "${name}"`, cause)
        throw error
    }

    if (insertedTag) {
        return insertedTag
    }

    const [existingTag] = await db.select({ id: tags.id }).from(tags).where(eq(tags.name, name))

    if (!existingTag) {
        throw new Error(`Tag "${name}" was not found after insert conflict`)
    }

    return existingTag
}

export const fetchAllTags = createServerFn({ method: "GET" }).handler(async () => {
    return db.select({ id: tags.id, name: tags.name }).from(tags).orderBy(asc(tags.name))
})

export const fetchNouns = createServerFn({ method: "GET" })
    .validator((data: { offset: number; topicIds: number[] | null }) => data)
    .handler(async ({ data }) => {
        if (data.topicIds === null) {
            const rows = await db
                .select({
                    id: words.id,
                    word: words.word,
                    gender: nouns.gender,
                })
                .from(words)
                .innerJoin(nouns, eq(nouns.wordId, words.id))
                .where(eq(words.partOfSpeech, "noun"))
                .orderBy(asc(words.id))
                .limit(100)
                .offset(data.offset)

            const translations = await db
                .select({
                    wordId: wordsTranslate.wordId,
                    languageCode: wordsTranslate.languageCode,
                    translationText: wordsTranslate.translationText,
                })
                .from(wordsTranslate)
                .where(
                    inArray(
                        wordsTranslate.wordId,
                        rows.map((row) => row.id),
                    ),
                )

            return rows.map((row) => ({
                id: row.id,
                word: row.word,
                nouns: { gender: row.gender },
                words_translate: translations
                    .filter((translation) => translation.wordId === row.id)
                    .map((translation) => ({
                        language_code: translation.languageCode,
                        translation_text: translation.translationText,
                    })),
            }))
        }

        const rows = await db
            .select({
                id: words.id,
                word: words.word,
                gender: nouns.gender,
            })
            .from(words)
            .innerJoin(nouns, eq(nouns.wordId, words.id))
            .innerJoin(wordTags, eq(wordTags.wordId, words.id))
            .where(and(eq(words.partOfSpeech, "noun"), inArray(wordTags.tagId, data.topicIds)))
            .orderBy(asc(words.id))
            .limit(100)
            .offset(data.offset)

        const translations = await db
            .select({
                wordId: wordsTranslate.wordId,
                languageCode: wordsTranslate.languageCode,
                translationText: wordsTranslate.translationText,
            })
            .from(wordsTranslate)
            .where(
                inArray(
                    wordsTranslate.wordId,
                    rows.map((row) => row.id),
                ),
            )

        return rows.map((row) => ({
            id: row.id,
            word: row.word,
            nouns: { gender: row.gender },
            words_translate: translations
                .filter((translation) => translation.wordId === row.id)
                .map((translation) => ({
                    language_code: translation.languageCode,
                    translation_text: translation.translationText,
                })),
        }))
    })

export const fetchGermanSentences = createServerFn({ method: "GET" }).handler(async () => {
    const exerciseSentences = await db
        .select({
            id: sentences.id,
            germanText: sentences.germanText,
        })
        .from(sentences)
        .innerJoin(sentenceTags, eq(sentenceTags.sentenceId, sentences.id))
        .innerJoin(tags, eq(tags.id, sentenceTags.tagId))
        .where(eq(tags.name, "Wechselpräpositionen"))
        .orderBy(asc(sentences.id))

    if (exerciseSentences.length === 0) {
        return []
    }

    const ids = exerciseSentences.map((sentence) => sentence.id)
    const translations = await db
        .select()
        .from(sentenceTranslations)
        .where(inArray(sentenceTranslations.sentenceId, ids))
    const tokens = await db
        .select()
        .from(sentenceTokens)
        .where(inArray(sentenceTokens.sentenceId, ids))
        .orderBy(asc(sentenceTokens.position))

    return exerciseSentences.map((sentence) => ({
        id: sentence.id,
        german_text: sentence.germanText,
        sentence_translations: translations
            .filter((translation) => translation.sentenceId === sentence.id)
            .map((translation) => ({
                language_code: translation.languageCode,
                translation_text: translation.translationText,
            })),
        sentence_tokens: tokens
            .filter((token) => token.sentenceId === sentence.id)
            .map((token) => ({
                id: token.id,
                token_text: token.tokenText,
                position: token.position,
            })),
    }))
})

export const addWord = createServerFn({ method: "POST" })
    .validator(
        (data: { word: string; partOfSpeech: "noun" | "verb" | "adjective" | "other" }) => data,
    )
    .handler(async ({ data }) => {
        await db.insert(words).values({
            word: data.word,
            partOfSpeech: data.partOfSpeech,
        })
    })

export const importExerciseFiles = createServerFn({ method: "POST" }).handler(async () => {
    const root = process.cwd()
    const wordDirectory = path.join(root, "inserts", "words")
    const sentenceDirectory = path.join(root, "inserts", "sentences")
    const wordFiles = (await readdir(wordDirectory)).filter((file) => file.endsWith(".json"))
    const sentenceFiles = (await readdir(sentenceDirectory)).filter((file) =>
        file.endsWith(".json"),
    )

    let nounCount = 0
    let verbCount = 0
    let sentenceCount = 0

    for (const fileName of wordFiles) {
        const file = JSON.parse(await readFile(path.join(wordDirectory, fileName), "utf8")) as {
            topic: string
            words: Array<{
                word: string
                gender: "m" | "f" | "n"
                translations: Record<"en" | "ua", string>
            }>
            verbs: Array<{
                word: string
                auxiliary_verb: "haben" | "sein"
                is_irregular?: boolean
                presens_3sg?: string
                praeteritum_3sg?: string
                perfekt_form?: string
                translations: Record<"en" | "ua", string>
            }>
        }

        const tag = await getOrCreateTag(file.topic)

        for (const entry of file.words) {
            let [word] = await db
                .select({ id: words.id })
                .from(words)
                .where(and(eq(words.word, entry.word), eq(words.partOfSpeech, "noun")))

            if (!word) {
                ;[word] = await db
                    .insert(words)
                    .values({ word: entry.word, partOfSpeech: "noun" })
                    .returning({ id: words.id })
            }

            await db
                .insert(nouns)
                .values({ wordId: word.id, gender: entry.gender })
                .onConflictDoUpdate({
                    target: nouns.wordId,
                    set: { gender: entry.gender },
                })

            await db
                .insert(wordTags)
                .values({ wordId: word.id, tagId: tag.id })
                .onConflictDoNothing()

            await db
                .insert(wordsTranslate)
                .values([
                    {
                        wordId: word.id,
                        languageCode: "en",
                        translationText: entry.translations.en,
                    },
                    {
                        wordId: word.id,
                        languageCode: "ua",
                        translationText: entry.translations.ua,
                    },
                ])
                .onConflictDoNothing()
            nounCount += 1
        }

        for (const entry of file.verbs) {
            let [word] = await db
                .select({ id: words.id })
                .from(words)
                .where(and(eq(words.word, entry.word), eq(words.partOfSpeech, "verb")))

            if (!word) {
                ;[word] = await db
                    .insert(words)
                    .values({ word: entry.word, partOfSpeech: "verb" })
                    .returning({ id: words.id })
            }

            await db
                .insert(verbs)
                .values({
                    wordId: word.id,
                    auxiliaryVerb: entry.auxiliary_verb,
                    isIrregular: entry.is_irregular,
                    presens3sg: entry.presens_3sg,
                    praeteritum3sg: entry.praeteritum_3sg,
                    perfektForm: entry.perfekt_form,
                })
                .onConflictDoUpdate({
                    target: verbs.wordId,
                    set: {
                        auxiliaryVerb: entry.auxiliary_verb,
                        isIrregular: entry.is_irregular,
                        presens3sg: entry.presens_3sg,
                        praeteritum3sg: entry.praeteritum_3sg,
                        perfektForm: entry.perfekt_form,
                    },
                })

            await db
                .insert(wordTags)
                .values({ wordId: word.id, tagId: tag.id })
                .onConflictDoNothing()

            await db
                .insert(wordsTranslate)
                .values([
                    {
                        wordId: word.id,
                        languageCode: "en",
                        translationText: entry.translations.en,
                    },
                    {
                        wordId: word.id,
                        languageCode: "ua",
                        translationText: entry.translations.ua,
                    },
                ])
                .onConflictDoNothing()
            verbCount += 1
        }
    }

    for (const fileName of sentenceFiles) {
        const file = JSON.parse(await readFile(path.join(sentenceDirectory, fileName), "utf8")) as {
            topic: string
            sentences: Array<{
                source: Record<"en" | "uk", string>
                answer: string[]
                tiles?: Array<{ id: string; word: string }>
            }>
        }

        const tag = await getOrCreateTag(file.topic)

        for (const exercise of file.sentences) {
            const germanText = exercise.answer.join(" ")
            let [sentence] = await db
                .select({ id: sentencesTable.id })
                .from(sentencesTable)
                .where(eq(sentencesTable.germanText, germanText))

            if (!sentence) {
                const slug =
                    germanText
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                        .slice(0, 90) || "sentence"
                ;[sentence] = await db
                    .insert(sentencesTable)
                    .values({ germanText, slug })
                    .returning({ id: sentencesTable.id })
            }

            await db
                .insert(sentenceTags)
                .values({ sentenceId: sentence.id, tagId: tag.id })
                .onConflictDoNothing()

            await db
                .insert(sentenceTranslations)
                .values([
                    {
                        sentenceId: sentence.id,
                        languageCode: "en",
                        translationText: exercise.source.en,
                    },
                    {
                        sentenceId: sentence.id,
                        languageCode: "ua",
                        translationText: exercise.source.uk,
                    },
                ])
                .onConflictDoNothing()

            await db.delete(sentenceTokens).where(eq(sentenceTokens.sentenceId, sentence.id))
            await db.insert(sentenceTokens).values(
                exercise.answer.map((token, index) => ({
                    sentenceId: sentence.id,
                    tokenText: index === 0 ? token.toLowerCase().replace(/\p{P}/gu, "") : token,
                    position: index + 1,
                })),
            )
            sentenceCount += 1
        }
    }

    return {
        wordFiles: wordFiles.length,
        sentenceFiles: sentenceFiles.length,
        nouns: nounCount,
        verbs: verbCount,
        sentences: sentenceCount,
    }
})
