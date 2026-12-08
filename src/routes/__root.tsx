import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router"
import "../App.css"
import "../index.css"
import i18n from "../i18n"
import { I18nextProvider } from "react-i18next"
import { LanguageProvider } from "../providers/LanguageContext"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import AppLayout from "../layout/AppLayout"

export const Route = createRootRoute({
    head: () => ({
        meta: [
            { charSet: "utf-8" },
            { name: "viewport", content: "width=device-width, initial-scale=1" },
            { title: "Deutsch" },
        ],
        links: [{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }],
    }),
    component: RootComponent,
})

// oxlint-disable-next-line react/only-export-components
function RootComponent() {
    const [queryClient] = useState(() => new QueryClient())

    return (
        <html lang="en">
            <head>
                <HeadContent />
            </head>
            <body>
                <QueryClientProvider client={queryClient}>
                    <I18nextProvider i18n={i18n}>
                        <LanguageProvider>
                            <AppLayout>
                                <Outlet />
                            </AppLayout>
                        </LanguageProvider>
                    </I18nextProvider>
                </QueryClientProvider>
                <Scripts />
            </body>
        </html>
    )
}
