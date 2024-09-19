// vapiService.js
import Vapi from '@vapi-ai/web';

let vapiInstance = null;
let currentAssistantConfig = null;
let isCallActive = false;

// Callbacks/Event Emitters for other modules
const listeners = {
    'call-start': [],
    'call-end': [],
    'speech-start': [],
    'speech-end': [],
    'volume-level': [],
    'message': [],
    'error': [],
};

function notify(eventName, data) {
    if (listeners[eventName]) {
        listeners[eventName].forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`VapiService: Error in ${eventName} listener:`, error);
            }
        });
    }
}

export function initializeVapi(apiKey, assistantConfig) {
    if (!vapiInstance) {
        try {
            if (!apiKey) {
                 throw new Error("VAPI_API_KEY is missing.");
            }
            vapiInstance = new Vapi(apiKey);
            currentAssistantConfig = { ...assistantConfig }; // Store the config
            setupVapiEventHandlers();
            console.log("VapiService: Initialized successfully");
        } catch (error) {
            console.error("VapiService: Error initializing Vapi:", error);
            // Propagate error to UI if possible, e.g., via a specific event or callback
            notify('error', new Error(`Vapi Initialization Failed: ${error.message}`));
            throw error; // Re-throw for main.js or global handler
        }
    }
    return vapiInstance;
}

export function updateAssistant(newConfig) {
    if (isCallActive) {
        console.warn("VapiService: Cannot update assistant during an active call.");
        notify('error', new Error("Cannot update assistant during an active call."));
        return;
    }
    currentAssistantConfig = newConfig;
    console.log("VapiService: Assistant configuration updated.", currentAssistantConfig);
}

function setupVapiEventHandlers() {
    if (!vapiInstance) return; // Should not happen if initialized correctly

    vapiInstance.on("call-start", () => {
        console.log("VapiService: Event 'call-start'");
        isCallActive = true;
        notify('call-start');
    });

    vapiInstance.on("call-end", () => {
        console.log("VapiService: Event 'call-end'");
        isCallActive = false;
        notify('call-end');
    });

    vapiInstance.on("speech-start", () => {
        // console.log("VapiService: Event 'speech-start'"); // Can be noisy
        notify('speech-start');
    });

    vapiInstance.on("speech-end", () => {
        // console.log("VapiService: Event 'speech-end'"); // Can be noisy
        notify('speech-end');
    });

    vapiInstance.on("volume-level", (volume) => {
        // Notify throttled if needed, but passing raw data is fine
        notify('volume-level', volume);
    });

    vapiInstance.on("message", (message) => {
        // Selective logging
        if (message.type !== 'model-output') {
             console.log("VapiService: Event 'message', type:", message.type);
        }
        notify('message', message);
    });

    vapiInstance.on("error", (e) => {
        console.error("VapiService: Event 'error'", e);
        // Potentially map Vapi errors to more user-friendly messages
        let errorMessage = e.message || 'An unknown Vapi error occurred.';
        // If it's a structured error, extract details
        if (typeof e === 'object' && e !== null && e.error) {
           errorMessage = e.error.message || errorMessage;
        }
        notify('error', new Error(errorMessage)); // Notify with standardized Error object
        // If a critical error occurs during a call, ensure call state is reset
        if (isCallActive) {
            console.warn("VapiService: Forcing call end state due to error during active call.");
            isCallActive = false;
            notify('call-end'); // Notify UI to reset
        }
    });
}

export function startCall() {
    if (!vapiInstance) {
        const error = new Error("Vapi not initialized");
        console.error("VapiService:", error.message);
        return Promise.reject(error);
    }
     if (!currentAssistantConfig) {
        const error = new Error("Assistant configuration is missing");
        console.error("VapiService:", error.message);
        return Promise.reject(error);
    }

    if (isCallActive) {
        console.warn("VapiService: Call already active.");
        return Promise.resolve(); // Indicate success as call is already running
    }

    console.log("VapiService: Starting call with config:", JSON.stringify(currentAssistantConfig));

    // Ensure isCallActive is false before starting
    isCallActive = false;

    return vapiInstance.start(currentAssistantConfig)
        .then(() => {
            console.log("VapiService: Call start command successful via API");
            // Vapi's 'call-start' event should set isCallActive = true
            // Adding a small check just in case
            setTimeout(() => {
                if (!isCallActive) {
                     console.warn("VapiService: 'call-start' event potentially missed, forcing state.");
                     isCallActive = true;
                     notify('call-start');
                }
            }, 500);
        })
        .catch(error => {
            console.error("VapiService: Error starting call:", error);
            isCallActive = false; // Ensure state is correct on error
            notify('error', new Error(`Failed to start call: ${error.message || error}`)); // Notify listeners
            throw error; // Re-throw for main logic to handle if needed
        });
}

export function stopCall() {
    if (vapiInstance && isCallActive) {
        console.log("VapiService: Stopping call.");
        try {
            vapiInstance.stop();
            // 'call-end' event *should* fire. We rely on that primarily.
            // Add a failsafe timeout just in case the event doesn't fire.
            setTimeout(() => {
                if (isCallActive) { // If state hasn't been updated by the event
                    console.warn("VapiService: 'call-end' event potentially missed after stop(), forcing state update.");
                    isCallActive = false;
                    notify('call-end'); // Manually notify if event missed
                }
            }, 1500); // Give Vapi 1.5 seconds to fire the event
        } catch (error) {
            console.error("VapiService: Error calling vapi.stop():", error);
            isCallActive = false; // Force state update on error
            notify('error', new Error(`Error stopping call: ${error.message || error}`));
            notify('call-end'); // Ensure UI resets
        }
    } else if (vapiInstance && !isCallActive) {
         console.log("VapiService: Attempted to stop call, but no call is active.");
    } else {
        console.error("VapiService: Cannot stop call, Vapi not initialized.");
    }
}


export function sendMessage(messagePayload) {
    if (vapiInstance && isCallActive) {
        // console.log("VapiService: Sending message:", messagePayload.type); // Can be noisy
        return Promise.resolve(vapiInstance.send(messagePayload))
            .catch(error => {
                console.error("VapiService: Error sending message:", error);
                notify('error', new Error(`Failed to send message: ${error.message || error}`));
                throw error;
            });
    } else {
        const errorMsg = "Cannot send message, no active call or Vapi not ready.";
        console.error("VapiService:", errorMsg);
        return Promise.reject(new Error(errorMsg));
    }
}

export function getIsCallActive() {
    return isCallActive;
}

// Function to add listeners
export function on(eventName, callback) {
    if (listeners[eventName]) {
        listeners[eventName].push(callback);
    } else {
        console.warn(`VapiService: Attempted to listen for unknown event type: ${eventName}`);
    }
}

// Function to remove listeners (optional, but good practice for complex scenarios)
export function off(eventName, callback) {
    if (listeners[eventName]) {
        listeners[eventName] = listeners[eventName].filter(cb => cb !== callback);
    }
}

// Send jailbreak message
export function sendJailbreakMessage() {
    return fetch(`/jailbreak.txt`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error ${response.status} loading jailbreak.txt`);
            }
            return response.text();
        })
        .then(prompt => {
            if (!prompt) {
                throw new Error("Jailbreak prompt file is empty.");
            }
            console.log(`VapiService: Sending jailbreak prompt (${prompt.length} chars).`);
            return sendMessage({
                type: "add-message",
                message: { role: "user", content: prompt },
            });
        })
        .catch(error => {
            console.error(`VapiService: Error loading/sending jailbreak prompt:`, error);
            // Notify UI about the specific failure
             notify('error', new Error(`Jailbreak failed: ${error.message}`));
            throw error; // Re-throw if needed elsewhere
        });
}