/**
 * @see https://prettier.io/docs/configuration
 * @type {import("prettier").Config}
 */
const config = {
    printWidth: 120,
    tabWidth: 4,
    trailingComma: 'all',
    semi: false,
    singleQuote: true,
    quoteProps: 'consistent',
    plugins: ['prettier-plugin-tailwindcss'],
}

export default config
