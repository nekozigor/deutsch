import { fetchNouns } from "../db/functions"

export type Noun = {
    id: number
    word: string
    nouns: {
        gender: "m" | "f" | "n"
    }
    words_translate: {
        language_code: string
        translation_text: string
    }[]
}

export async function fetchNoun(offset: number, topicIds: number[] | null): Promise<Noun[]> {
    return fetchNouns({ data: { offset, topicIds } })
}
