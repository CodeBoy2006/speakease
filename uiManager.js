// uiManager.js
import { MAX_MODEL_OUTPUT_LENGTH } from './config.js';
import { configMetadata } from './config-metadata.js';

// Store references to DOM elements
const elements = {
    // Main UI elements
    startButton: document.getElementById('start-call'),
    endButton: document.getElementById('end-call'),
    callStatus: document.getElementById('call-status'),
    messageContainer: document.getElementById('message-container'),
    scrollingTextContainer: document.getElementById('scrolling-text-container'),
    scrollingText: document.getElementById('scrolling-text'),

    // Sidebar elements
    sidebar: document.getElementById('sidebar'),
    sidebarToggleBtnFloat: document.getElementById('sidebar-toggle-btn-float'), // <<< Reference the new floating button
    predefinedPromptList: document.getElementById('predefined-prompt-list'),
    customPromptList: document.getElementById('custom-prompt-list'),
    chatSessionList: document.getElementById('chat-session-list'),
    historyTab: document.getElementById('history-tab'),

    // Analysis Sidebar
    analysisSidebar: document.getElementById('analysis-sidebar'),
    analysisSidebarToggle: document.getElementById('analysis-sidebar-toggle'),
    analysisContent: document.getElementById('analysis-content'),
    analysisSettingsBtn: document.getElementById('analysis-settings-btn'),
    analysisLoadingOverlay: document.getElementById('analysis-loading-overlay'),

    // Buttons
    customPromptButton: document.getElementById('custom-prompt'),
    manageCustomPromptsButton: document.getElementById('manage-custom-prompts'),
    exportSessionsButton: document.getElementById('export-sessions'),
    deleteSessionsButton: document.getElementById('delete-sessions'),
    jailbreakButton: document.getElementById('jailbreak-button'),

    // Modals (using Bootstrap 5 instances)
    chatContentModal: null,
    customPromptModal: null,
    manageCustomPromptsModal: null,
    aboutAuthorModal: null,
    settingsModal: null, // For the new combined settings modal
    analysisSettingsModal: null, // For the new analysis settings
    assistantSettingsContainer: document.getElementById('assistant-settings-container'),
    chatContentContainer: document.getElementById('chat-content-container'),
    customPromptNameInput: document.getElementById('custom-prompt-name'),
    promptSectionsContainer: document.getElementById('prompt-sections'),
    addSectionButton: document.getElementById('add-section'),
    saveCustomPromptButton: document.getElementById('save-custom-prompt'),
    manageCustomPromptList: document.getElementById('manage-custom-prompt-list'),
    newCustomPromptButton: document.getElementById('new-custom-prompt'),
   loadingOverlay: document.getElementById('loading-overlay'),

   // Settings Modal elements
   apiKeyInput: document.getElementById('vapi-api-key-input'),
   saveApiKeyButton: document.getElementById('save-api-key-button'),
   settingsButton: document.getElementById('settings-button'),
   saveSettingsButton: document.getElementById('save-settings-button'),
   expertModeToggle: document.getElementById('expert-mode-toggle'),
   
   // Preset UI elements
   configPresetSelect: document.getElementById('config-preset-select'),
   presetNameInput: document.getElementById('preset-name-input'),
   deletePresetButton: document.getElementById('delete-preset-button'),
  };

// Callbacks for user actions (remain the same)
const actions = {
    startCall: null, endCall: null, selectPredefinedPrompt: null,
    selectCustomPrompt: null, viewHistory: null, viewSession: null,
    resumeSession: null, deleteSession: null, exportSelectedSessions: null,
    deleteSelectedSessions: null, openCreateCustomPrompt: null,
    openEditCustomPrompt: null, saveCustomPrompt: null,
    deleteCustomPrompt: null, sendJailbreak: null, saveApiKey: null,
    getAssistantConfig: null, // To fetch the current config
    getPresets: null,
    loadPreset: null,
    savePreset: null,
    deletePreset: null,
    openAnalysisSettings: null,
    saveAnalysisConfig: null,
    getAnalysisConfig: null,
};

// --- Initialization ---
export function initializeUI(actionCallbacks) {
    Object.assign(actions, actionCallbacks);

    // Initialize Bootstrap Modals safely
    try {
        elements.chatContentModal = new bootstrap.Modal(document.getElementById('chatContentModal'));
        elements.customPromptModal = new bootstrap.Modal(document.getElementById('customPromptModal'));
        elements.manageCustomPromptsModal = new bootstrap.Modal(document.getElementById('manageCustomPromptsModal'));
        elements.aboutAuthorModal = new bootstrap.Modal(document.getElementById('aboutAuthorModal'));
        elements.settingsModal = new bootstrap.Modal(document.getElementById('settingsModal'));
        elements.analysisSettingsModal = new bootstrap.Modal(document.getElementById('analysisSettingsModal'));
    } catch (error) {
        console.error("Error initializing Bootstrap modals:", error);
    }

    console.log("UI Init: Sidebar Element?", !!elements.sidebar);
    console.log("UI Init: History Tab Element?", !!elements.historyTab);
    console.log("UI Init: Chat Session List Element?", !!elements.chatSessionList);
    console.log("UI Init: Floating Toggle Button?", !!elements.sidebarToggleBtnFloat); // <<< Check new button

    setupEventListeners();
    requestMicrophoneAccess();
}

function requestMicrophoneAccess() {
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
            console.log('UI: Microphone access granted');
            if (elements.startButton) elements.startButton.disabled = false;
            updateCallStatus('Ready');
        })
        .catch((error) => {
            console.error('UI: Microphone access denied', error);
            showAlert('Microphone access is required. Please grant permission and refresh.');
            if (elements.startButton) elements.startButton.disabled = true;
            updateCallStatus('Mic Denied');
        });
}

// --- Event Listener Setup ---
function setupEventListeners() {
    // Call control buttons
    elements.startButton?.addEventListener('click', () => actions.startCall && actions.startCall());
    elements.endButton?.addEventListener('click', () => actions.endCall && actions.endCall());
    elements.jailbreakButton?.addEventListener('click', () => actions.sendJailbreak && actions.sendJailbreak());

    // Sidebar buttons
    elements.customPromptButton?.addEventListener('click', () => actions.openCreateCustomPrompt && actions.openCreateCustomPrompt());
    elements.manageCustomPromptsButton?.addEventListener('click', () => openManageCustomPromptsModal());

    // History actions
    elements.exportSessionsButton?.addEventListener('click', handleExportSelectedSessions);
    elements.deleteSessionsButton?.addEventListener('click', handleDeleteSelectedSessions);

    // Custom prompt editor
    elements.addSectionButton?.addEventListener('click', handleAddPromptSection);
    elements.saveCustomPromptButton?.addEventListener('click', handleSaveCustomPrompt);
    elements.newCustomPromptButton?.addEventListener('click', () => {
        elements.manageCustomPromptsModal?.hide();
        actions.openCreateCustomPrompt && actions.openCreateCustomPrompt();
    });

    // History Tab Activation Listener
    if (elements.historyTab) {
        elements.historyTab.addEventListener('shown.bs.tab', (event) => {
            console.log("UI: History tab shown event triggered.");
            actions.viewHistory && actions.viewHistory();
        });
    } else {
        console.error("UI Error: History Tab element not found during event listener setup.");
    }

    // Floating Sidebar Toggle Button (Mobile) - Updated Logic
    if (elements.sidebarToggleBtnFloat && elements.sidebar) {
        // Create overlay dynamically if it doesn't exist
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
             overlay = document.createElement('div');
             overlay.className = 'sidebar-overlay';
             elements.sidebar.insertAdjacentElement('afterend', overlay);
        }

        const toggleIcon = elements.sidebarToggleBtnFloat.querySelector('i');

        elements.sidebarToggleBtnFloat.addEventListener('click', () => {
            const isShown = elements.sidebar.classList.toggle('show');
            overlay.style.display = isShown ? 'block' : 'none';

            // Toggle icon
            if (toggleIcon) {
                if (isShown) {
                    toggleIcon.classList.remove('bi-list');
                    toggleIcon.classList.add('bi-x-lg');
                } else {
                    toggleIcon.classList.remove('bi-x-lg');
                    toggleIcon.classList.add('bi-list');
                }
            }
        });

        // Close sidebar when overlay is clicked
        overlay.addEventListener('click', () => {
            elements.sidebar.classList.remove('show');
            overlay.style.display = 'none';
            // Reset icon
            if (toggleIcon) {
                toggleIcon.classList.remove('bi-x-lg');
                toggleIcon.classList.add('bi-list');
            }
        });
    } else {
         console.warn("UI Warning: Floating sidebar toggle button or sidebar element not found.");
    }

    // Analysis Sidebar Toggle Button
    if (elements.analysisSidebarToggle && elements.analysisSidebar) {
        elements.analysisSidebarToggle.addEventListener('click', () => {
            elements.analysisSidebar.classList.toggle('collapsed');
        });
    }

    // Analysis Settings Button
    elements.analysisSettingsBtn?.addEventListener('click', () => {
        const config = actions.getAnalysisConfig ? actions.getAnalysisConfig() : {};
        populateAnalysisSettingsModal(config);
        elements.analysisSettingsModal?.show();
    });

    // Save Analysis Settings Button
    const saveAnalysisSettingsButton = document.getElementById('save-analysis-settings-button');
    saveAnalysisSettingsButton?.addEventListener('click', () => {
        const newConfig = getAnalysisConfigFromForm();
        actions.saveAnalysisConfig && actions.saveAnalysisConfig(newConfig);
        elements.analysisSettingsModal?.hide();
    });

}
 
    // API Key Modal listeners
    elements.saveApiKeyButton?.addEventListener('click', () => {
        const apiKey = elements.apiKeyInput?.value;
        if (apiKey) {
            actions.saveApiKey && actions.saveApiKey(apiKey);
            showAlert('API Key saved!', 'success');
        } else {
            showAlert('Please enter an API key.', 'warning');
        }
    });

    // Settings Modal listener
    elements.settingsButton?.addEventListener('click', () => {
        console.log("Settings button clicked. Fetching config...");
        const config = actions.getAssistantConfig && actions.getAssistantConfig();
        console.log("Retrieved config object:", JSON.stringify(config, null, 2));
        if (config) {
            console.log("Config is valid. Populating settings modal.");
            populateSettingsModal(config);
        } else {
            console.error("Failed to get assistant config. Modal will not be populated.");
        }
    });

    // Save Preset button
    elements.saveSettingsButton?.addEventListener('click', () => {
        const selectedPreset = elements.configPresetSelect.value;
        const newPresetName = elements.presetNameInput.value.trim();

        if (newPresetName) {
            // User is creating a new preset
            actions.savePreset && actions.savePreset(newPresetName);
            elements.presetNameInput.value = ''; // Clear input
        } else if (selectedPreset) {
            // User is updating an existing preset
            actions.savePreset && actions.savePreset(selectedPreset);
        } else {
            showAlert('Please select a preset to update, or type a new name to create a preset.', 'warning');
        }
    });

    // Preset dropdown - loads preset on change
    elements.configPresetSelect?.addEventListener('change', () => {
        const presetName = elements.configPresetSelect.value;
        if (presetName) {
            actions.loadPreset && actions.loadPreset(presetName);
            elements.presetNameInput.value = ''; // Clear the text input
            elements.deletePresetButton.style.display = 'inline-block'; // Show delete button
        } else {
            elements.deletePresetButton.style.display = 'none'; // Hide delete button
        }
    });

    // Delete Preset button
    elements.deletePresetButton?.addEventListener('click', () => {
        const presetName = elements.configPresetSelect.value;
        if (presetName) {
            if (confirm(`Are you sure you want to delete the preset "${presetName}"?`)) {
                actions.deletePreset && actions.deletePreset(presetName);
            }
        }
    });
 
    // Expert mode toggle
    elements.expertModeToggle?.addEventListener('change', (e) => {
        const isEnabled = e.target.checked;
        elements.assistantSettingsContainer?.classList.toggle('expert-mode-enabled', isEnabled);
    });
 
 // --- UI Update Functions --- (Most functions remain the same)

export function setCallInProgress(inProgress) {
    if (elements.startButton) elements.startButton.disabled = inProgress;
    if (elements.endButton) elements.endButton.disabled = !inProgress;

    if (inProgress) {
        clearMessages();
        updateCallStatus('In Call');
        // Automatically hide sidebar on mobile when call starts
        if (window.innerWidth < 768 && elements.sidebar?.classList.contains('show')) {
            const overlay = document.querySelector('.sidebar-overlay');
            const toggleIcon = elements.sidebarToggleBtnFloat?.querySelector('i');

            elements.sidebar.classList.remove('show');
           if(overlay) overlay.style.display = 'none';
           // Reset icon if toggle button exists
           if (toggleIcon) {
                toggleIcon.classList.remove('bi-x-lg');
                toggleIcon.classList.add('bi-list');
           }
        }
    } else {
        stopScrollingText();
        updateCallStatus('Call Ended');
        setTimeout(() => {
             if (!getIsCallActive()) {
                 updateCallStatus('Ready');
             }
         }, 3000);
    }
}

function updateCallStatus(status) {
    if (elements.callStatus) elements.callStatus.textContent = status;
}

function getIsCallActive() {
    return elements.startButton ? elements.startButton.disabled : false;
}


export function clearMessages() {
    if (elements.messageContainer) elements.messageContainer.innerHTML = '';
}

export function displayMessages(messages) {
    if (!elements.messageContainer) return;

    const fragment = document.createDocumentFragment();
    messages.forEach(message => {
        if (message.role !== 'system' && typeof message.content === 'string' && message.content.length < 1000) {
            const msgDiv = document.createElement('div');
            msgDiv.classList.add('message', message.role);
            msgDiv.textContent = message.content;
            fragment.appendChild(msgDiv);
        }
    });

    elements.messageContainer.innerHTML = '';
    elements.messageContainer.appendChild(fragment);
    elements.messageContainer.scrollTop = elements.messageContainer.scrollHeight;
}


// --- Scrolling Text / Real-time Output --- (Remain the same)
let modelOutputBuffer = '';

export function updateModelOutputRealtime(outputChunk) {
    modelOutputBuffer += outputChunk;
    let displayText = modelOutputBuffer;
    if (displayText.length > MAX_MODEL_OUTPUT_LENGTH) {
         displayText = "..." + displayText.slice(-MAX_MODEL_OUTPUT_LENGTH);
    }
    updateScrollingText(displayText);
    updateCallStatus('Assistant Responding...');
}

function updateScrollingText(text) {
    if (!elements.scrollingText || !elements.scrollingTextContainer) return;

    const sanitizedText = text.replace(/<\/?[^>]+(>|$)/g, "");

    // Ensure the container becomes visible
    elements.scrollingTextContainer.classList.add('visible');

    // To create a cross-fade, we fade out the old text first
    elements.scrollingText.classList.remove('visible');

    // After the fade-out, update the text and fade it back in
    setTimeout(() => {
        elements.scrollingText.textContent = sanitizedText;
        elements.scrollingText.classList.add('visible');
    }, 100); // Half the new, faster CSS transition time
}

export function stopScrollingText() {
    if (elements.scrollingTextContainer) {
        elements.scrollingTextContainer.classList.remove('visible');
    }
    // Also fade out the text itself
    if (elements.scrollingText) {
        elements.scrollingText.classList.remove('visible');
    }

    // Clear content after animations finish
    setTimeout(() => {
        if (elements.scrollingText) {
            elements.scrollingText.textContent = '';
        }
        modelOutputBuffer = '';
    }, 400); // Match the container's CSS transition duration
}

// --- Prompt Selection Functions --- (Remain the same)
export function populatePromptSelectionModal(predefinedList, customPromptMap) {
    if (!elements.predefinedPromptList || !elements.customPromptList) {
        console.error("UI Error: Prompt list elements not found.");
        return;
    }
    elements.predefinedPromptList.innerHTML = '';
    elements.customPromptList.innerHTML = '';

    predefinedList.forEach(promptFile => {
        const li = createPromptListItem(promptFile, `predefined-${promptFile}`, () => {
            actions.selectPredefinedPrompt && actions.selectPredefinedPrompt(promptFile);
            updateCallStatus(`Prompt: ${promptFile}`);
        });
        elements.predefinedPromptList.appendChild(li);
    });

    if (Object.keys(customPromptMap).length === 0) {
        const emptyItem = document.createElement('li');
        emptyItem.className = 'list-group-item text-muted';
        emptyItem.textContent = 'No custom prompts created yet';
        elements.customPromptList.appendChild(emptyItem);
    } else {
        Object.keys(customPromptMap).forEach(promptName => {
            const li = createPromptListItem(promptName, `custom-${promptName}`, () => {
                actions.selectCustomPrompt && actions.selectCustomPrompt(promptName);
                updateCallStatus(`Prompt: ${promptName}`);
            });
            elements.customPromptList.appendChild(li);
        });
    }
}

function createPromptListItem(text, idSuffix, onClick) {
    const listItem = document.createElement('li');
    listItem.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
    listItem.id = `prompt-item-${idSuffix}`;

    const textSpan = document.createElement('span');
    textSpan.textContent = text;

    const icon = document.createElement('i');
    icon.className = 'bi bi-check text-primary prompt-check-icon';
    icon.style.visibility = 'hidden';

    listItem.appendChild(textSpan);
    listItem.appendChild(icon);

    listItem.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.prompt-check-icon').forEach(el => {
            el.style.visibility = 'hidden';
            el.closest('.list-group-item')?.classList.remove('active');
        });
        icon.style.visibility = 'visible';
        listItem.classList.add('active');

        // Close sidebar on mobile after selection
        if (window.innerWidth < 768 && elements.sidebar?.classList.contains('show')) {
           const overlay = document.querySelector('.sidebar-overlay');
           const toggleIcon = elements.sidebarToggleBtnFloat?.querySelector('i');
           elements.sidebar.classList.remove('show');
           if(overlay) overlay.style.display = 'none';
           if (toggleIcon) {
                toggleIcon.classList.remove('bi-x-lg');
                toggleIcon.classList.add('bi-list');
           }
        }
        onClick();
    });
    return listItem;
}

// --- Chat History Functions --- (Remain the same)
export function renderChatHistoryList(sessions) {
    if (!elements.chatSessionList) {
        console.error("UI Error: Chat Session List element (#chat-session-list) not found.");
        return;
    }
    console.log(`UI: Rendering ${sessions.length} chat sessions.`);
    elements.chatSessionList.innerHTML = '';
    const exportBtn = elements.exportSessionsButton;
    const deleteBtn = elements.deleteSessionsButton;

    if (!sessions || sessions.length === 0) {
        const emptyItem = document.createElement('li');
        emptyItem.className = 'list-group-item text-center text-muted';
        emptyItem.textContent = 'No chat sessions available';
        elements.chatSessionList.appendChild(emptyItem);
        if (exportBtn) exportBtn.disabled = true;
        if (deleteBtn) deleteBtn.disabled = true;
        return;
    }

    sessions.forEach((session, index) => {
        const listItem = document.createElement('li');
        listItem.className = 'list-group-item';
        const itemContent = document.createElement('div');
        itemContent.className = 'd-flex justify-content-between align-items-center';
        const leftDiv = document.createElement('div');
        leftDiv.className = 'd-flex align-items-center text-truncate me-2';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'form-check-input me-2 session-checkbox';
        checkbox.value = index;
        checkbox.dataset.sessionId = session.id;
        checkbox.addEventListener('change', updateHistoryActionButtons);
        const promptDisplay = session.promptIdentifier || session.prompt || 'Unknown Prompt';
        const textContainer = document.createElement('div');
        textContainer.title = `${promptDisplay} (${session.id})`;

        const promptNameEl = document.createElement('div');
        promptNameEl.className = 'text-truncate';
        promptNameEl.innerHTML = `<strong>${promptDisplay}</strong>`;

        const sessionIdEl = document.createElement('div');
        sessionIdEl.innerHTML = `<small class="text-muted">(${session.id})</small>`;

        textContainer.appendChild(promptNameEl);
        textContainer.appendChild(sessionIdEl);

        leftDiv.appendChild(checkbox);
        leftDiv.appendChild(textContainer);
        const buttonGroup = document.createElement('div');
        buttonGroup.className = 'btn-group btn-group-sm flex-shrink-0';
        buttonGroup.appendChild(createButton('<i class="bi bi-eye"></i>', 'btn-outline-primary', 'View', () => actions.viewSession && actions.viewSession(index)));
        buttonGroup.appendChild(createButton('<i class="bi bi-play-fill"></i>', 'btn-outline-success', 'Resume', () => actions.resumeSession && actions.resumeSession(index)));
        buttonGroup.appendChild(createButton('<i class="bi bi-trash"></i>', 'btn-outline-danger', 'Delete', () => {
            if (confirm('Are you sure you want to delete this session?')) {
                actions.deleteSession && actions.deleteSession(index);
            }
        }));
        itemContent.appendChild(leftDiv);
        itemContent.appendChild(buttonGroup);
        listItem.appendChild(itemContent);
        elements.chatSessionList.appendChild(listItem);
    });
    updateHistoryActionButtons();
}

function createButton(innerHTML, classes, title, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `btn ${classes}`;
    button.innerHTML = innerHTML;
    button.title = title;
    button.addEventListener('click', onClick);
    return button;
}

function updateHistoryActionButtons() {
    const selectedCount = document.querySelectorAll('.session-checkbox:checked').length;
    if (elements.exportSessionsButton) elements.exportSessionsButton.disabled = selectedCount === 0;
    if (elements.deleteSessionsButton) elements.deleteSessionsButton.disabled = selectedCount === 0;
}

export function displayChatContentModal(session) {
    if (!elements.chatContentContainer || !elements.chatContentModal) return;
    elements.chatContentContainer.innerHTML = '';
    if (!session || !session.messages || session.messages.length === 0) {
        elements.chatContentContainer.innerHTML = '<p class="text-center text-muted">No messages in this session.</p>';
    } else {
        session.messages.forEach((message) => {
            if (message.role !== 'system' && typeof message.content === 'string') {
                const msgDiv = document.createElement('div');
                msgDiv.classList.add('message', message.role);
                msgDiv.textContent = message.content;
                elements.chatContentContainer.appendChild(msgDiv);
            }
        });
         elements.chatContentContainer.scrollTop = elements.chatContentContainer.scrollHeight;
    }
    elements.chatContentModal.show();
}

// --- Custom Prompt UI --- (Remain the same)
let currentEditingPrompt = { name: '', sections: [] };
let promptSortableInstance = null;

export function openCustomPromptEditor(promptName, promptSections) {
     if (!elements.customPromptModal || !elements.customPromptNameInput) return;
    currentEditingPrompt.name = promptName || '';
    currentEditingPrompt.sections = promptSections ? JSON.parse(JSON.stringify(promptSections)) : [];
    elements.customPromptNameInput.value = currentEditingPrompt.name;
    renderPromptSectionsUI();
    elements.customPromptModal.show();
}

function renderPromptSectionsUI() {
    if (!elements.promptSectionsContainer) return;
    const container = elements.promptSectionsContainer;
    container.innerHTML = '';
    if (currentEditingPrompt.sections.length === 0) {
        container.innerHTML = '<div class="alert alert-info">No sections added. Click "Add Section".</div>';
    } else {
        currentEditingPrompt.sections.forEach((section, index) => {
            const sectionElement = createSectionElementUI(section, index);
            container.appendChild(sectionElement);
        });
    }
    if (promptSortableInstance) promptSortableInstance.destroy();
    if (currentEditingPrompt.sections.length > 0) {
        promptSortableInstance = new Sortable(container, {
            animation: 150, handle: '.drag-handle', ghostClass: 'bg-light',
            onEnd: (evt) => {
                const { oldIndex, newIndex } = evt;
                if (oldIndex !== newIndex) {
                    const item = currentEditingPrompt.sections.splice(oldIndex, 1)[0];
                    currentEditingPrompt.sections.splice(newIndex, 0, item);
                    renderPromptSectionsUI();
                }
            }
        });
    }
}

function createSectionElementUI(section, index) {
    const div = document.createElement('div');
    div.className = 'prompt-section mb-3 p-3 border rounded bg-white shadow-sm';
    div.dataset.index = index;
    div.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
            <span class="drag-handle text-muted" style="cursor: move;" title="Drag to reorder"><i class="bi bi-grip-vertical fs-5"></i></span>
            <select class="form-select form-select-sm section-type ms-2" style="width: auto;">
                <option value="persona" ${section.type === 'persona' ? 'selected' : ''}>Persona</option>
                <option value="worldinfo" ${section.type === 'worldinfo' ? 'selected' : ''}>World Info</option>
                <option value="jailbreak" ${section.type === 'jailbreak' ? 'selected' : ''}>Jailbreak</option>
                <option value="custom" ${section.type === 'custom' ? 'selected' : ''}>Custom</option>
            </select>
            <button type="button" class="btn btn-sm btn-outline-danger remove-section ms-auto" title="Remove Section">
                <i class="bi bi-trash"></i>
            </button>
        </div>
        <textarea class="form-control section-content" rows="4" placeholder="Enter content for this section...">${sanitizeHTML(section.content || '')}</textarea>
    `;
    div.querySelector('.section-type').addEventListener('change', (e) => {
        const currentSectionDiv = e.target.closest('.prompt-section');
        const currentIndex = Array.from(currentSectionDiv.parentNode.children).indexOf(currentSectionDiv);
        if (currentIndex !== -1 && currentEditingPrompt.sections[currentIndex]) currentEditingPrompt.sections[currentIndex].type = e.target.value;
    });
    div.querySelector('.section-content').addEventListener('input', (e) => {
         const currentSectionDiv = e.target.closest('.prompt-section');
         const currentIndex = Array.from(currentSectionDiv.parentNode.children).indexOf(currentSectionDiv);
         if (currentIndex !== -1 && currentEditingPrompt.sections[currentIndex]) currentEditingPrompt.sections[currentIndex].content = e.target.value;
    });
    div.querySelector('.remove-section').addEventListener('click', (e) => {
        const currentSectionDiv = e.target.closest('.prompt-section');
        const currentIndex = Array.from(currentSectionDiv.parentNode.children).indexOf(currentSectionDiv);
         if (currentIndex !== -1) {
            currentEditingPrompt.sections.splice(currentIndex, 1);
            renderPromptSectionsUI();
         }
    });
    return div;
}

function handleAddPromptSection() {
    currentEditingPrompt.sections.push({ type: 'custom', content: '' });
    renderPromptSectionsUI();
    if (elements.promptSectionsContainer) elements.promptSectionsContainer.scrollTop = elements.promptSectionsContainer.scrollHeight;
}

function handleSaveCustomPrompt() {
    if (!elements.customPromptNameInput) return;
    const name = elements.customPromptNameInput.value.trim();
    if (!name) { showAlert('Please enter a name for the custom prompt.'); return; }
    if (currentEditingPrompt.sections.length === 0) { showAlert('Please add at least one section.'); return; }
    const isEmpty = currentEditingPrompt.sections.some(s => !s.content?.trim());
    if (isEmpty) { showAlert('Please ensure all sections have content.'); return; }
    if (actions.saveCustomPrompt) {
        actions.saveCustomPrompt(name, currentEditingPrompt.sections);
        elements.customPromptModal?.hide();
    }
}

function openManageCustomPromptsModal() {
    elements.manageCustomPromptsModal?.show();
}

export function renderManageCustomPromptsList(customPromptMap) {
     if (!elements.manageCustomPromptList) { console.error("UI Error: Manage Custom Prompt List element not found."); return; }
    const container = elements.manageCustomPromptList;
    container.innerHTML = '';
     if (Object.keys(customPromptMap).length === 0) {
         container.innerHTML = '<li class="list-group-item text-muted text-center">No custom prompts created yet.</li>';
         return;
     }
    Object.keys(customPromptMap).forEach(promptName => {
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = promptName;
        const buttonGroup = document.createElement('div');
        buttonGroup.className = 'btn-group btn-group-sm';
        buttonGroup.appendChild(createButton('<i class="bi bi-pencil"></i>', 'btn-outline-primary', 'Edit', () => {
            elements.manageCustomPromptsModal?.hide();
            actions.openEditCustomPrompt && actions.openEditCustomPrompt(promptName);
        }));
        buttonGroup.appendChild(createButton('<i class="bi bi-trash"></i>', 'btn-outline-danger', 'Delete', () => {
            if (confirm(`Are you sure you want to delete the custom prompt "${promptName}"?`)) {
                actions.deleteCustomPrompt && actions.deleteCustomPrompt(promptName);
            }
        }));
        li.appendChild(nameSpan);
        li.appendChild(buttonGroup);
        container.appendChild(li);
    });
}

// --- Action Handlers --- (Remain the same)
function handleExportSelectedSessions() {
    const selectedIndices = getSelectedSessionIndices();
    if (selectedIndices.length === 0) { showAlert('Please select at least one session to export.'); return; }
    actions.exportSelectedSessions && actions.exportSelectedSessions(selectedIndices);
}

function handleDeleteSelectedSessions() {
    const selectedIndices = getSelectedSessionIndices();
    if (selectedIndices.length === 0) { showAlert('Please select at least one session to delete.'); return; }
    if (confirm(`Are you sure you want to delete ${selectedIndices.length} selected session(s)? This action cannot be undone.`)) {
        actions.deleteSelectedSessions && actions.deleteSelectedSessions(selectedIndices);
    }
}

function getSelectedSessionIndices() {
    return Array.from(elements.chatSessionList?.querySelectorAll('.session-checkbox:checked') || [])
                .map(checkbox => parseInt(checkbox.value));
}

// --- Analysis Display Functions ---
export function displayAnalysis(htmlContent) {
    if (elements.analysisContent) {
        if (!htmlContent || htmlContent.trim() === '') {
            elements.analysisContent.innerHTML = '<p class="text-muted">No analysis results.</p>';
        } else {
            // Enhanced content handling for better text wrapping
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = htmlContent;
            
            // Process text nodes to ensure proper line breaks
            processTextNodes(tempDiv);
            
            // In a real app, use a library like DOMPurify
            elements.analysisContent.innerHTML = tempDiv.innerHTML;
            
            // Trigger reflow to ensure proper text wrapping
            elements.analysisContent.offsetHeight;
        }
    }
}

// Helper function to process text nodes for better wrapping
function processTextNodes(element) {
    const walker = document.createTreeWalker(
        element,
        NodeFilter.SHOW_TEXT,
        null,
        false
    );
    
    const textNodes = [];
    let node;
    
    while (node = walker.nextNode()) {
        textNodes.push(node);
    }
    
    textNodes.forEach(textNode => {
        if (textNode.textContent && textNode.textContent.trim()) {
            // Preserve intentional line breaks while allowing natural wrapping
            const text = textNode.textContent;
            
            // Only process if the text contains actual line breaks
            if (text.includes('\n')) {
                const lines = text.split('\n');
                const fragment = document.createDocumentFragment();
                
                lines.forEach((line, index) => {
                    if (line.trim()) {
                        fragment.appendChild(document.createTextNode(line));
                    }
                    if (index < lines.length - 1) {
                        fragment.appendChild(document.createElement('br'));
                    }
                });
                
                textNode.parentNode.replaceChild(fragment, textNode);
            }
        }
    });
}

export function showAnalysisLoading(show) {
    if (elements.analysisLoadingOverlay) {
        elements.analysisLoadingOverlay.style.display = show ? 'flex' : 'none';
    }
}

// --- Helper Functions --- (Remain the same)
export function triggerDownload(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'download.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export function showAlert(message, type = 'danger') {
    const toastContainer = document.querySelector('.toast-container') || createToastContainer();
    const toastEl = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-success' : type === 'warning' ? 'bg-warning text-dark' : 'bg-danger';
    toastEl.className = `toast align-items-center text-white ${bgColor} border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.setAttribute('aria-live', 'assertive');
    toastEl.setAttribute('aria-atomic', 'true');
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${message}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    `;
    toastContainer.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 5000 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => { toastEl.remove(); });
}

function createToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        container.style.zIndex = '1080';
        document.body.appendChild(container);
    }
    return container;
}

// --- Settings Modal Functions ---

function populateSettingsModal(config) {
    console.log("populateSettingsModal called with config:", JSON.stringify(config, null, 2));
    if (!elements.assistantSettingsContainer) {
        console.error("Assistant settings container not found!");
        return;
    }
    const container = elements.assistantSettingsContainer;
    container.innerHTML = ''; // Clear previous content

    const form = document.createElement('form');
    form.id = 'assistant-settings-form';

    // Recursive function to build the form
    buildForm(config, form, '');

    container.appendChild(form);

    // Populate presets
    const presets = actions.getPresets ? actions.getPresets() : {};
    populatePresetSelector(presets);
}

export function populatePresetSelector(presets, selectedPreset = '') {
    if (!elements.configPresetSelect) return;
    const select = elements.configPresetSelect;

    select.innerHTML = '<option value="">-- Select or type new preset --</option>'; // Reset

    for (const name in presets) {
        if (Object.hasOwnProperty.call(presets, name)) {
            const option = document.createElement('option');
            option.value = name;
            option.textContent = name;
            select.appendChild(option);
        }
    }

    if (selectedPreset && presets[selectedPreset]) {
        select.value = selectedPreset;
        elements.deletePresetButton.style.display = 'inline-block';
    } else {
        elements.deletePresetButton.style.display = 'none';
    }
}

function buildForm(obj, parentElement, prefix = '') {
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const value = obj[key];
            const fullKey = prefix ? `${prefix}.${key}` : key;
            const metadata = configMetadata[fullKey];

            // Skip fields that are not in the metadata or are complex objects/arrays
            if (!metadata || (typeof value === 'object' && value !== null && !Array.isArray(value))) {
                 if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                    // Recursively build forms for nested objects that might contain configurable fields
                    buildForm(value, parentElement, fullKey);
                }
                continue;
            }

            const { label, description, controlType, min, max, step, level } = metadata;
            const id = fullKey.replace(/\./g, '-');

            const formGroup = document.createElement('div');
            formGroup.className = 'mb-3';
            if (level === 'expert') {
                formGroup.classList.add('expert-setting');
            }

            let control;
            switch (controlType) {
                case 'checkbox':
                    control = createCheckbox(id, label, value, description);
                    break;
                case 'slider':
                    control = createSlider(id, label, value, description, min, max, step);
                    break;
                case 'number':
                    control = createInputField(id, label, value, 'number', description);
                    break;
                case 'text':
                    control = createInputField(id, label, value, 'text', description);
                    break;
                default:
                    // Don't render a control if the type is unknown
                    continue;
            }
            
            if (control) {
                 formGroup.appendChild(control);
                 parentElement.appendChild(formGroup);
            }
        }
    }
}

function createInputField(id, labelText, value, type, description) {
    const wrapper = document.createElement('div');
    const label = document.createElement('label');
    label.htmlFor = id;
    label.className = 'form-label';
    label.textContent = labelText;

    const input = document.createElement('input');
    input.type = type;
    input.id = id;
    input.name = id;
    input.className = 'form-control';
    input.value = value;
    if (type === 'number') input.step = 'any';
    
    wrapper.appendChild(label);
    wrapper.appendChild(input);

    if (description) {
        const desc = document.createElement('div');
        desc.className = 'form-text';
        desc.textContent = description;
        wrapper.appendChild(desc);
    }
    return wrapper;
}

function createCheckbox(id, labelText, value, description) {
    const wrapper = document.createElement('div');
    wrapper.className = 'form-check';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.name = id;
    input.className = 'form-check-input';
    input.checked = value;

    const label = document.createElement('label');
    label.htmlFor = id;
    label.className = 'form-check-label';
    label.textContent = labelText;

    wrapper.appendChild(input);
    wrapper.appendChild(label);

    if (description) {
        const desc = document.createElement('div');
        desc.className = 'form-text text-muted';
        desc.textContent = description;
        // Indent it slightly to associate with the checkbox
        desc.style.marginLeft = '1.5em';
        wrapper.appendChild(desc);
    }
    return wrapper;
}

function createSlider(id, labelText, value, description, min = 0, max = 1, step = 0.05) {
    const wrapper = document.createElement('div');
    
    const label = document.createElement('label');
    label.htmlFor = id;
    label.className = 'form-label';
    label.textContent = `${labelText}: `;
    
    const valueSpan = document.createElement('span');
    valueSpan.id = `${id}-value`;
    valueSpan.textContent = value;
    label.appendChild(valueSpan);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.id = id;
    slider.name = id;
    slider.className = 'form-range';
    slider.min = min;
    slider.max = max;
    slider.step = step;
    slider.value = value;

    slider.addEventListener('input', () => {
        valueSpan.textContent = slider.value;
    });
    
    wrapper.appendChild(label);
    wrapper.appendChild(slider);

    if (description) {
        const desc = document.createElement('div');
        desc.className = 'form-text';
        desc.textContent = description;
        wrapper.appendChild(desc);
    }
    return wrapper;
}


// --- API Key Modal Functions ---
export function showApiKeyModal() {
   // This modal is now part of the main settings modal.
   // We ensure the correct accordion tab is shown.
   elements.settingsModal?.show();
   const apiKeyCollapse = document.getElementById('apiKeyCollapse');
   if (apiKeyCollapse) {
       const bsCollapse = new bootstrap.Collapse(apiKeyCollapse, {
           toggle: true
       });
   }
   const assistantSettingsCollapse = document.getElementById('assistantSettingsCollapse');
   if (assistantSettingsCollapse) {
        const bsCollapse = new bootstrap.Collapse(assistantSettingsCollapse, {
            toggle: false
        });
        assistantSettingsCollapse.classList.remove('show');
   }
}
 
export function hideApiKeyModal() {
   elements.settingsModal?.hide();
}
 
export function getApiKeyValue() {
   return elements.apiKeyInput?.value;
}
 
export function setApiKeyValue(key) {
   if (elements.apiKeyInput) {
       elements.apiKeyInput.value = key;
   }
}
 
// --- Loading Overlay Functions ---
export function showLoading(show) {
    if (elements.loadingOverlay) {
        if (show) {
            elements.loadingOverlay.style.display = 'flex';
            setTimeout(() => {
                elements.loadingOverlay.style.opacity = '1';
            }, 10); // Delay to allow display change to register before transition
        } else {
            elements.loadingOverlay.style.opacity = '0';
            setTimeout(() => {
                elements.loadingOverlay.style.display = 'none';
            }, 300); // Match the transition duration in CSS
        }
    }
}

function sanitizeHTML(str) {
   const temp = document.createElement('div');
   temp.textContent = str;
   return temp.innerHTML;
}

// --- Analysis Settings Modal ---

function populateAnalysisSettingsModal(config) {
    const form = document.getElementById('analysis-settings-form');
    if (!form || !config) return;

    form.querySelector('#analysis-enabled-toggle').checked = config.enabled;
    form.querySelector('#analysis-api-url-input').value = config.providerConfig?.url || '';
    form.querySelector('#analysis-api-key-input').value = config.apiKey;
    form.querySelector('#analysis-model-input').value = config.model;

    // Set strategy checkboxes
    const strategies = config.activeStrategies || [];
    form.querySelectorAll('input[type="checkbox"][id^="strategy-"]').forEach(checkbox => {
        checkbox.checked = strategies.includes(checkbox.value);
    });
}

function getAnalysisConfigFromForm() {
    const form = document.getElementById('analysis-settings-form');
    if (!form) return {};

    const activeStrategies = Array.from(form.querySelectorAll('input[type="checkbox"][id^="strategy-"]:checked'))
                                  .map(cb => cb.value);

    return {
        enabled: form.querySelector('#analysis-enabled-toggle').checked,
        apiKey: form.querySelector('#analysis-api-key-input').value,
        model: form.querySelector('#analysis-model-input').value,
        providerConfig: {
            url: form.querySelector('#analysis-api-url-input').value,
        },
        activeStrategies: activeStrategies,
        // 'provider' is now fixed to 'generic'
        provider: 'generic',
    };
}