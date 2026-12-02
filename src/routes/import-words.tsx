import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { importExerciseFiles } from "../db/functions"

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
        try {
            const result = await importExerciseFiles()
            setStatus(
                t("importWords.complete", {
                    wordFiles: result.wordFiles,
                    sentenceFiles: result.sentenceFiles,
                    nouns: result.nouns,
                    verbs: result.verbs,
                    sentences: result.sentences,
                }),
            )
        } catch (importError) {
            setError(
                t("importWords.error", {
                    message:
                        importError instanceof Error
                            ? importError.message
                            : t("importWords.fallbackError"),
                }),
            )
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

export const Route = createFileRoute("/import-words")({
    component: ImportWordsPage,
})
