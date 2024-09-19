// analysisService.js

/**
 * @file Manages real-time conversation analysis by orchestrating LLM providers and analysis strategies.
 */

import * as uiManager from './uiManager.js';
import { LLMProviderFactory } from './llmProviderFactory.js';
import { AnalysisStrategyManager } from './analysisStrategyManager.js';
import { getAnalysisConfig, saveAnalysisConfig } from './configManager.js';

// --- State ---
let currentConfig = {};
let llmProvider = null;
let strategyManager = null;
let isInitialized = false;
let debounceTimer = null;

// --- Public API ---

/**
 * Initializes the Analysis Service with the current configuration.
 */
export function initializeAnalysis() {
    console.log("Analysis Service Initializing...");
    currentConfig = getAnalysisConfig();
    console.log("Loaded analysis config:", currentConfig);

    if (currentConfig.enabled && currentConfig.apiKey && currentConfig.providerConfig.url) {
        try {
            llmProvider = LLMProviderFactory.createProvider(
                currentConfig.apiKey,
                currentConfig.model,
                currentConfig.providerConfig
            );
            strategyManager = new AnalysisStrategyManager(currentConfig.activeStrategies);
            isInitialized = true;
            console.log("Analysis Service Initialized Successfully.");
        } catch (error) {
            console.error("Failed to initialize Analysis Service:", error);
            uiManager.showAlert(`Analysis feature disabled: ${error.message}`, 'warning');
            isInitialized = false;
        }
    } else {
        console.log("Analysis feature is disabled or not configured.");
        isInitialized = false;
    }
}

/**
 * Updates the configuration and re-initializes the service.
 * @param {object} newConfig - The new configuration object.
 */
export function updateConfiguration(newConfig) {
    console.log("Updating analysis configuration:", newConfig);
    saveAnalysisConfig(newConfig);
    // Re-initialize with the new settings
    initializeAnalysis();
    uiManager.showAlert('Analysis settings updated.', 'success');
}

/**
 * Processes the conversation transcript and sends it for analysis.
 * This function is debounced to avoid excessive API calls.
 * @param {Array<object>} messages - The conversation messages array.
 * @param {string} systemPrompt - The current system prompt.
 */
export function analyzeConversation(messages, systemPrompt) {
    // Debounce the analysis request
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        performAnalysis(messages, systemPrompt);
    }, 1000); // 1-second debounce delay
}

/**
 * The core analysis logic.
 * @param {Array<object>} messages - The conversation messages array.
 * @param {string} systemPrompt - The current system prompt.
 */
async function performAnalysis(messages, systemPrompt) {
    if (!isInitialized || !llmProvider || !strategyManager) {
        return; // Service not ready or disabled
    }

    if (!messages || messages.length === 0) {
        return; // Don't analyze empty conversations
    }

    console.log("Performing analysis on conversation...");
    uiManager.showAnalysisLoading(true);

    try {
        const results = await strategyManager.executeStrategies(messages, systemPrompt, llmProvider);
        const formattedHtml = strategyManager.formatAllResultsForUI(results);
        uiManager.displayAnalysis(formattedHtml);
    } catch (error) {
        console.error("Error during conversation analysis:", error);
        uiManager.displayAnalysis('<p class="text-danger">Analysis failed to load.</p>');
    } finally {
        uiManager.showAnalysisLoading(false);
    }
}