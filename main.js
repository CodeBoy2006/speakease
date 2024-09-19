// main.js
import { defaultAssistantConfig, defaultPromptFile } from './config.js';
import * as vapiService from './vapiService.js';
import * as promptManager from './promptManager.js';
import * as sessionManager from './sessionManager.js';
import * as uiManager from './uiManager.js';
import * as apiKeyManager from './apiKeyManager.js';
import * as configManager from './configManager.js';
import * as analysisService from './analysisService.js';

// --- State ---
let currentAssistantConfig = { ...defaultAssistantConfig };

// --- Initialization ---
async function initializeApp() {
    console.log("Initializing application...");
    uiManager.showLoading(true);

    try {
        // 1. Initialize Managers/Services
        sessionManager.initializeSessions(); // Load sessions from storage first
        analysisService.initializeAnalysis(); // Initialize the new analysis service

        // Start asynchronous tasks in parallel
        const promptPromise = promptManager.initializePrompts();

        // 2. Check for API Key and Initialize Vapi
        let vapiInitPromise;
        if (!apiKeyManager.isApiKeySet()) {
            uiManager.showApiKeyModal();
            uiManager.showAlert('Please set your Vapi API key to begin.', 'info');
            vapiInitPromise = Promise.resolve(); // Resolve immediately if no key
        } else {
            const apiKey = apiKeyManager.getApiKey();
            // Wrap the synchronous and asynchronous calls in an async IIFE to create a single promise.
            vapiInitPromise = (async () => {
                try {
                    vapiService.initializeVapi(apiKey, currentAssistantConfig);
                    await loadAndApplyPrompt(defaultPromptFile);
                } catch (error) {
                    uiManager.showAlert(`Failed to initialize Vapi: ${error.message}. Please check your API key.`, 'danger');
                    apiKeyManager.clearApiKey(); // Clear the invalid key
                    uiManager.showApiKeyModal();
                    // We can let the main catch handle the fatal error logging.
                    throw error;
                }
            })();
        }

        // 3. Initialize UI and provide action callbacks
        uiManager.initializeUI({
            startCall: handleStartCall,
            endCall: handleEndCall,
            selectPredefinedPrompt: handleSelectPredefinedPrompt,
            selectCustomPrompt: handleSelectCustomPrompt,
            viewHistory: handleViewHistory,
            viewSession: handleViewSession,
            resumeSession: handleResumeSession,
            deleteSession: handleDeleteSession,
            exportSelectedSessions: handleExportSessions,
            deleteSelectedSessions: handleDeleteMultipleSessions,
            openCreateCustomPrompt: handleOpenCreateCustomPrompt,
            openEditCustomPrompt: handleOpenEditCustomPrompt,
            saveCustomPrompt: handleSaveCustomPrompt,
            deleteCustomPrompt: handleDeleteCustomPrompt,
            sendJailbreak: handleSendJailbreak,
            saveApiKey: handleSaveApiKey,
            getAssistantConfig: () => currentAssistantConfig,
            getPresets: configManager.getPresets,
            loadPreset: handleLoadPreset,
            savePreset: handleSavePreset,
            deletePreset: handleDeletePreset,
            openAnalysisSettings: () => { /* Now handled by uiManager directly */ },
            getAnalysisConfig: configManager.getAnalysisConfig,
            saveAnalysisConfig: analysisService.updateConfiguration,
        });

        // 4. Setup Vapi Event Listeners
        setupVapiListeners();

        // 5. Wait for parallel tasks to complete
        const [predefinedPrompts] = await Promise.all([
            promptPromise,
            vapiInitPromise
        ]);

        // 6. Initial UI population
        updatePromptLists(predefinedPrompts);

        // 7. Initial History Load (after UI is initialized)
        // Use a small timeout to ensure DOM is fully ready and listeners are attached
        setTimeout(() => {
            console.log("Main: Triggering initial history load.");
            handleViewHistory();
        }, 100); // Small delay

        console.log("Application Initialized.");
    } catch (error) {
        console.error("Fatal error during application initialization:", error);
        uiManager.showAlert('A critical error occurred. Please refresh the page.', 'danger');
    } finally {
        uiManager.showLoading(false);
    }
}

// --- Vapi Event Handling ---
function setupVapiListeners() {
    vapiService.on('call-start', () => {
        uiManager.setCallInProgress(true);
        sessionManager.startNewSession();
    });

    vapiService.on('call-end', () => {
        uiManager.setCallInProgress(false);
        const promptId = promptManager.getCurrentPromptIdentifier();
        sessionManager.saveCurrentSession(promptId);
        console.log(`Main: Session saved with prompt: ${promptId}`);
        // Refresh history list after saving
        setTimeout(() => {
            console.log("Main: Triggering history refresh after call end.");
            handleViewHistory();
        }, 200); // Delay slightly after saving
    });

    // Also trigger analysis when assistant finishes speaking (covers condition 2)
    vapiService.on('speech-end', () => {
        try {
            // Gather full accumulated messages from current session
            const sessions = sessionManager.getAllSessions();
            let latest = sessions && sessions.length > 0 ? sessions[sessions.length - 1] : null;
            let messages = [];
            if (latest && Array.isArray(latest.messages) && latest.messages.length > 0) {
                messages = latest.messages.map(m => ({ role: m.role, content: m.content }));
            }
            // Diagnostics
            console.log("Main: speech-end event, messages available:", messages.length);
            if (messages.length > 0) {
                const lastRole = messages[messages.length - 1].role;
                // Only trigger if the last role is 'bot'
                if (lastRole === 'bot') {
                    const systemPrompt = promptManager.getCurrentSystemPrompt();
                    console.log("Main: Triggering analysis on speech-end. lastRole:", lastRole, "systemPromptLen:", (systemPrompt || '').length);
                    analysisService.analyzeConversation(messages, systemPrompt);
                }
            }
        } catch (e) {
            console.warn("Main: Failed to trigger analysis on speech-end:", e);
        }
    });

    vapiService.on('message', (message) => {
        if (message.type === 'conversation-update') {
            sessionManager.setLastConversationUpdate(message);
            const uiMessages = message.messages.map(m => ({
                role: m.role,
                content: m.message
            }));
            uiMessages.forEach(msg => sessionManager.addMessageToCurrentSession(msg.role, msg.content));
            uiManager.displayMessages(uiMessages);

            // Diagnostics: log roles in this update
            const roles = uiMessages.map(m => m.role);
            const lastRole = roles[roles.length - 1];
            console.log("Main: conversation-update roles:", roles, "lastRole:", lastRole);

            // Determine if this update represents an assistant turn
            // Only 'bot' is considered the assistant role per provider spec.
            const isAssistantTurn = lastRole === 'bot';

            // Use full accumulated transcript if available for better strategy context
            let fullMessages = [];
            try {
                const currentSession = sessionManager.getSessionByIndex(0); // current active is managed internally
                if (currentSession && Array.isArray(currentSession.messages) && currentSession.messages.length > 0) {
                    fullMessages = currentSession.messages.map(m => ({ role: m.role, content: m.content }));
                }
            } catch (e) {
                // Fallback to this batch only
                fullMessages = uiMessages;
            }
            if (fullMessages.length === 0) {
                fullMessages = uiMessages;
            }

            if (isAssistantTurn) {
                const systemPrompt = promptManager.getCurrentSystemPrompt();
                console.log("Main: Triggering analysis due to assistant turn. messages:", fullMessages.length, "systemPromptLen:", (systemPrompt || '').length);
                analysisService.analyzeConversation(fullMessages, systemPrompt);
            }
        } else if (message.type === 'model-output') {
            uiManager.updateModelOutputRealtime(message.output);
        }
    });

    vapiService.on('error', (error) => {
        console.error("Main: Vapi error received:", error);
        let errorMessage = `Vapi Error: ${error.message || error}`;
       if (error.message && error.message.includes('Authentication')) {
           errorMessage = 'Authentication failed. Please check if your API key is correct and has sufficient credits.';
           apiKeyManager.clearApiKey();
           setTimeout(() => uiManager.showApiKeyModal(), 500);
       }
        uiManager.showAlert(errorMessage, 'danger');
        if (vapiService.getIsCallActive()) {
            uiManager.setCallInProgress(false);
        }
    });
}

// --- Action Handlers ---

async function loadAndApplyPrompt(identifier) {
    try {
       uiManager.showLoading(true);
        console.log(`Main: Attempting to load prompt: ${identifier}`);
        const systemPrompt = await promptManager.loadPrompt(identifier);
        currentAssistantConfig.model.systemPrompt = systemPrompt;
        vapiService.updateAssistant(currentAssistantConfig);
        console.log(`Main: Prompt ${identifier} loaded and applied.`);
        // Optionally update UI to show active prompt
        // uiManager.setActivePrompt(identifier); // Add this function to uiManager if needed
    } catch (error) {
        console.error(`Main: Failed to load prompt ${identifier}:`, error);
        uiManager.showAlert(`Failed to load prompt: ${identifier}`, 'danger');
    } finally {
       uiManager.showLoading(false);
   }
}

function handleStartCall() {
    if (!promptManager.getCurrentSystemPrompt()) {
        uiManager.showAlert("Please select a prompt before starting.", 'warning');
        return;
    }
   uiManager.showLoading(true);
    vapiService.startCall().catch(err => {
        uiManager.showAlert(`Failed to start call: ${err.message || err}`, 'danger');
    }).finally(() => {
       uiManager.showLoading(false);
   });
}

function handleEndCall() {
    vapiService.stopCall();
}

function handleSelectPredefinedPrompt(promptFile) {
    loadAndApplyPrompt(promptFile);
}

function handleSelectCustomPrompt(promptName) {
    loadAndApplyPrompt(`custom:${promptName}`);
}

// Central function to fetch and display history
function handleViewHistory() {
    console.log("Main: handleViewHistory called.");
    try {
        const sessions = sessionManager.getAllSessions();
        console.log(`Main: Retrieved ${sessions.length} sessions for history.`);
        // Call the specific UI rendering function
        uiManager.renderChatHistoryList(sessions);
    } catch (error) {
        console.error("Main: Error fetching or rendering history:", error);
        uiManager.showAlert("Could not load chat history.", "danger");
    }
}

function handleViewSession(sessionIndex) {
    const session = sessionManager.getSessionByIndex(sessionIndex);
    if (session) {
        uiManager.displayChatContentModal(session);
    } else {
        uiManager.showAlert("Could not find selected session.", "warning");
    }
}

async function handleResumeSession(sessionIndex) {
    const session = sessionManager.getSessionByIndex(sessionIndex);
    if (!session || !session.messages || session.messages.length === 0) {
        uiManager.showAlert('No messages in this session to resume.', 'warning');
        return;
    }

    if (!confirm('Resume this conversation? This ends any current call.')) {
        return;
    }

    // Stop active call first
    if (vapiService.getIsCallActive()) {
         vapiService.stopCall();
         await new Promise(resolve => setTimeout(resolve, 500)); // Wait for call end
    }

    try {
       uiManager.showLoading(true);
        // Load associated prompt
        await loadAndApplyPrompt(session.promptIdentifier || defaultPromptFile);
        // Start new call
        await vapiService.startCall();
        // Wait for call active
        await new Promise(resolve => setTimeout(resolve, 1000));

        console.log("Main: Resuming session, sending messages...");
        uiManager.displayMessages(session.messages); // Show messages in UI

        // Send messages to Vapi context
        for (const message of session.messages) {
            await new Promise(resolve => setTimeout(resolve, 100)); // Small delay
            await vapiService.sendMessage({
                type: 'add-message',
                message: { role: message.role, content: message.content },
            });
        }
        uiManager.showAlert('Conversation resumed.', 'success');

    } catch (error) {
        console.error("Main: Error resuming session:", error);
        uiManager.showAlert(`Failed to resume session: ${error.message || error}`, 'danger');
        // Reset UI state if call failed
        if (vapiService.getIsCallActive()) {
            vapiService.stopCall();
        } else {
            uiManager.setCallInProgress(false);
        }
    } finally {
       uiManager.showLoading(false);
   }
}


function handleDeleteSession(sessionIndex) {
    if (sessionManager.deleteSessionByIndex(sessionIndex)) {
        console.log(`Main: Deleted session at index ${sessionIndex}. Refreshing history.`);
        handleViewHistory(); // Refresh the list
        uiManager.showAlert('Session deleted.', 'success');
    } else {
        uiManager.showAlert('Failed to delete session.', 'danger');
    }
}

function handleExportSessions(selectedIndices) {
    const sessionsToExport = selectedIndices.map(index => sessionManager.getSessionByIndex(index)).filter(s => s !== null);
    if (sessionsToExport.length > 0) {
        const exportUrl = sessionManager.exportSessions(sessionsToExport);
        if (exportUrl) {
            uiManager.triggerDownload(exportUrl, `chat_sessions_${Date.now()}.json`);
        } else {
            uiManager.showAlert('Failed to create export file.', 'danger');
        }
    } else {
         uiManager.showAlert('No valid sessions selected for export.', 'warning');
    }
}

function handleDeleteMultipleSessions(selectedIndices) {
    const deletedCount = sessionManager.deleteMultipleSessionsByIndex(selectedIndices);
    if (deletedCount > 0) {
        console.log(`Main: Deleted ${deletedCount} sessions. Refreshing history.`);
        handleViewHistory(); // Refresh the list
        uiManager.showAlert(`${deletedCount} session(s) deleted.`, 'success');
    } else {
        uiManager.showAlert('No sessions were deleted.', 'warning');
    }
}

// --- Custom Prompt Actions ---
function handleOpenCreateCustomPrompt() {
    uiManager.openCustomPromptEditor(null, null);
}

function handleOpenEditCustomPrompt(promptName) {
    const sections = promptManager.getCustomPromptByName(promptName);
    if (sections) {
        uiManager.openCustomPromptEditor(promptName, sections);
    } else {
        uiManager.showAlert(`Could not find custom prompt: ${promptName}`, 'warning');
    }
}

function handleSaveCustomPrompt(name, sections) {
    if (promptManager.saveCustomPrompt(name, sections)) {
        updatePromptLists(); // Update the sidebar prompt lists
        refreshManagePromptsList(); // Update manage prompts modal list if open
        uiManager.showAlert(`Custom prompt "${name}" saved.`, 'success');
        // Optionally auto-select the saved prompt
        // handleSelectCustomPrompt(name);
    } else {
         uiManager.showAlert("Failed to save custom prompt.", 'danger');
    }
}

function handleDeleteCustomPrompt(promptName) {
    if (promptManager.deleteCustomPrompt(promptName)) {
        updatePromptLists(); // Update sidebar lists
        refreshManagePromptsList(); // Update manage modal list

        // Check if the deleted prompt was active
        if (promptManager.getCurrentPromptIdentifier() === `custom:${promptName}`) {
            loadAndApplyPrompt(defaultPromptFile); // Load default
            uiManager.showAlert(`Deleted active prompt "${promptName}". Loaded default.`, 'warning');
        } else {
             uiManager.showAlert(`Deleted custom prompt "${promptName}".`, 'success');
        }
    } else {
         uiManager.showAlert(`Failed to delete prompt "${promptName}".`, 'danger');
    }
}

function handleSaveApiKey(apiKey) {
   apiKeyManager.saveApiKey(apiKey);
   uiManager.hideApiKeyModal();
   uiManager.showAlert('API Key saved. The application will now reload.', 'success');
   setTimeout(() => {
       window.location.reload();
   }, 2000);
}
// --- Helper Functions ---
function updatePromptLists(predefined = null) {
    const predefinedList = predefined !== null ? predefined : promptManager.getPredefinedPrompts();
    const custom = promptManager.getCustomPrompts();
    uiManager.populatePromptSelectionModal(predefinedList, custom);
}

function refreshManagePromptsList() {
     const custom = promptManager.getCustomPrompts();
     uiManager.renderManageCustomPromptsList(custom);
}

function handleSendJailbreak() {
    if (!vapiService.getIsCallActive()) {
        uiManager.showAlert("Call not active.", 'warning');
        return;
    }
    vapiService.sendJailbreakMessage()
        .then(() => {
            console.log("Main: Jailbreak message sent.");
             uiManager.showAlert('Jailbreak prompt sent.', 'info');
        })
        .catch(err => uiManager.showAlert(`Failed to send jailbreak: ${err.message || err}`, 'danger'));
}


// --- Preset Action Handlers ---

function handleLoadPreset(presetName) {
    const presets = configManager.getPresets();
    const preset = presets[presetName];

    if (preset) {
        // Deep merge to preserve any top-level keys not in the preset
        currentAssistantConfig = { ...defaultAssistantConfig, ...preset };
        vapiService.updateAssistant(currentAssistantConfig);
        
        // Repopulate the form with the new config
        uiManager.populateSettingsModal(currentAssistantConfig);
        uiManager.showAlert(`Preset "${presetName}" loaded.`, 'success');
    } else {
        uiManager.showAlert(`Could not load preset "${presetName}".`, 'danger');
    }
}

function handleSavePreset(presetName) {
    const newConfig = getConfigFromForm();
    if (configManager.savePreset(presetName, newConfig)) {
        uiManager.showAlert(`Preset "${presetName}" saved.`, 'success');
        const presets = configManager.getPresets();
        // Pass the newly saved preset name to keep it selected
        uiManager.populatePresetSelector(presets, presetName);
    } else {
        uiManager.showAlert(`Failed to save preset "${presetName}".`, 'danger');
    }
}

function handleDeletePreset(presetName) {
    if (configManager.deletePreset(presetName)) {
        uiManager.showAlert(`Preset "${presetName}" deleted.`, 'success');
        const presets = configManager.getPresets();
        uiManager.populatePresetSelector(presets); // No selection after deletion
    } else {
        uiManager.showAlert(`Failed to delete preset "${presetName}".`, 'danger');
    }
}

/**
 * Reads the current values from the settings form and constructs a config object.
 * This is a simplified implementation. A more robust version would handle nested keys.
 * @returns {Object} The configuration object from the form.
 */
function getConfigFromForm() {
    const form = document.getElementById('assistant-settings-form');
    if (!form) return {};

    const formData = new FormData(form);
    const config = {};

    // This is a shallow conversion. For a deep object, a recursive function is needed.
    // For now, we will reconstruct the object based on '-' delimiters in the names.
    for (const [key, value] of formData.entries()) {
        const keys = key.split('-');
        let current = config;
        for (let i = 0; i < keys.length - 1; i++) {
            current[keys[i]] = current[keys[i]] || {};
            current = current[keys[i]];
        }
        
        const inputElement = form.querySelector(`[name="${key}"]`);
        if (inputElement.type === 'checkbox') {
            current[keys[keys.length - 1]] = inputElement.checked;
        } else if (inputElement.type === 'number' || inputElement.type === 'range') {
            current[keys[keys.length - 1]] = parseFloat(value);
        } else {
            current[keys[keys.length - 1]] = value;
        }
    }
    
    // Since checkboxes that are unchecked don't appear in FormData,
    // we need to iterate through them separately.
    form.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        const keys = checkbox.name.split('-');
         let current = config;
        for (let i = 0; i < keys.length - 1; i++) {
            current = current[keys[i]];
        }
        if (!current.hasOwnProperty(keys[keys.length - 1])) {
             current[keys[keys.length - 1]] = false;
        }
    });


    return config;
}


// --- Start the application ---
document.addEventListener('DOMContentLoaded', initializeApp);