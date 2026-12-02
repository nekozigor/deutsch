import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import "./ArticleReferencePanel.css"

export default function ArticleReferencePanel() {
    const { t } = useTranslation()
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [isModalOpen, setIsModalOpen] = useState(false)

    return (
        <aside className="article-reference-panel" aria-label={t("articleReference.label")}>
            <div className="article-reference-panel__tabs">
                <span className="article-reference-panel__tab article-reference-panel__tab--articles">
                    Der/Die/
                    <br />
                    Das
                </span>
                <button
                    type="button"
                    className={`article-reference-panel__tab article-reference-panel__tab--cases${isModalOpen ? " article-reference-panel__tab--active" : ""}`}
                    aria-pressed={isModalOpen}
                    onClick={() => {
                        dialogRef.current?.showModal()
                        setIsModalOpen(true)
                    }}
                >
                    {t("articleReference.cases")}
                </button>
                <span className="article-reference-panel__tab article-reference-panel__tab--prepositions">
                    {t("articleReference.prepositions")}
                </span>
                <span className="article-reference-panel__tab article-reference-panel__tab--verbs">
                    {t("articleReference.verbs")}
                </span>
            </div>

            <dialog
                className="article-reference-modal"
                ref={dialogRef}
                aria-labelledby="article-reference-modal-title"
                onClose={() => setIsModalOpen(false)}
            >
                <div className="article-reference-modal__header">
                    <h2 id="article-reference-modal-title">{t("articleReference.title")}</h2>
                    <form method="dialog">
                        <button
                            type="submit"
                            className="article-reference-modal__close"
                            aria-label={t("articleReference.close")}
                        >
                            ×
                        </button>
                    </form>
                </div>

                <div className="article-reference-panel__table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>{t("articleReference.case")}</th>
                                <th>{t("articleReference.masculine")}</th>
                                <th>{t("articleReference.feminine")}</th>
                                <th>{t("articleReference.neuter")}</th>
                                <th>{t("articleReference.plural")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th>Nominativ</th>
                                <td>der</td>
                                <td>die</td>
                                <td>das</td>
                                <td>die</td>
                            </tr>
                            <tr>
                                <th>Akkusativ</th>
                                <td>den</td>
                                <td>die</td>
                                <td>das</td>
                                <td>die</td>
                            </tr>
                            <tr>
                                <th>Dativ</th>
                                <td>dem</td>
                                <td>der</td>
                                <td>dem</td>
                                <td>den</td>
                            </tr>
                            <tr>
                                <th>Genitiv</th>
                                <td>des</td>
                                <td>der</td>
                                <td>des</td>
                                <td>der</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="article-reference-panel__notes">
                    <p>
                        <strong>Dativ:</strong> {t("articleReference.dativ")}
                        <span>{t("articleReference.dativExample")}</span>
                    </p>
                    <p>
                        <strong>Akkusativ:</strong> {t("articleReference.accusativ")}
                        <span>{t("articleReference.accusativExample")}</span>
                    </p>
                </div>
            </dialog>
        </aside>
    )
}
