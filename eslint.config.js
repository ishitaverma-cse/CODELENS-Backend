import js from '@eslint/js';
import globals from 'globals';

export default [
    {
        ignores: [
            'node_modules/**',
            'dist/**',
            'coverage/**',
        ],
    },
    {
        files: ['**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.node,
            },
        },
        rules: {
            ...js.configs.recommended.rules,

            // Code quality
            'no-unused-vars': [
                'warn',
                {
                    argsIgnorePattern: '^next$',
                },
            ],
            'no-undef': 'error',
            'no-unreachable': 'error',
            'no-dupe-keys': 'error',
            'no-duplicate-imports': 'warn',

            // Best practices
            'eqeqeq': 'warn',
            'curly': 'error',
            'prefer-const': 'warn',
            'no-var': 'error',
        },
    },
];
