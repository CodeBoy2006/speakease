// configManager.js

const CONFIG_PRESETS_KEY = 'vapi-chat-config-presets';

/**
 * Retrieves all configuration presets from localStorage.
 * @returns {Object} An object containing the presets, with preset names as keys.
 */
export function getPresets() {
    try {
        const presets = localStorage.getItem(CONFIG_PRESETS_KEY);
        return presets ? JSON.parse(presets) : {};
    } catch (error) {
        console.error("Error loading config presets:", error);
        return {};
    }
}

/**
 * Saves a configuration preset to localStorage.
 * @param {string} name - The name of the preset.
 * @param {Object} config - The configuration object to save.
 * @returns {boolean} True if successful, false otherwise.
 */
export function savePreset(name, config) {
    if (!name || !config) {
        console.error("Preset name and config are required.");
        return false;
    }
    try {
        const presets = getPresets();
        presets[name] = config;
        localStorage.setItem(CONFIG_PRESETS_KEY, JSON.stringify(presets));
        return true;
    } catch (error) {
        console.error(`Error saving preset "${name}":`, error);
        return false;
    }
}

/**
 * Deletes a configuration preset from localStorage.
 * @param {string} name - The name of the preset to delete.
 * @returns {boolean} True if successful, false otherwise.
 */
export function deletePreset(name) {
    if (!name) {
        console.error("Preset name is required.");
        return false;
    }
    try {
        const presets = getPresets();
        if (presets[name]) {
            delete presets[name];
            localStorage.setItem(CONFIG_PRESETS_KEY, JSON.stringify(presets));
            return true;
        }
        return false; // Preset didn't exist
    } catch (error) {
        console.error(`Error deleting preset "${name}":`, error);
        return false;
    }
}

// --- Analysis Configuration ---
import { localStorageKeys } from './config.js';
import { defaultAnalysisConfig } from './config.js';

/**
 * Retrieves the analysis configuration from localStorage, merging it with defaults.
 * @returns {object} The complete analysis configuration object.
 */
export function getAnalysisConfig() {
    try {
        const storedConfig = localStorage.getItem(localStorageKeys.analysisConfig);
        const parsedConfig = storedConfig ? JSON.parse(storedConfig) : {};
        // Merge with defaults to ensure all keys are present
        return { ...defaultAnalysisConfig, ...parsedConfig };
    } catch (error) {
        console.error("Error loading analysis config:", error);
        return { ...defaultAnalysisConfig };
    }
}

/**
 * Saves the analysis configuration to localStorage.
 * @param {object} config - The analysis configuration object to save.
 * @returns {boolean} True if successful, false otherwise.
 */
export function saveAnalysisConfig(config) {
    if (!config) {
        console.error("Analysis config is required.");
        return false;
    }
    try {
        localStorage.setItem(localStorageKeys.analysisConfig, JSON.stringify(config));
        return true;
    } catch (error) {
        console.error("Error saving analysis config:", error);
        return false;
    }
}