import { AIProjectClient } from '@azure/ai-projects';
import { DefaultAzureCredential } from '@azure/identity';
import 'dotenv/config';

/**
 * OutlineAgentExecutor: A specialized worker agent.
 * Its job is to take a title and generate a structured blog outline.
 */
export class OutlineAgentExecutor {
    constructor() {
        this.client = null;
        this.agent = null;
        this.mockMode = false;
    }

    /**
     * Connects to Azure AI Projects.
     */
    async init() {
        if (this.client) return;

        const connectionString = process.env.PROJECT_CONNECTION_STRING;
        if (!connectionString || connectionString.includes('your_project_connection_string')) {
            console.warn('[Outline Agent] PROJECT_CONNECTION_STRING not set. Using mock mode.');
            this.mockMode = true;
            return;
        }

        // Connect to Azure AI Project using Managed Identity or Local Developer Credentials
        // The constructor handles both Connection Strings and Endpoints.
        this.client = new AIProjectClient(connectionString, new DefaultAzureCredential());
        
        // Define the Outline Agent instructions
        this.agent = await this.client.agents.createAgent(
            process.env.MODEL_DEPLOYMENT_NAME || 'gpt-4o',
            {
                name: "Outline Generator Agent",
                instructions: "You are an expert content strategist. Your task is to generate a structured blog post outline based on the provided topic or title. Provide a clear, hierarchical outline.",
            }
        );
    }

    /**
     * The task execution logic called by the A2A Server.
     * 
     * @param {Object} params - The standardized A2A message parameters.
     * @example
     * // Example of the 'params' object structure:
     * // {
     * //   "message": {
     * //     "role": "user",
     * //     "parts": [
     * //       { "kind": "text", "text": "The Future of AI" }
     * //     ],
     * //     "messageId": "unique-uuid-string"
     * //   }
     * // }
     * 
     * @param {Object} updater - An object with methods to report progress back to the caller.
     */
    async execute(params, updater) {
        await this.init();
        
        // Extract the user's text from the message parts
        const userMessage = params.message.parts[0].text;
        console.log(`[Outline Agent] Processing task: ${userMessage}`);

        if (this.mockMode) {
            await updater.update_status('working', {
                message: { parts: [{ kind: 'text', text: 'Outline Agent is thinking (Mock)...' }] }
            });
            const mockOutline = `Outline for ${userMessage}:\n1. Introduction\n2. Key Concepts\n3. Practical Implementation\n4. Conclusion`;
            await updater.complete({
                message: { parts: [{ kind: 'text', text: mockOutline }] }
            });
            return mockOutline;
        }

        await updater.update_status('working', {
            message: { parts: [{ kind: 'text', text: 'Outline Agent is calling Azure AI...' }] }
        });

        // Create Thread, Message, and Run (Standard Agent Workflow)
        const thread = await this.client.agents.threads.create();
        // The SDK expects positional arguments: threadId, role, content
        await this.client.agents.messages.create(thread.id, "user", userMessage);

        let run = await this.client.agents.runs.create(thread.id, this.agent.id);

        // Wait for the AI to finish
        while (run.status === 'queued' || run.status === 'in_progress') {
            await new Promise(resolve => setTimeout(resolve, 1000));
            run = await this.client.agents.runs.get(thread.id, run.id);
        }

        if (run.status === 'completed') {
            // list() returns a PagedAsyncIterable. We iterate to get the first (newest) message.
            const messages = await this.client.agents.messages.list(thread.id);
            let lastMessage = null;
            for await (const message of messages) {
                lastMessage = message;
                break; // We only need the newest one
            }

            if (!lastMessage) throw new Error("No messages found in thread.");
            
            const outline = lastMessage.content[0].text.value;
            
            await updater.complete({
                message: { parts: [{ kind: 'text', text: outline }] }
            });
            return outline;
        } else {
            const errorDetail = run.lastError ? ` - ${JSON.stringify(run.lastError)}` : "";
            throw new Error(`Agent run failed with status: ${run.status}${errorDetail}`);
        }
    }
}
