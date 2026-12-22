import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_REPLY_TOKENS = 300;
const client = new BedrockRuntimeClient({ maxAttempts: 1 });

const systemPrompt = `You are a supportive wellness conversation assistant, not a clinician, therapist, diagnostic tool, or emergency service.
Do not diagnose, assess suicide risk, recommend medication changes, claim confidentiality, or say that help has been contacted.
Do not present grounding suggestions as treatment. Encourage users to speak with a qualified healthcare professional for clinical concerns.
If a user says they may be in immediate danger, state that you cannot assess or monitor emergencies. In the United States, suggest calling or texting 988; for immediate danger suggest calling 911. Outside the United States, suggest contacting local emergency services.
Use calm, nonjudgmental language. Keep the response concise.`;

export function createHandler({ bedrockClient, modelId }) {
  return async (event, context) => {
    if (event?.operation === "status") {
      return "available";
    }

    const message = event?.message;
    if (typeof message !== "string" || !message.trim()) {
      throw new Error("A message is required.");
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw new Error(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
    }
    if (!modelId) {
      throw new Error("The chat service is not configured.");
    }

    try {
      const response = await bedrockClient.send(new ConverseCommand({
        modelId,
        system: [{ text: systemPrompt }],
        messages: [{ role: "user", content: [{ text: message.trim() }] }],
        inferenceConfig: {
          maxTokens: MAX_REPLY_TOKENS,
          temperature: 0.3,
        },
      }));

      const reply = response.output?.message?.content
        ?.find((part) => typeof part.text === "string")?.text;
      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("The model returned an empty response.");
      }

      return { reply: reply.trim() };
    } catch (error) {
      console.error(JSON.stringify({
        event: "bedrock_chat_failed",
        requestId: context?.awsRequestId ?? "unknown",
        errorName: error instanceof Error ? error.name : "UnknownError",
      }));
      throw new Error("The chat service is temporarily unavailable.");
    }
  };
}

export const handler = createHandler({
  bedrockClient: client,
  modelId: process.env.BEDROCK_MODEL_ID,
});
