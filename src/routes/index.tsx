import { createFileRoute, Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

// oxlint-disable-next-line react/only-export-components
function HomePage() {
    const { t } = useTranslation()

    return (
        <main className="mx-auto max-w-[64rem] px-8 pt-8 pb-8 max-sm:px-3">
            <h1 className="mb-8 text-center text-[2rem] text-[#08060d]">{t("home.title")}</h1>
            <nav
                className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-5"
                aria-label={t("home.menuLabel")}
            >
                <section className="flex flex-col items-start gap-3 rounded-xl border border-[#d8cde8] bg-white p-5 shadow-[0_4px_0_#b9a6d1,0_6px_10px_rgb(34_18_54/10%)]">
                    <h2 className="mb-1 text-xl text-[#08060d]">{t("home.tests")}</h2>
                    <Link to="/artikel">{t("home.articleTest")}</Link>
                    <Link to="/translate-to-german">{t("home.wordBankTest")}</Link>
                    <Link to="/speech-to-text">{t("home.speechToText")}</Link>
                </section>
                <section className="flex flex-col items-start gap-3 rounded-xl border border-[#d8cde8] bg-white p-5 shadow-[0_4px_0_#b9a6d1,0_6px_10px_rgb(34_18_54/10%)]">
                    <h2 className="mb-1 text-xl text-[#08060d]">{t("home.grammar")}</h2>
                    <Link to="/sein">{t("home.sein")}</Link>
                    <Link to="/haben">{t("home.haben")}</Link>
                    <Link to="/artikel-deklination">{t("home.definiteArticleDeclension")}</Link>
                    <Link to="/possessivpronomen">{t("home.possessivePronouns")}</Link>
                </section>
                <section className="flex flex-col items-start gap-3 rounded-xl border border-[#d8cde8] bg-white p-5 shadow-[0_4px_0_#b9a6d1,0_6px_10px_rgb(34_18_54/10%)]">
                    <h2 className="mb-1 text-xl text-[#08060d]">{t("home.admin")}</h2>
                    <Link to="/add-word">{t("home.addWord")}</Link>
                    <Link to="/import-words">{t("home.importWords")}</Link>
                </section>
            </nav>
        </main>
    )
}

export const Route = createFileRoute("/")({
    component: HomePage,
})
