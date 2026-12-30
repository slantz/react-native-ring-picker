const js = require("@eslint/js");
const react = require("eslint-plugin-react");
const hooks = require("eslint-plugin-react-hooks");
const globals = require("globals");

module.exports = [
    {ignores: ["example/ios/**", "coverage/**"]},
    js.configs.recommended,
    {
        files: ["**/*.js"],
        plugins: {react, "react-hooks": hooks},
        languageOptions: {
            parserOptions: {ecmaFeatures: {jsx: true}},
            globals: {
                requestAnimationFrame: "readonly",
                cancelAnimationFrame: "readonly",
                performance: "readonly",
                setTimeout: "readonly",
                clearTimeout: "readonly"
            }
        },
        rules: {
            "react/jsx-uses-vars": "error",
            "react/react-in-jsx-scope": "off",
            "react-hooks/rules-of-hooks": "error",
            "react-hooks/exhaustive-deps": "error"
        }
    },
    {files: ["**/*.cjs", "*.config.js"], languageOptions: {globals: globals.node}},
    {files: ["**/*.test.js"], languageOptions: {globals: globals.jest}}
];
