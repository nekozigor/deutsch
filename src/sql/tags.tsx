import { fetchAllTags as fetchTags } from "../db/functions"

export type Tag = {
    id: number
    name: string
}

export async function fetchAllTags(): Promise<Tag[]> {
    return fetchTags()
}
