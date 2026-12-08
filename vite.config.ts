import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import babel from "@rolldown/plugin-babel"
import { defineConfig, lazyPlugins } from "vite-plus"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import netlify from "@netlify/vite-plugin-tanstack-start"
import tailwindcss from "@tailwindcss/vite"

// https://vite.dev/config/
export default defineConfig({
    staged: {
        "*": "vp check --fix",
    },
    fmt: {
        tabWidth: 4,
        semi: false,
    },
    lint: {
        plugins: ["react", "typescript", "oxc"],
        rules: {
            "react/rules-of-hooks": "error",
            "react/only-export-components": [
                "warn",
                {
                    allowConstantExport: true,
                },
            ],
            "vite-plus/prefer-vite-plus-imports": "error",
        },
        options: {
            typeAware: true,
            typeCheck: true,
        },
        jsPlugins: [
            {
                name: "vite-plus",
                specifier: "vite-plus/oxlint-plugin",
            },
        ],
    },
    plugins: lazyPlugins(() => [
        tanstackStart(),
        tailwindcss(),
        netlify({
            dev: {
                edgeFunctions: {
                    enabled: false,
                },
            },
        }),
        react(),
        babel({ presets: [reactCompilerPreset()] }),
    ]),
})
