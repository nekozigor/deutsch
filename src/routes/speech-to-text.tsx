import { createFileRoute } from "@tanstack/react-router"
import SpeechToText from "../components/SpeechToText"

export const Route = createFileRoute("/speech-to-text")({
    component: SpeechToTextPage,
})

// oxlint-disable-next-line react/only-export-components
function SpeechToTextPage() {
    return (
        <main className="page speech-to-text-layout">
            <SpeechToText />
        </main>
    )
}
