import { fetchAuthSession } from "aws-amplify/auth";
import { appSyncEndpoint } from "@/lib/aws";

const SEND_MESSAGE = `
  mutation SendMessage($input: ChatInput!) {
    sendMessage(input: $input) {
      reply
    }
  }
`;

interface SendMessageResponse {
  data?: {
    sendMessage?: {
      reply?: unknown;
    };
  };
  errors?: Array<{ message?: string }>;
}

function isSendMessageResponse(value: unknown): value is SendMessageResponse {
  return typeof value === "object" && value !== null;
}

export async function sendChatMessage(message: string): Promise<string> {
  if (!appSyncEndpoint) {
    throw new Error("Cloud chat is not configured.");
  }

  const session = await fetchAuthSession();
  const token = session.tokens?.idToken?.toString();
  if (!token) {
    throw new Error("Sign in is required to use cloud chat.");
  }

  const response = await fetch(appSyncEndpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: token,
    },
    body: JSON.stringify({
      query: SEND_MESSAGE,
      variables: { input: { message } },
    }),
  });

  if (!response.ok) {
    throw new Error("The chat service could not provide a response.");
  }

  const payload: unknown = await response.json();
  if (!isSendMessageResponse(payload) || payload.errors?.length) {
    throw new Error("The chat service could not provide a response.");
  }

  const reply = payload.data?.sendMessage?.reply;
  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("The chat service returned an invalid response.");
  }

  return reply;
}
