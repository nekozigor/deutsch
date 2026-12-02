import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import babel from "@rolldown/plugin-babel"
import { defineConfig, lazyPlugins } from "vite-plus"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"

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
        react(),
        babel({ presets: [reactCompilerPreset()] }),
    ]),
})
