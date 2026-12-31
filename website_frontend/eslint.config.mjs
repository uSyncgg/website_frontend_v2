import { defineConfig, globalIgnores } from 'eslint/config';
import confusingBrowserGlobals from 'confusing-browser-globals';
import importPlugin from 'eslint-plugin-import';
import jest from 'eslint-plugin-jest';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import testingLibrary from 'eslint-plugin-testing-library';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Rules are ported from eslint-config-react-app@7. Flow rules are dropped (no Flow here), as are
// rules about pure formatting, which Prettier owns.

const unusedVariableOptions = { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true };
const unusedExpressionOptions = { allowShortCircuit: true, allowTernary: true, allowTaggedTemplates: true };
const useBeforeDefineOptions = { functions: false, classes: false, variables: false };
const testFiles = ['**/__tests__/**/*.{js,jsx,ts,tsx}', '**/*.{spec,test}.{js,jsx,ts,tsx}'];
const dynamicImportMessage = 'Please use import() instead.';

// A link built in a variable first, or passed through another prop, gets past these.
const handBuiltLinkMessage = 'Build links with routes/routePaths, so changing a route changes its links.';
const templateStartingWithSlash = 'TemplateLiteral[quasis.0.value.raw=/^\\//]';
const handBuiltLinks = [
    `JSXAttribute[name.name='to'] ${templateStartingWithSlash}`,
    `CallExpression[callee.name='navigate'] ${templateStartingWithSlash}`,
].map((selector) => ({ selector, message: handBuiltLinkMessage }));

const coreRules = {
    'array-callback-return': 'error',
    'default-case': ['error', { commentPattern: '^no default$' }],
    eqeqeq: ['error', 'smart'],
    'getter-return': 'error',
    'no-array-constructor': 'error',
    'no-caller': 'error',
    'no-cond-assign': ['error', 'except-parens'],
    'no-const-assign': 'error',
    'no-control-regex': 'error',
    'no-delete-var': 'error',
    'no-dupe-args': 'error',
    'no-dupe-class-members': 'error',
    'no-dupe-keys': 'error',
    'no-duplicate-case': 'error',
    'no-empty-character-class': 'error',
    'no-empty-pattern': 'error',
    'no-eval': 'error',
    'no-ex-assign': 'error',
    'no-extend-native': 'error',
    'no-extra-bind': 'error',
    'no-extra-label': 'error',
    'no-fallthrough': 'error',
    'no-func-assign': 'error',
    'no-global-assign': 'error',
    'no-implied-eval': 'error',
    'no-invalid-regexp': 'error',
    'no-iterator': 'error',
    'no-label-var': 'error',
    'no-labels': ['error', { allowLoop: true, allowSwitch: false }],
    'no-lone-blocks': 'error',
    'no-loop-func': 'error',
    'no-mixed-operators': [
        'error',
        {
            groups: [
                ['&', '|', '^', '~', '<<', '>>', '>>>'],
                ['==', '!=', '===', '!==', '>', '>=', '<', '<='],
                ['&&', '||'],
                ['in', 'instanceof'],
            ],
            allowSamePrecedence: false,
        },
    ],
    'no-multi-str': 'error',
    'no-new-func': 'error',
    'no-new-native-nonconstructor': 'error',
    'no-new-wrappers': 'error',
    'no-obj-calls': 'error',
    'no-object-constructor': 'error',
    'no-octal': 'error',
    'no-octal-escape': 'error',
    'no-redeclare': 'error',
    'no-regex-spaces': 'error',
    'no-restricted-globals': ['error', ...confusingBrowserGlobals],
    'no-restricted-properties': [
        'error',
        { object: 'require', property: 'ensure', message: dynamicImportMessage },
        { object: 'System', property: 'import', message: dynamicImportMessage },
    ],
    'no-restricted-syntax': ['error', 'WithStatement', ...handBuiltLinks],
    'no-script-url': 'error',
    'no-self-assign': 'error',
    'no-self-compare': 'error',
    'no-sequences': 'error',
    'no-shadow-restricted-names': 'error',
    'no-sparse-arrays': 'error',
    'no-template-curly-in-string': 'error',
    'no-this-before-super': 'error',
    'no-throw-literal': 'error',
    'no-undef': 'error',
    'no-unreachable': 'error',
    'no-unsafe-negation': 'error',
    'no-unused-expressions': ['error', unusedExpressionOptions],
    'no-unused-labels': 'error',
    'no-unused-vars': ['error', unusedVariableOptions],
    'no-use-before-define': ['error', useBeforeDefineOptions],
    'no-useless-computed-key': 'error',
    'no-useless-concat': 'error',
    'no-useless-constructor': 'error',
    'no-useless-escape': 'error',
    'no-useless-rename': 'error',
    'no-with': 'error',
    'require-yield': 'error',
    strict: ['error', 'never'],
    'use-isnan': 'error',
    'valid-typeof': 'error',
};

const importRules = {
    'import/first': 'error',
    'import/no-amd': 'error',
    'import/no-anonymous-default-export': 'error',
    'import/no-webpack-loader-syntax': 'error',
};

const reactRules = {
    'react/forbid-foreign-prop-types': ['error', { allowInPropTypes: true }],
    'react/jsx-no-comment-textnodes': 'error',
    'react/jsx-no-duplicate-props': 'error',
    'react/jsx-no-target-blank': 'error',
    'react/jsx-no-undef': 'error',
    'react/jsx-pascal-case': ['error', { allowAllCaps: true, ignore: [] }],
    'react/jsx-uses-react': 'error',
    'react/jsx-uses-vars': 'error',
    'react/no-danger-with-children': 'error',
    'react/no-direct-mutation-state': 'error',
    'react/no-is-mounted': 'error',
    'react/no-typos': 'error',
    'react/require-render-return': 'error',
    'react/style-prop-object': 'error',
    'react-hooks/exhaustive-deps': 'error',
    'react-hooks/rules-of-hooks': 'error',
};

const accessibilityRules = {
    'jsx-a11y/alt-text': 'error',
    'jsx-a11y/anchor-has-content': 'error',
    'jsx-a11y/anchor-is-valid': ['error', { aspects: ['noHref', 'invalidHref'] }],
    'jsx-a11y/aria-activedescendant-has-tabindex': 'error',
    'jsx-a11y/aria-props': 'error',
    'jsx-a11y/aria-proptypes': 'error',
    'jsx-a11y/aria-role': ['error', { ignoreNonDOM: true }],
    'jsx-a11y/aria-unsupported-elements': 'error',
    'jsx-a11y/heading-has-content': 'error',
    'jsx-a11y/iframe-has-title': 'error',
    'jsx-a11y/img-redundant-alt': 'error',
    'jsx-a11y/no-access-key': 'error',
    'jsx-a11y/no-distracting-elements': 'error',
    'jsx-a11y/no-redundant-roles': 'error',
    'jsx-a11y/role-has-required-aria-props': 'error',
    'jsx-a11y/role-supports-aria-props': 'error',
    'jsx-a11y/scope': 'error',
};

const typescriptRules = {
    // tsc already reports these.
    'default-case': 'off',
    'no-dupe-class-members': 'off',
    'no-undef': 'off',

    'no-array-constructor': 'off',
    'no-redeclare': 'off',
    'no-unused-expressions': 'off',
    'no-unused-vars': 'off',
    'no-use-before-define': 'off',
    'no-useless-constructor': 'off',
    '@typescript-eslint/consistent-type-assertions': 'error',
    '@typescript-eslint/no-array-constructor': 'error',
    '@typescript-eslint/no-redeclare': 'error',
    '@typescript-eslint/no-unused-expressions': ['error', unusedExpressionOptions],
    '@typescript-eslint/no-unused-vars': ['error', unusedVariableOptions],
    '@typescript-eslint/no-use-before-define': ['error', { ...useBeforeDefineOptions, typedefs: false }],
    '@typescript-eslint/no-useless-constructor': 'error',

    '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-ignore': true, 'ts-nocheck': true, 'ts-expect-error': 'allow-with-description' },
    ],
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-non-null-assertion': 'error',

    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/no-misused-promises': 'error',
};

const testRules = {
    // Tests feed hostile URLs to our sanitizers on purpose.
    'no-script-url': 'off',

    'jest/no-conditional-expect': 'error',
    'jest/no-identical-title': 'error',
    'jest/no-interpolation-in-snapshots': 'error',
    'jest/no-jasmine-globals': 'error',
    'no-restricted-imports': ['error', 'jest'],
    'jest/no-mocks-import': 'error',
    'jest/valid-describe-callback': 'error',
    'jest/valid-expect': 'error',
    'jest/valid-expect-in-promise': 'error',
    'jest/valid-title': 'error',

    'testing-library/await-async-queries': 'error',
    'testing-library/await-async-utils': 'error',
    'testing-library/no-await-sync-queries': 'error',
    'testing-library/no-container': 'error',
    'testing-library/no-debugging-utils': 'error',
    'testing-library/no-dom-import': ['error', 'react'],
    'testing-library/no-node-access': 'error',
    'testing-library/no-promise-in-fire-event': 'error',
    'testing-library/no-render-in-lifecycle': 'error',
    'testing-library/no-unnecessary-act': 'error',
    'testing-library/no-wait-for-multiple-assertions': 'error',
    'testing-library/no-wait-for-side-effects': 'error',
    'testing-library/no-wait-for-snapshot': 'error',
    'testing-library/prefer-find-by': 'error',
    'testing-library/prefer-presence-queries': 'error',
    'testing-library/prefer-query-by-disappearance': 'error',
    'testing-library/prefer-screen-queries': 'error',
    'testing-library/render-result-naming-convention': 'error',
};

export default defineConfig([
    // The generated API types are scripts/api-types.mjs's output, checked by CI against the schema instead.
    globalIgnores(['build/', 'coverage/', 'public/', 'plans/', '.claude/', 'src/types/api.generated.ts']),
    {
        files: ['**/*.{js,jsx,mjs,ts,tsx}'],
        plugins: { import: importPlugin, 'jsx-a11y': jsxA11y, react, 'react-hooks': reactHooks },
        languageOptions: {
            globals: { ...globals.browser, ...globals.node },
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        settings: { react: { version: 'detect' } },
        rules: { ...coreRules, ...importRules, ...reactRules, ...accessibilityRules },
    },
    {
        files: ['*.config.js'],
        languageOptions: { sourceType: 'commonjs' },
    },
    {
        files: ['**/*.{ts,tsx}'],
        plugins: { '@typescript-eslint': tseslint.plugin },
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
        },
        rules: typescriptRules,
    },
    {
        files: [...testFiles, 'src/test/**', 'src/setupTests.{js,ts}'],
        languageOptions: { globals: globals.jest },
    },
    {
        files: testFiles,
        plugins: { jest, 'testing-library': testingLibrary },
        rules: testRules,
    },
]);
