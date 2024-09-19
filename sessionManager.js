// sessionManager.js
import { localStorageKeys } from './config.js';

let allChatSessions = []; // Array of { id, promptIdentifier, messages: [{role, content}] }
let currentSessionMessages = [];
let lastConversationUpdate = null;

function loadSessionsFromStorage() {
    const saved = localStorage.getItem(localStorageKeys.chatSessions);
    allChatSessions = saved ? JSON.parse(saved) : [];
}

function saveSessionsToStorage() {
    localStorage.setItem(localStorageKeys.chatSessions, JSON.stringify(allChatSessions));
}

export function initializeSessions() {
    loadSessionsFromStorage();
}

export function getAllSessions() {
    // Return a copy
    return JSON.parse(JSON.stringify(allChatSessions));
}

export function startNewSession() {
    currentSessionMessages = [];
    lastConversationUpdate = null;
}

export function addMessageToCurrentSession(role, content) {
     currentSessionMessages.push({ role, content });
}

export function getCurrentSessionMessages() {
    return [...currentSessionMessages];
}

export function setLastConversationUpdate(updateData) {
    lastConversationUpdate = updateData;
}

export function saveCurrentSession(promptIdentifier) {
   let messagesToSave = lastConversationUpdate && lastConversationUpdate.messages
       ? lastConversationUpdate.messages.map(m => ({ role: m.role, content: m.message }))
       : [...currentSessionMessages];

    if (messagesToSave.length === 0) {
        console.log("SessionManager: No messages to save.");
        return;
    }

    const newSession = {
        id: new Date().toLocaleString(),
        promptIdentifier: promptIdentifier || 'Unknown Prompt',
        messages: messagesToSave
    };
    allChatSessions.push(newSession);
    saveSessionsToStorage();
    console.log("SessionManager: Session saved.", newSession.id);

    // Reset for next session
    startNewSession();
}


export function deleteSessionByIndex(index) {
    if (index >= 0 && index < allChatSessions.length) {
        allChatSessions.splice(index, 1);
        saveSessionsToStorage();
        return true;
    }
    return false;
}

export function deleteMultipleSessionsByIndex(indices) {
     // Sort indices descending to avoid issues with shifting array elements
    indices.sort((a, b) => b - a);
    let deletedCount = 0;
    indices.forEach(index => {
        if (index >= 0 && index < allChatSessions.length) {
            allChatSessions.splice(index, 1);
            deletedCount++;
        }
    });
    if (deletedCount > 0) {
        saveSessionsToStorage();
    }
    return deletedCount;
}


export function getSessionByIndex(index) {
    return allChatSessions[index] ? { ...allChatSessions[index] } : null;
}

export function exportSessions(sessionsToExport) { // Pass the actual session objects
    if (!sessionsToExport || sessionsToExport.length === 0) {
        console.warn("SessionManager: No sessions provided for export.");
        return null; // Indicate nothing to export
    }
    const dataStr = JSON.stringify(sessionsToExport, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    return URL.createObjectURL(dataBlob); // Return the URL for download
}