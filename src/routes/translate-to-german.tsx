import { createFileRoute } from "@tanstack/react-router"
import TranslationWordBankTest from "../components/test/TranslationWordBankTest"
import ArticleReferencePanel from "../components/widget/ArticleReferencePanel"

export const Route = createFileRoute("/translate-to-german")({
    component: TranslateToGermanPage,
})

// oxlint-disable-next-line react/only-export-components
function TranslateToGermanPage() {
    return (
        <main className="h-[calc(100vh-4.25rem)] overflow-hidden p-1 max-sm:h-auto max-sm:overflow-visible max-sm:p-3">
            <div className="word-bank-layout">
                <TranslationWordBankTest />
                <ArticleReferencePanel />
            </div>
        </main>
    )
}
