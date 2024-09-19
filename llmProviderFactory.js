// llmProviderFactory.js

/**
 * @file Defines a factory and provider classes for interacting with various LLM APIs.
 * This allows the analysis service to be decoupled from the specific LLM implementation.
 */

// --- Base Class for all LLM Providers ---

class BaseLLMProvider {
    constructor(apiKey, apiConfig) {
        if (this.constructor === BaseLLMProvider) {
            throw new Error("Abstract classes can't be instantiated.");
        }
        this.apiKey = apiKey;
        this.apiConfig = apiConfig;
    }

    /**
     * Sends a request to the LLM API.
     * @param {string} prompt - The prompt to send to the model.
     * @param {object} options - Additional options like model, max_tokens, etc.
     * @returns {Promise<string>} The text response from the LLM.
     */
    async sendRequest(prompt, options = {}) {
        throw new Error("Method 'sendRequest()' must be implemented.");
    }

    /**
     * Formats the conversation history into a single string or structured format.
     * @param {Array<object>} messages - The array of message objects.
     * @returns {string|object} The formatted prompt.
     */
    formatPrompt(messages) {
        return messages
            .map(msg => `${msg.role}: ${msg.content}`)
            .join('\n');
    }
}

// --- Concrete Provider Implementations ---

/**
 * A generic provider for any OpenAI-compatible API endpoint.
 */
class GenericAPIProvider extends BaseLLMProvider {
    constructor(apiKey, model, providerConfig) {
        super(apiKey, providerConfig);
        this.model = model;
        if (!this.apiConfig.url) {
            throw new Error("GenericAPIProvider requires a 'url' in its configuration.");
        }
    }

    async sendRequest(prompt, options = {}) {
        const { max_tokens = 150 } = options;

        const response = await fetch(this.apiConfig.url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: max_tokens,
                temperature: 0.7,
            }),
        });

        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`LLM API request failed with status ${response.status}: ${errorBody}`);
        }

        const data = await response.json();
        return data.choices[0]?.message?.content.trim() || '';
    }
}

// --- LLM Provider Factory ---

export class LLMProviderFactory {
    /**
     * Creates an instance of an LLM provider.
     * @param {string} apiKey - The API key for the service.
     * @param {string} model - The name of the model to use.
     * @param {object} providerConfig - Configuration specific to the provider (e.g., url).
     * @returns {BaseLLMProvider} An instance of the provider.
     */
    static createProvider(apiKey, model, providerConfig = {}) {
        // Since we only have one provider now, we instantiate it directly.
        return new GenericAPIProvider(apiKey, model, providerConfig);
    }
}