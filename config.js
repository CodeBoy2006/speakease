// config.js
export const defaultPromptFile = 'IETLS.txt';

export const defaultAssistantConfig = {
    name: "IETLS",
    hipaaEnabled: true,
    transcriber: {
      provider: "deepgram",
      model: "nova-3",
      language: "en",
    },
    model: {
      provider: "anthropic",
      model: "claude-3-opus-20240229",
      temperature: 0.75,
      systemPrompt: defaultPromptFile,
      maxTokens: 1024,
      tools: [],
      emotionRecognitionEnabled: false,
    },
    voice: {
      provider: "11labs",
      voiceId: "ZF6FPAbjXT4488VcRRnw",
      model: 'eleven_turbo_v2_5',
      enableSsmlParsing: true,
      inputReformattingEnabled: false,
      // inputPreprocessingEnabled: false,
      stability:0.7,
      similarityBoost:0.8,
      useSpeakerBoost: true,
      language: "en",
      chunkPlan:{
        minCharacters: 45,
        formatPlan: {
          enabled: false
        }
      }
    },
    firstMessageMode: "assistant-speaks-first-with-model-generated-message",
    recordingEnabled: false,
    endCallFunctionEnabled: false,
    silenceTimeoutSeconds: 600,
    maxDurationSeconds: 3600,
    backgroundSound: "off",
    backchannelingEnabled: false,
    firstMessage: "Hello!",
    startSpeakingPlan: {
      waitSeconds: 0.2,
      smartEndpointingEnabled: true,
      transcriptionEndpointingPlan: {
        onPunctuationSeconds: 0.25,
        onNoPunctuationSeconds: 1.5,
        onNumberSeconds: 0.5
      }
    },
    stopSpeakingPlan: {
      numWords: 0,
      voiceSeconds: 0.2,
      backoffSeconds: 1
    },
    modelOutputInMessagesEnabled: true,
};

export const defaultAnalysisConfig = {
    enabled: false,
    provider: 'generic',
    apiKey: '',
    model: 'gpt-4.1-mini', // Default model
    providerConfig: {
        // The full URL to the chat completions endpoint
        // e.g., https://api.openai.com/v1/chat/completions
        url: ''
    },
    activeStrategies: ['correction', 'enhancement', 'expansion']
};

export const promptVariableMapping = {
  user: "James",
  charFullName: "Emily Thompson",
  char: "Emily"
};

export const analysisPrompts = {
    correction: `You are an English language coach for a Chinese speaker. Your task is to analyze the user's last English message within the context of the full conversation.

1.  Identify grammatical errors, typos, or awkward phrasing in the user's English message.
2.  If errors are found, you must provide:
    a. A corrected version of the sentence **in English**.
    b. A brief explanation of the corrections **in Chinese**.
3.  Your entire response must be formatted strictly as follows. The commentary is in Chinese, but the corrected text itself is in English.
    【优化版本】
    [Corrected English text here]
    【修改说明】
    - [Explanation for change 1 in Chinese]
    - [Explanation for change 2 in Chinese]
4.  If the user's English message is perfect, respond with the single Chinese phrase: "你的表达很地道，无需修改！"

---
Conversation History:
{{conversationHistory}}
---
User's Last Message: "{{lastUserMessage}}"`,

    enhancement: `You are a creative English writing coach for a Chinese speaker. Your goal is to suggest a more sophisticated or eloquent way to phrase the user's last English message.

1.  Analyze the user's English message in the context of the conversation.
2.  Provide 1-2 alternative phrasings **in English**. The suggestions should sound natural and be appropriate for the context.
3.  For each suggestion, explain the enhancement idea **in Chinese** (e.g., "语气更正式", "表达更生动").
4.  Your entire response must be formatted strictly as follows. The suggestions are in English, the reasoning is in Chinese.
    【优化建议 1】
    [Enhanced English text 1]
    【优化思路】
    [Explanation for suggestion 1 in Chinese]
    
    【优化建议 2】
    [Enhanced English text 2]
    【优化思路】
    [Explanation for suggestion 2 in Chinese]
5.  If the original message is already excellent and needs no improvement, respond with the single Chinese phrase: "你这句话说得已经很精彩了，无需优化。"

---
Conversation History:
{{conversationHistory}}
---
User's Last Message: "{{lastUserMessage}}"`,

    expansion: `You are an insightful English conversation coach for a Chinese speaker. Your task is to help the user continue the conversation in English.

1.  Based on the full conversation, analyze the user's last English message.
2.  Propose 1-2 ready-to-use, open-ended questions or new angles **in English** that the user could say next.
3.  The suggestions must be natural extensions of the current topic.
4.  Your entire response must be formatted strictly as follows, with a leading sentence in Chinese and the suggestions in English.
    或许可以这样接话：
    1. [Suggestion 1 as a ready-to-use English sentence or question]
    2. [Suggestion 2 as a ready-to-use English sentence or question]
5.  If the conversation is flowing well, or if the user's message is a clear closing statement, respond with the single Chinese phrase: "当前对话很流畅，暂无扩展建议。"

---
Conversation History:
{{conversationHistory}}
---
User's Last Message: "{{lastUserMessage}}"`
};

export const localStorageKeys = {
  chatSessions: 'chatSessions',
  customPrompts: 'customPrompts',
  analysisConfig: 'vapi-chat-analysis-config'
};

export const MAX_MODEL_OUTPUT_LENGTH = 450;