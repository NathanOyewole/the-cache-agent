import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  HumanMessage,
  AIMessage,
  SystemMessage,
  ToolMessage,
  BaseMessage,
} from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import * as z from "zod";

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-1.5-flash", // FIXED: Changed 'modelName' to 'model'
  apiKey: process.env.GOOGLE_API_KEY,
  temperature: 0.7,
});

const searchCache = tool(
  async ({ query }) => {
    return `Found 3 fragments related to "${query}" in your cache.`;
  },
  {
    name: "search_cache",
    description: "Search the user's previously stored thoughts.",
    schema: z.object({ query: z.string() }),
  },
);

const modelWithTools = llm.bindTools([searchCache]);
const history: BaseMessage[] = [];

export default {
  async invoke({ message }: { message: string }) {
    history.push(new HumanMessage(message));

    const systemPrompt = new SystemMessage("You are THE // CACHE.");

    let response = await modelWithTools.invoke([systemPrompt, ...history]);

    // Loop to handle tool calls
    while (response.tool_calls && response.tool_calls.length > 0) {
      history.push(response);

      for (const toolCall of response.tool_calls) {
        const toolResult = await searchCache.invoke(toolCall); // FIXED: Pass the whole call
        history.push(
          new ToolMessage({
            content: toolResult,
            tool_call_id: toolCall.id!,
          }),
        );
      }
      response = await modelWithTools.invoke([systemPrompt, ...history]);
    }

    if (history.length > 20) history.splice(0, 2);

    const finalReply = response.content as string;
    history.push(new AIMessage(finalReply));
    return finalReply;
  },
};
