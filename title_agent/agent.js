import { AIProjectClient } from '@azure/ai-projects';
import { DefaultAzureCredential } from '@azure/identity';
import 'dotenv/config';

/**
 * TitleAgentExecutor: A specialized worker agent.
 * Its only job is to generate a blog title using Azure AI Foundry.
 */
export class TitleAgentExecutor {
    constructor() {
        this.client = null;
        this.agent = null;
        this.mockMode = false;
    }

    /**
     * Initializes the connection to Azure AI Projects.
     */
    async init() {
        if (this.client) return;

        const connectionString = process.env.PROJECT_CONNECTION_STRING;
        
        // Safety Check: If no credentials are found, we switch to Mock Mode
        // so you can still run the code and see how it works!
        if (!connectionString || connectionString.includes('your_project_connection_string')) {
            console.warn('[Title Agent] PROJECT_CONNECTION_STRING not set. Using mock mode.');
            this.mockMode = true;
            return;
        }

        // Connect to Azure AI Project using Managed Identity or Local Developer Credentials
        // The constructor handles both Connection Strings and Endpoints.
        this.client = new AIProjectClient(connectionString, new DefaultAzureCredential());
        
        /**
         * Create the Agent definition in Azure.
         * We give it specific instructions so it knows its "Identity".
         */
        this.agent = await this.client.agents.createAgent(
            process.env.MODEL_DEPLOYMENT_NAME || 'gpt-4o', // or whatever model you have access to
            {
                name: "Title Generator Agent",
                instructions: "You are an expert content creator. Your task is to generate a catchy and clear blog post title based on the provided topic. Provide ONLY the title, nothing else.",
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
     * //       { "kind": "text", "text": "Artificial Intelligence in 2026" }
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
        console.log(`[Title Agent] Processing task: ${userMessage}`);

        // MOCK MODE: Returns a hardcoded string if not connected to Azure
        if (this.mockMode) {
            await updater.update_status('working', {
                message: { parts: [{ kind: 'text', text: 'Title Agent is thinking (Mock)...' }] }
            });
            const mockTitle = `Expert Guide to ${userMessage}`;
            await updater.complete({
                message: { parts: [{ kind: 'text', text: mockTitle }] }
            });
            return mockTitle;
        }

        /**
         * AZURE MODE: Real AI generation.
         */
        await updater.update_status('working', {
            message: { parts: [{ kind: 'text', text: 'Title Agent is calling Azure AI...' }] }
        });

        // 1. Create a Thread (conversation context)
        const thread = await this.client.agents.threads.create();
        
        // 2. Add the User's message to the thread
        // The SDK expects positional arguments: threadId, role, content
        await this.client.agents.messages.create(thread.id, "user", userMessage);

        // 3. Start the Run (execute the agent on the thread)
        let run = await this.client.agents.runs.create(thread.id, this.agent.id);

        // 4. Poll for completion (Azure Agents are asynchronous)
        while (run.status === 'queued' || run.status === 'in_progress') {
            await new Promise(resolve => setTimeout(resolve, 1000));
            run = await this.client.agents.runs.get(thread.id, run.id);
        }

        // 5. Retrieve the result
        if (run.status === 'completed') {
            // list() returns a PagedAsyncIterable. We iterate to get the first (newest) message.
            const messages = await this.client.agents.messages.list(thread.id);
            let lastMessage = null;
            for await (const message of messages) {
                lastMessage = message;
                break; // We only need the newest one
            }

            if (!lastMessage) throw new Error("No messages found in thread.");
            
            const title = lastMessage.content[0].text.value;
            
            // Inform the caller (via A2A protocol) that we are done
            await updater.complete({
                message: { parts: [{ kind: 'text', text: title }] }
            });
            return title;
        } else {
            const errorDetail = run.lastError ? ` - ${JSON.stringify(run.lastError)}` : "";
            throw new Error(`Agent run failed with status: ${run.status}${errorDetail}`);
        }
    }
}
