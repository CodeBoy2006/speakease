// apiKeyManager.js

const API_KEY_STORAGE_KEY = 'vapi_api_key';

/**
 * Saves the Vapi API key to localStorage.
 * @param {string} apiKey - The API key to save.
 */
export function saveApiKey(apiKey) {
    if (typeof apiKey !== 'string' || !apiKey.trim()) {
        console.error("Attempted to save an invalid API key.");
        return;
    }
    try {
        localStorage.setItem(API_KEY_STORAGE_KEY, apiKey.trim());
        console.log("API Key saved successfully.");
    } catch (error) {
        console.error("Error saving API key to localStorage:", error);
        // Optionally, show a user-facing error message
    }
}

/**
 * Retrieves the Vapi API key from localStorage.
 * @returns {string|null} The saved API key, or null if not found.
 */
export function getApiKey() {
    try {
        const apiKey = localStorage.getItem(API_KEY_STORAGE_KEY);
        return apiKey;
    } catch (error) {
        console.error("Error retrieving API key from localStorage:", error);
        return null;
    }
}

/**
 * Clears the Vapi API key from localStorage.
 */
export function clearApiKey() {
    try {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
        console.log("API Key cleared from storage.");
    } catch (error) {
        console.error("Error clearing API key from localStorage:", error);
    }
}

/**
 * Checks if an API key is present in storage.
 * @returns {boolean} True if an API key exists, false otherwise.
 */
export function isApiKeySet() {
    return !!getApiKey();
}