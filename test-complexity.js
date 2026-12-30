import { analyzeComplexity } from './src/services/complexityAnalysisService.js';

const sampleCode = `
class Calculator {
    calculate(a, b) {
        if (a > 0 && b > 0) {
            return a + b;
        } else if (a < 0) {
            return a - b;
        }
        return 0;
    }

    multiply(a, b) {
        return a * b;
    }
}
`;

try {
    const result = analyzeComplexity(sampleCode);

    console.log('CODELENS COMPLEXITY ANALYSIS');
    console.log('============================');
    console.log(result);
} catch (error) {
    console.error('Complexity analysis failed:', error.message);
}