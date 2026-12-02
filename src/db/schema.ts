import {
    boolean,
    integer,
    jsonb,
    pgEnum,
    pgTable,
    serial,
    text,
    timestamp,
    unique,
} from "drizzle-orm/pg-core"

export const genderEnum = pgEnum("gender_enum", ["m", "f", "n"])
export const partOfSpeechEnum = pgEnum("part_of_speech_enum", [
    "noun",
    "verb",
    "adjective",
    "other",
])
export const translationCodeEnum = pgEnum("translation_code", ["ua", "en"])

export const words = pgTable("words", {
    id: serial("id").primaryKey(),
    word: text("word").notNull(),
    partOfSpeech: partOfSpeechEnum("part_of_speech").notNull(),
})

export const nouns = pgTable("nouns", {
    wordId: integer("word_id")
        .primaryKey()
        .references(() => words.id),
    gender: genderEnum("gender").notNull(),
    genitiveForm: text("genitive_form"),
    isNdeklination: boolean("is_n_deklination"),
    pluralForm: text("plural_form"),
})

export const verbs = pgTable("verbs", {
    wordId: integer("word_id")
        .primaryKey()
        .references(() => words.id),
    auxiliaryVerb: text("auxiliary_verb").notNull(),
    isIrregular: boolean("is_irregular"),
    perfektForm: text("perfekt_form"),
    praeteritum3sg: text("praeteritum_3sg"),
    presens3sg: text("presens_3sg"),
})

export const wordsTranslate = pgTable(
    "words_translate",
    {
        id: serial("id").primaryKey(),
        wordId: integer("word_id")
            .notNull()
            .references(() => words.id),
        languageCode: text("language_code").notNull(),
        translationText: text("translation_text").notNull(),
    },
    (table) => [unique().on(table.wordId, table.languageCode)],
)

export const tags = pgTable("tags", {
    id: serial("id").primaryKey(),
    name: text("name").notNull().unique(),
})

export const wordTags = pgTable(
    "word_tags",
    {
        wordId: integer("word_id")
            .notNull()
            .references(() => words.id),
        tagId: integer("tag_id")
            .notNull()
            .references(() => tags.id),
    },
    (table) => [unique().on(table.wordId, table.tagId)],
)

export const sentences = pgTable("sentences", {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    germanText: text("german_text").notNull(),
    difficultyLevel: text("difficulty_level"),
    alternativeAnswers: jsonb("alternative_answers"),
    createdAt: timestamp("created_at", { withTimezone: true }),
})

export const sentenceTranslations = pgTable(
    "sentence_translations",
    {
        id: serial("id").primaryKey(),
        sentenceId: integer("sentence_id")
            .notNull()
            .references(() => sentences.id),
        languageCode: translationCodeEnum("language_code").notNull(),
        translationText: text("translation_text").notNull(),
    },
    (table) => [unique().on(table.sentenceId, table.languageCode)],
)

export const sentenceTags = pgTable(
    "sentence_tags",
    {
        sentenceId: integer("sentence_id")
            .notNull()
            .references(() => sentences.id),
        tagId: integer("tag_id")
            .notNull()
            .references(() => tags.id),
    },
    (table) => [unique().on(table.sentenceId, table.tagId)],
)

export const sentenceTokens = pgTable("sentence_tokens", {
    id: serial("id").primaryKey(),
    sentenceId: integer("sentence_id")
        .notNull()
        .references(() => sentences.id),
    tokenText: text("token_text").notNull(),
    position: integer("position"),
    wordId: integer("word_id").references(() => words.id),
})
