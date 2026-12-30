import { detectCodeSmells } from './src/services/codeSmellService.js';

const sampleCode = `
function processData(a, b, c, d, e) {
    if (a) {
        if (b) {
            if (c) {
                if (d) {
                    return a + b + c + d + e;
                }
            }
        }
    }
    return null;
}

function longFunction() {
${Array.from({length: 52}, (_, i) => `    const value${i} = ${i};`).join('\n')}
    return value51;
}
`;

try {
    const result = detectCodeSmells(sampleCode);

    console.log('CODELENS CODE SMELL ANALYSIS');
    console.log('============================');
    console.log(JSON.stringify(result, null, 2));
} catch (error) {
    console.error('Code smell analysis failed:', error.message);
}
