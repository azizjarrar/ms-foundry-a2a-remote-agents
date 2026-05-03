import express from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * A2AServer: A standard-compliant Agent-to-Agent server wrapper.
 * This class transforms a standard AI Agent into a discoverable remote service.
 */
export class A2AServer {
    constructor(agentCard, agentExecutor) {
        this.agentCard = agentCard; // The "Business Card" of the agent (Metadata)
        this.agentExecutor = agentExecutor; // The logic that actually processes tasks
        this.app = express();
        this.app.use(express.json());
        this.setupRoutes();
    }

    /**
     * Sets up the A2A Protocol endpoints.
     */
    setupRoutes() {
        /**
         * 1. Discovery Endpoint (/.well-known/agent-card.json)
         * This allows other agents to discover WHAT this agent can do (skills), 
         * ITS version, and ITS capabilities.
         */
        this.app.get('/.well-known/agent-card.json', (req, res) => {
            res.json(this.agentCard);
        });

        /**
         * 2. Execution Endpoint (/tasks/send)
         * This is the primary messaging endpoint. It uses a JSON-RPC 2.0 style format.
         * Other agents POST to this endpoint to request a task.
         */
        this.app.post('/tasks/send', async (req, res) => {
            const { id, params } = req.body;
            
            console.log(`[A2A Server] Received task ${id} for agent: ${this.agentCard.name}`);

            try {
                /**
                 * TaskUpdater: A helper object passed to the executor.
                 * In a full A2A implementation, these updates could be streamed via SSE (Server-Sent Events),
                 * but for this exercise, we log them to the console to show the "thinking" process.
                 */
                const updater = {
                    update_status: async (state, { message }) => {
                        console.log(`  > [${this.agentCard.name}] Status: ${state} - ${message.parts[0].text}`);
                    },
                    complete: async ({ message }) => {
                        console.log(`  > [${this.agentCard.name}] Completed: ${message.parts[0].text}`);
                    }
                };

                // Delegate the actual work to the executor (which might call Azure OpenAI)
                const result = await this.agentExecutor.execute(params, updater);
                
                /**
                 * Return the result in the standard A2A message format.
                 */
                res.json({
                    id,
                    jsonrpc: '2.0',
                    result: {
                        message: {
                            role: 'assistant',
                            parts: [{ kind: 'text', text: result }],
                            messageId: uuidv4()
                        }
                    }
                });
            } catch (error) {
                console.error(`[A2A Server] Error executing task:`, error);
                res.status(500).json({
                    id,
                    jsonrpc: '2.0',
                    error: {
                        code: -32000,
                        message: error.message
                    }
                });
            }
        });
    }

    /**
     * Starts the HTTP server.
     */
    listen(port) {
        return this.app.listen(port, () => {
            console.log(`[${this.agentCard.name}] A2A server listening on port ${port}`);
            console.log(`[${this.agentCard.name}] Discovery URL: http://localhost:${port}/.well-known/agent-card.json`);
        });
    }
}
