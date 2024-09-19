// promptManager.js
import { localStorageKeys, promptVariableMapping } from './config.js';

let predefinedPrompts = [];
let customPrompts = {}; // { promptName: [{ type: 'persona', content: '...' }, ...] }
let currentSystemPrompt = '';
let currentPromptIdentifier = null; // e.g., 'IETLS.txt' or 'custom:MyPromptName'

function loadCustomPromptsFromStorage() {
    const saved = localStorage.getItem(localStorageKeys.customPrompts);
    customPrompts = saved ? JSON.parse(saved) : {};
}

function saveCustomPromptsToStorage() {
    localStorage.setItem(localStorageKeys.customPrompts, JSON.stringify(customPrompts));
}

export function initializePrompts() {
    loadCustomPromptsFromStorage();
    return fetchPromptListFromServer(); // Load predefined list
}

export function getPredefinedPrompts() {
    return [...predefinedPrompts];
}

export function getCustomPrompts() {
    // Return a copy to prevent direct modification
    return JSON.parse(JSON.stringify(customPrompts));
}

export async function fetchPromptListFromServer() {
    try {
        const response = await fetch('/prompts.json');
        const data = await response.json();
        predefinedPrompts = data;
        return predefinedPrompts;
    } catch (error) {
        console.error("PromptManager: Error fetching prompt list:", error);
        predefinedPrompts = [];
        return [];
    }
}

export function loadPrompt(identifier) { // identifier could be 'IETLS.txt' or 'custom:MyPrompt'
    return new Promise((resolve, reject) => {
        if (identifier.startsWith('custom:')) {
            const promptName = identifier.substring(7);
            if (customPrompts[promptName]) {
                const promptSections = customPrompts[promptName];
                currentSystemPrompt = promptSections.map(section => section.content).join('\n\n');
                currentPromptIdentifier = identifier;
                console.log(`PromptManager: Loaded custom prompt "${promptName}"`);
                resolve(currentSystemPrompt);
            } else {
                console.error(`PromptManager: Custom prompt "${promptName}" not found.`);
                reject(`Custom prompt "${promptName}" not found.`);
            }
        } else {
            // Load predefined prompt file
            fetch(`/${identifier}`)
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    return response.text();
                })
                .then(promptText => {
                    currentSystemPrompt = promptText.replace(/{{\w+}}/g, (match) => {
                        let key = match.slice(2, -2);
                        return promptVariableMapping[key] || match;
                    });
                    currentPromptIdentifier = identifier;
                    console.log(`PromptManager: Loaded prompt from ${identifier}`);
                    resolve(currentSystemPrompt);
                })
                .catch(error => {
                    console.error(`PromptManager: Error loading prompt from ${identifier}:`, error);
                    reject(error);
                });
        }
    });
}

export function getCurrentSystemPrompt() {
    return currentSystemPrompt;
}

export function getCurrentPromptIdentifier() {
    return currentPromptIdentifier;
}

// --- Custom Prompt CRUD ---

export function saveCustomPrompt(promptName, promptSections) {
     if (!promptName || !promptSections) {
         console.error("PromptManager: Invalid data for saving custom prompt.");
         return false;
     }
    customPrompts[promptName] = promptSections;
    saveCustomPromptsToStorage();
    console.log(`PromptManager: Saved custom prompt "${promptName}"`);
    return true;
}

export function deleteCustomPrompt(promptName) {
    if (customPrompts[promptName]) {
        delete customPrompts[promptName];
        saveCustomPromptsToStorage();
        console.log(`PromptManager: Deleted custom prompt "${promptName}"`);
        // If the deleted prompt was the active one, potentially reset
        if (currentPromptIdentifier === `custom:${promptName}`) {
            currentSystemPrompt = '';
            currentPromptIdentifier = null;
        }
        return true;
    }
    return false;
}

export function getCustomPromptByName(promptName) {
     // Return a copy
    return customPrompts[promptName] ? JSON.parse(JSON.stringify(customPrompts[promptName])) : null;
}