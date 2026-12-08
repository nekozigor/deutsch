import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import LanguagePicker from "./LanguagePicker"

type AppLayoutProps = {
    children: ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
    return (
        <div
            className="min-h-screen bg-[#fbfbfc]"
            style={{
                backgroundImage: "url('/school-pattern.svg')",
                backgroundAttachment: "fixed",
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
            }}
        >
            <header className="sticky top-0 z-20 h-[4.25rem] border-b border-[#e4e4e7] bg-white">
                <div className="mx-auto flex h-full max-w-[80rem] items-center justify-between px-8 max-sm:px-3">
                    <Link
                        to="/"
                        className="flex items-center gap-2.5 no-underline"
                        aria-label="Deutsch home"
                    >
                        <div
                            className="h-7 w-10 overflow-hidden rounded-md border border-black/5 shadow-sm"
                            aria-hidden="true"
                        >
                            <div className="h-1/3 bg-[#161616]" />
                            <div className="h-1/3 bg-[#dd0000]" />
                            <div className="h-1/3 bg-[#ffce00]" />
                        </div>
                        <span className="text-2xl font-extrabold tracking-tight text-[#08060d]">
                            Deutsch
                        </span>
                    </Link>

                    <div className="flex items-center gap-3">
                        <LanguagePicker />
                        <div
                            className="grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-[#dce9f7] text-xl shadow-[0_0_0_1px_#d8cde8]"
                            aria-label="Profile"
                            role="img"
                        >
                            👩🏻‍🎓
                        </div>
                    </div>
                </div>
            </header>
            <div className="min-h-[calc(100vh-4.25rem)]">{children}</div>
        </div>
    )
}
