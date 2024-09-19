// config-metadata.js

export const configMetadata = {
    "hipaaEnabled": {
        label: "HIPAA Enabled",
        description: "Enable HIPAA compliance for the assistant.",
        controlType: "checkbox",
        level: "expert"
    },
    // Model Settings
    "model.provider": {
        label: "Model Provider",
        description: "The AI model provider (e.g., 'anthropic', 'openai').",
        controlType: "text",
        level: "basic"
    },
    "model.model": {
        label: "Model Name",
        description: "The specific model to use from the selected provider.",
        controlType: "text",
        level: "basic"
    },
    "model.temperature": {
        label: "Temperature",
        description: "Controls randomness. Higher values (e.g., 0.8) make output more random, while lower values (e.g., 0.2) make it more deterministic.",
        controlType: "slider",
        min: 0,
        max: 1,
        step: 0.05,
        level: "basic"
    },
    "model.maxTokens": {
        label: "Max Tokens",
        description: "The maximum number of tokens to generate in the response.",
        controlType: "number",
        level: "expert"
    },
        "model.emotionRecognitionEnabled": {
        label: "Enable Emotion Recognition",
        description: "Allows the model to recognize and respond to emotional cues.",
        controlType: "checkbox",
        level: "expert"
    },
    // Voice Settings
    "voice.provider": {
        label: "Voice Provider",
        description: "The text-to-speech provider (e.g., '11labs').",
        controlType: "text",
        level: "basic"
    },
    "voice.model": {
        label: "Voice Model",
        description: "The specific voice model to use.",
        controlType: "text",
        level: "basic"
    },
    "voice.voiceId": {
        label: "Voice ID",
        description: "The specific voice to use from the selected provider.",
        controlType: "text",
        level: "basic"
    },
    "voice.stability": {
        label: "Voice Stability",
        description: "Controls the stability and consistency of the voice. Higher values mean more stable.",
        controlType: "slider",
        min: 0,
        max: 1,
        step: 0.05,
        level: "expert"
    },
    "voice.similarityBoost": {
        label: "Similarity Boost",
        description: "Boosts the similarity of the generated voice to the original. Higher values increase similarity.",
        controlType: "slider",
        min: 0,
        max: 1,
        step: 0.05,
        level: "expert"
    },
    "voice.useSpeakerBoost": {
        label: "Use Speaker Boost",
        description: "Enhances the clarity and quality of the speaker's voice.",
        controlType: "checkbox",
        level: "basic"
    },

    // Transcriber Settings
    "transcriber.provider": {
        label: "Transcriber Provider",
        description: "The transcription service provider (e.g., 'deepgram').",
        controlType: "text",
        level: "basic"
    },
    "transcriber.model": {
        label: "Transcriber Model",
        description: "The model used for transcription.",
        controlType: "text",
        level: "basic"
    },
    "transcriber.language": {
        label: "Transcriber Language",
        description: "The language for transcription.",
        controlType: "text",
        level: "basic"
    },

    // Call & Other Settings
    "silenceTimeoutSeconds": {
        label: "Silence Timeout (seconds)",
        description: "The number of seconds of silence before the call is automatically ended.",
        controlType: "number",
        level: "expert"
    },
    "maxDurationSeconds": {
        label: "Max Call Duration (seconds)",
        description: "The maximum duration of the call in seconds.",
        controlType: "number",
        level: "expert"
    },
    "backchannelingEnabled": {
        label: "Enable Backchanneling",
        description: "Allows the assistant to provide verbal feedback (e.g., 'uh-huh', 'I see') while the user is speaking.",
        controlType: "checkbox",
        level: "expert"
    },

    "firstMessage": {
        label: "First Message",
        description: "The first message the assistant speaks.",
        controlType: "textarea",
        level: "expert"
    },
    "firstMessageMode": {
        label: "First Message Mode",
        description: "Controls how the first message is handled.",
        controlType: "text",
        level: "expert"
    },
    "recordingEnabled": {
        label: "Enable Recording",
        description: "Enable recording of the conversation.",
        controlType: "checkbox",
        level: "expert"
    },
    "endCallFunctionEnabled": {
        label: "Enable End Call Function",
        description: "Allow the assistant to end the call programmatically.",
        controlType: "checkbox",
        level: "expert"
    },
    "backgroundSound": {
        label: "Background Sound",
        description: "Set a background sound for the call (e.g., 'off', 'office').",
        controlType: "text",
        level: "expert"
    },
    "modelOutputInMessagesEnabled": {
        label: "Model Output in Messages",
        description: "Include model output in message events.",
        controlType: "checkbox",
        level: "expert"
    },
    "transcriber.keywords": {
        label: "Transcriber Keywords",
        description: "Keywords to improve transcription accuracy (comma-separated).",
        controlType: "textarea",
        level: "expert"
    },
    "model.tools": {
        label: "Model Tools",
        description: "Tools available to the model (JSON format).",
        controlType: "textarea",
        level: "expert"
    },    
    "voice.enableSsmlParsing": {
        label: "Enable SSML Parsing",
        description: "Enable parsing of Speech Synthesis Markup Language.",
        controlType: "checkbox",
        level: "expert"
    },
    "voice.inputReformattingEnabled": {
        label: "Enable Input Reformatting",
        description: "Reformat input text for better synthesis.",
        controlType: "checkbox",
        level: "expert"
    },
    "voice.language": {
        label: "Voice Language",
        description: "The language of the voice.",
        controlType: "text",
        level: "expert"
    },
    "voice.chunkPlan.minCharacters": {
        label: "Min Characters for Chunking",
        description: "Minimum characters before generating a voice chunk.",
        controlType: "number",
        level: "expert"
    },
    "voice.chunkPlan.formatPlan.enabled": {
        label: "Enable Chunk Format Plan",
        description: "Enable the format plan for voice chunking.",
        controlType: "checkbox",
        level: "expert"
    },

    // Start Speaking Plan Settings
    "startSpeakingPlan.waitSeconds": {
        label: "Start Speaking Wait (s)",
        description: "Seconds to wait before the assistant starts speaking.",
        controlType: "number",
        step: 0.1,
        level: "expert"
    },
    "startSpeakingPlan.smartEndpointingEnabled": {
        label: "Enable Smart Endpointing",
        description: "Enable smart endpointing for transcription.",
        controlType: "checkbox",
        level: "expert"
    },
    "startSpeakingPlan.transcriptionEndpointingPlan.onPunctuationSeconds": {
        label: "Endpoint on Punctuation (s)",
        description: "Seconds to wait after punctuation before considering speech ended.",
        controlType: "number",
        step: 0.05,
        level: "expert"
    },
    "startSpeakingPlan.transcriptionEndpointingPlan.onNoPunctuationSeconds": {
        label: "Endpoint on No Punctuation (s)",
        description: "Seconds of silence with no punctuation to consider speech ended.",
        controlType: "number",
        step: 0.1,
        level: "expert"
    },
    "startSpeakingPlan.transcriptionEndpointingPlan.onNumberSeconds": {
        label: "Endpoint on Number (s)",
        description: "Seconds to wait after a number before considering speech ended.",
        controlType: "number",
        step: 0.1,
        level: "expert"
    },

    // Stop Speaking Plan Settings
    "stopSpeakingPlan.numWords": {
        label: "Stop Speaking Word Count",
        description: "Number of words to wait for before stopping speech.",
        controlType: "number",
        level: "expert"
    },
    "stopSpeakingPlan.voiceSeconds": {
        label: "Stop Speaking Voice (s)",
        description: "Seconds of voice activity to wait for before stopping.",
        controlType: "number",
        step: 0.1,
        level: "expert"
    },
    "stopSpeakingPlan.backoffSeconds": {
        label: "Stop Speaking Backoff (s)",
        description: "Seconds to back off before stopping speech.",
        controlType: "number",
        level: "expert"
    }
};