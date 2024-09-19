// analysisStrategyManager.js

/**
 * @file Defines a manager and strategy classes for performing various types of conversation analysis.
 */

import { analysisPrompts } from './config.js';

// --- Base Class for all Analysis Strategies ---

class BaseAnalysisStrategy {
    constructor(name, options = {}) {
        if (this.constructor === BaseAnalysisStrategy) {
            throw new Error("Abstract classes can't be instantiated.");
        }
        this.name = name;
        this.options = options;
    }

    /**
     * Generates the specific prompt for this analysis strategy.
     * @param {Array<object>} messages - The full conversation history.
     * @param {string} systemPrompt - The current system prompt.
     * @returns {string} The prompt to be sent to the LLM.
     */
    createPrompt(messages, systemPrompt) {
        throw new Error("Method 'createPrompt()' must be implemented.");
    }

    /**
     * Analyzes the LLM response and extracts the relevant information.
     * @param {string} llmResponse - The raw response from the LLM.
     * @returns {object} A structured object containing the analysis result.
     */
    parseResponse(llmResponse) {
        // Default implementation returns the raw response.
        return { [this.name.toLowerCase()]: llmResponse };
    }

    /**
     * Formats the structured analysis result into user-friendly HTML.
     * @param {object} analysisResult - The structured result from parseResponse.
     * @returns {string} An HTML string to be displayed in the UI.
     */
    formatResultForUI(analysisResult) {
        const result = analysisResult[this.name.toLowerCase()];
        if (!result) return '';
        return `
            <div class="analysis-card">
                <div class="card-header">${this.name}</div>
                <div class="card-body">
                    <p>${result.toString()}</p>
                </div>
            </div>
        `;
    }
}

// --- Concrete Strategy Implementations for Speaking Skills ---

class CorrectionStrategy extends BaseAnalysisStrategy {
    constructor(options = {}) {
        super('Corrections', options);
    }

    createPrompt(messages, systemPrompt) {
        const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';
        if (!lastUserMessage) return null;
        
        const promptTemplate = analysisPrompts.correction;
        const conversationHistory = messages.map(m => `${m.role}: ${m.content}`).join('\n');

        return promptTemplate
            .replace('{{lastUserMessage}}', lastUserMessage)
            .replace('{{conversationHistory}}', conversationHistory)
            .replace('{{systemPrompt}}', systemPrompt);
    }

    formatResultForUI(analysisResult) {
        const correction = analysisResult[this.name.toLowerCase()];
        if (!correction || correction.toLowerCase() === 'none') return '';
        return `
            <div class="analysis-card">
                <div class="card-header"><i class="bi bi-check-circle-fill text-success me-2"></i>Corrections</div>
                <div class="card-body">
                    <p>${correction}</p>
                </div>
            </div>
        `;
    }
}

class EnhancementStrategy extends BaseAnalysisStrategy {
    constructor(options = {}) {
        super('Enhancements', options);
    }

    createPrompt(messages, systemPrompt) {
        const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';
        if (!lastUserMessage) return null;

        const promptTemplate = analysisPrompts.enhancement;
        const conversationHistory = messages.map(m => `${m.role}: ${m.content}`).join('\n');

        return promptTemplate
            .replace('{{lastUserMessage}}', lastUserMessage)
            .replace('{{conversationHistory}}', conversationHistory)
            .replace('{{systemPrompt}}', systemPrompt);
    }

    formatResultForUI(analysisResult) {
        const enhancement = analysisResult[this.name.toLowerCase()];
        if (!enhancement || enhancement.toLowerCase() === 'none') return '';
        return `
            <div class="analysis-card">
                <div class="card-header"><i class="bi bi-lightbulb-fill text-warning me-2"></i>Enhancements</div>
                <div class="card-body">
                    <p>${enhancement}</p>
                </div>
            </div>
        `;
    }
}

class ExpansionStrategy extends BaseAnalysisStrategy {
    constructor(options = {}) {
        super('Expansions', options);
    }

    createPrompt(messages, systemPrompt) {
        const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';
        if (!lastUserMessage) return null;

        const conversationHistory = messages.map(m => `${m.role}: ${m.content}`).join('\n');
        const promptTemplate = analysisPrompts.expansion;

        return promptTemplate
            .replace('{{lastUserMessage}}', lastUserMessage)
            .replace('{{conversationHistory}}', conversationHistory)
            .replace('{{systemPrompt}}', systemPrompt);
    }

    formatResultForUI(analysisResult) {
        const expansion = analysisResult[this.name.toLowerCase()];
        if (!expansion || expansion.toLowerCase() === 'none') return '';
        return `
            <div class="analysis-card">
                <div class="card-header"><i class="bi bi-arrows-angle-expand text-info me-2"></i>Expansions</div>
                <div class="card-body">
                    <p>${expansion}</p>
                </div>
            </div>
        `;
    }
}


// --- Strategy Manager ---

const registeredStrategies = {
    correction: CorrectionStrategy,
    enhancement: EnhancementStrategy,
    expansion: ExpansionStrategy,
};

export class AnalysisStrategyManager {
    constructor(activeStrategyNames = []) {
        this.strategies = activeStrategyNames
            .map(name => {
                const StrategyClass = registeredStrategies[name];
                return StrategyClass ? new StrategyClass() : null;
            })
            .filter(Boolean); // Filter out any nulls for unsupported names
    }

    /**
     * Executes all active analysis strategies in parallel.
     * @param {Array<object>} messages - The conversation history.
     * @param {string} systemPrompt - The current system prompt.
     * @param {BaseLLMProvider} llmProvider - The LLM provider to use for requests.
     * @returns {Promise<Array<object>>} A promise that resolves to an array of structured analysis results.
     */
    async executeStrategies(messages, systemPrompt, llmProvider) {
        if (this.strategies.length === 0) {
            return [];
        }

        const analysisPromises = this.strategies.map(strategy => {
            const prompt = strategy.createPrompt(messages, systemPrompt);
            // If a prompt is null (e.g., no user message), skip the API call
            if (!prompt) {
                return Promise.resolve({ [strategy.name.toLowerCase()]: 'none' });
            }
            return llmProvider.sendRequest(prompt)
                .then(response => strategy.parseResponse(response))
                .catch(error => {
                    console.error(`Error executing strategy '${strategy.name}':`, error);
                    return { error: `Strategy '${strategy.name}' failed.` };
                });
        });

        return Promise.all(analysisPromises);
    }

    /**
     * Formats all analysis results into a single HTML string.
     * @param {Array<object>} allResults - An array of results from executeStrategies.
     * @returns {string} The combined HTML for the UI.
     */
    formatAllResultsForUI(allResults) {
        return this.strategies.map((strategy, index) => {
            const result = allResults[index];
            if (result && !result.error) {
                return strategy.formatResultForUI(result);
            }
            return ''; // Don't render anything for failed strategies
        }).join('');
    }
}