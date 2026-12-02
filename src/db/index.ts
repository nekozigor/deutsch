import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as schema from "./schema"

const connectionString =
    process.env.DATABASE_URL ??
    process.env.SUPABASE_DB_URL ??
    "postgres://postgres:postgres@127.0.0.1:54322/postgres"

const client = postgres(connectionString, { max: 10 })

export const db = drizzle(client, { schema })
