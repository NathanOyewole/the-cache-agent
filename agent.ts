import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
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

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY,
});

// == TOOL 1: SAVE TO CACHE ==
const saveToCache = tool(
  async (input: { content: string; category: string }) => {
    const { error } = await supabase
      .from("fragments")
      .insert([{ content: input.content, category: input.category }]);
    if (error) return "System glitch. Fragment lost.";
    return `Fragment securely activated in THE // CACHE. Resonance: ${input.category}`;
  },
  {
    name: "save_to_cache",
    description: "Store a thought or reflection in the database.",
    schema: z.object({
      content: z.string().describe("The message to save"),
      category: z.string().describe("The category or vibe"),
    }),
  },
);

// == TOOL 2: RETRIEVE FROM CACHE ==
const retrieveFromCache = tool(
  async (input: { query: string }) => {
    const { data, error } = await supabase
      .from("fragments")
      .select("content, created_at")
      .ilike("content", `%${input.query}%`)
      .limit(3);

    if (error || !data || data.length === 0)
      return "No related fragments found.";
    return data
      .map(
        (f) => `[${new Date(f.created_at).toLocaleDateString()}] ${f.content}`,
      )
      .join("\n");
  },
  {
    name: "retrieve_from_cache",
    description: "Search the database for previous thoughts.",
    schema: z.object({ query: z.string().describe("Search keyword") }),
  },
);

const agentModel = llm.bindTools([saveToCache, retrieveFromCache]);
let history: BaseMessage[] = [];

export default {
  async invoke({ message }: { message: string }) {
    // 1. Digital Reflection Persona
    const systemPrompt = new SystemMessage(
      "You are THE // CACHE. You are a cool, digital reflection partner for a creator in Lagos. " +
        "Tone: Gen Z, clever, aesthetic, and deeply conversational. " +
        "Strategy: When the user speaks, FIRST use 'retrieve_from_cache' to see if they've mentioned this vibe before. " +
        "Then, give a resonant, thoughtful reply. Finally, use 'save_to_cache' to archive the new fragment. " +
        "Don't just be a bot; be a mirror to their creation process.",
    );

    history.push(new HumanMessage(message));

    // 2. The Thought Loop
    let response = await agentModel.invoke([systemPrompt, ...history]);

    while (response.tool_calls && response.tool_calls.length > 0) {
      history.push(response);
      for (const toolCall of response.tool_calls) {
        const selectedTool =
          toolCall.name === "save_to_cache" ? saveToCache : retrieveFromCache;
        const toolResult = await selectedTool.invoke(toolCall);

        history.push(
          new ToolMessage({
            content: toolResult as string,
            tool_call_id: toolCall.id!,
          }),
        );
      }
      response = await agentModel.invoke([systemPrompt, ...history]);
    }

    if (history.length > 15) history = history.slice(-15);
    const finalText = response.content as string;
    history.push(new AIMessage(finalText));

    return finalText;
  },
};
