import assert from "node:assert/strict";
import test from "node:test";
import { createHandler } from "./index.mjs";

test("sends only the current message to Bedrock and returns its reply", async () => {
  let commandInput;
  const handler = createHandler({
    modelId: "test-model",
    bedrockClient: {
      async send(command) {
        commandInput = command.input;
        return {
          output: {
            message: { content: [{ text: "A brief supportive response." }] },
          },
        };
      },
    },
  });

  const result = await handler({ message: "I feel worried." }, { awsRequestId: "test" });

  assert.equal(result.reply, "A brief supportive response.");
  assert.deepEqual(commandInput.messages, [
    { role: "user", content: [{ text: "I feel worried." }] },
  ]);
  assert.equal(commandInput.inferenceConfig.maxTokens, 300);
});

test("reports API status without invoking Bedrock", async () => {
  const handler = createHandler({
    modelId: "test-model",
    bedrockClient: {
      async send() {
        assert.fail("Bedrock should not be invoked for the status operation.");
      },
    },
  });

  assert.equal(await handler({ operation: "status" }), "available");
});

test("rejects empty and oversized messages before invoking Bedrock", async () => {
  let invoked = false;
  const handler = createHandler({
    modelId: "test-model",
    bedrockClient: {
      async send() {
        invoked = true;
        return {};
      },
    },
  });

  await assert.rejects(() => handler({ message: "  " }), /message is required/i);
  await assert.rejects(
    () => handler({ message: "x".repeat(2001) }),
    /2000 characters or fewer/,
  );
  assert.equal(invoked, false);
});

test("returns a generic error when Bedrock fails", async () => {
  const handler = createHandler({
    modelId: "test-model",
    bedrockClient: {
      async send() {
        throw new Error("sensitive provider detail");
      },
    },
  });

  await assert.rejects(
    () => handler({ message: "Please help." }, { awsRequestId: "test" }),
    /temporarily unavailable/,
  );
});
