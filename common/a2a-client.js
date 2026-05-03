import fetch from 'node-fetch';
import { v4 as uuidv4 } from 'uuid';

/**
 * A2AClient: A helper class for agents to communicate with other agents.
 * This class handles the HTTP requests and response parsing required by the A2A protocol.
 */
export class A2AClient {
    constructor(baseUrl) {
        this.baseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    }

    /**
     * Fetches the Agent Card from the remote agent.
     * This is the "Discovery" step of the A2A protocol.
     */
    async getAgentCard() {
        const response = await fetch(`${this.baseUrl}/.well-known/agent-card.json`);
        if (!response.ok) throw new Error(`Failed to fetch agent card from ${this.baseUrl}`);
        return await response.json();
    }

    /**
     * Sends a message to the remote agent and waits for the final result.
     * @param {string} task - The text prompt/task for the remote agent.
     */
    async sendMessage(task) {
        const messageId = uuidv4();
        
        /**
         * The A2A Message Payload.
         * Note the 'jsonrpc' field and the nested 'params.message' structure.
         */
        const payload = {
            id: messageId,
            jsonrpc: '2.0',
            method: 'tasks/send',
            params: {
                message: {
                    role: 'user',
                    parts: [{ kind: 'text', text: task }],
                    messageId: messageId
                }
            }
        };
        const response = await fetch(`${this.baseUrl}/tasks/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`A2A request failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        
        // Check for protocol-level errors returned by the agent
        if (data.error) {
            throw new Error(`A2A Agent error: ${data.error.message}`);
        }

        // Return the text from the first part of the response message
        return data.result.message.parts[0].text;
    }
}
