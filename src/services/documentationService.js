import { gemini, GEMINI_MODEL } from '../config/gemini.js';

const documentationPrompt = (sourceCode, language) => `
You are CODELENS, an experienced software engineer
specializing in technical documentation.

Analyse the following ${language} source code and generate
accurate, useful technical documentation.

SOURCE CODE:
\`\`\`${language}
${sourceCode}
\`\`\`

Return a valid JSON object with exactly these properties:

{
  "summary": "Brief overview of the submitted code.",
  "functions": [
    {
      "name": "Function name",
      "description": "Purpose and functionality.",
      "parameters": [
        {
          "name": "Parameter name",
          "type": "Type or unknown",
          "description": "Parameter purpose."
        }
      ],
      "returns": "Return value and type.",
      "exceptions": ["Possible exceptions, if identifiable."]
    }
  ],
  "classes": [
    {
      "name": "Class name",
      "description": "Class purpose.",
      "properties": [
        {
          "name": "Property name",
          "type": "Type or unknown",
          "description": "Property purpose."
        }
      ],
      "constructor": "Constructor details, or Not applicable.",
      "methods": [
        {
          "name": "Method name",
          "description": "Method responsibility."
        }
      ]
    }
  ],
  "apis": [
    {
      "method": "HTTP method",
      "endpoint": "API endpoint",
      "description": "Endpoint purpose.",
      "parameters": ["Relevant request parameters."],
      "requestBody": "Expected request body or Not specified.",
      "response": "Expected successful response.",
      "errors": ["Possible error responses."]
    }
  ]
}

DOCUMENTATION REQUIREMENTS:

1. Document all identifiable functions and classes.
2. Identify Express.js API routes and document their HTTP methods and endpoints.
3. Describe parameters, return values, properties and methods accurately.
4. Do not invent functionality, endpoints, types or dependencies.
5. Use "Unknown" when information cannot be determined.
6. Use empty arrays when a category has no identifiable entries.
7. Do not generate example APIs that are not present in the source code.
8. Keep descriptions concise and technically accurate.

Return valid JSON only. Do not include Markdown fences or additional commentary.
`;

export const generateCodeDocumentation = async (
    sourceCode,
    language
) => {
    const response = await gemini.models.generateContent({
        model: GEMINI_MODEL,
        contents: documentationPrompt(sourceCode, language),
        config: {
            responseMimeType: 'application/json',
            temperature: 0.2,
        },
    });

    if (!response.text) {
        throw new Error(
            'Gemini returned an empty documentation response.'
        );
    }

    let documentation;

    try {
        documentation = JSON.parse(response.text);
    } catch {
        throw new Error(
            'Gemini returned an invalid documentation response.'
        );
    }

    if (
        typeof documentation.summary !== 'string' ||
        !Array.isArray(documentation.functions) ||
        !Array.isArray(documentation.classes) ||
        !Array.isArray(documentation.apis)
    ) {
        throw new Error(
            'Gemini returned an incomplete documentation response.'
        );
    }

    return documentation;
};
