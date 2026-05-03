import { A2AClient } from '../common/a2a-client.js';
import 'dotenv/config';

/**
 * RoutingAgentExecutor: The "Brain" of the operation.
 * This agent doesn't generate content itself; instead, it knows HOW to coordinate
 * other specialized agents (Title and Outline) to achieve a larger goal.
 */
export class RoutingAgentExecutor {
    constructor() {
        // URLs for the remote agents we want to collaborate with
        this.titleAgentUrl = process.env.TITLE_AGENT_URL || 'http://localhost:8001';
        this.outlineAgentUrl = process.env.OUTLINE_AGENT_URL || 'http://localhost:8002';
        
        // Clients to communicate with those agents
        this.titleClient = new A2AClient(this.titleAgentUrl);
        this.outlineClient = new A2AClient(this.outlineAgentUrl);
    }

    /**
     * The main execution loop for the Routing Agent.
     * 
     * @param {Object} params - The standardized A2A message parameters.
     * @example
     * // Example of the 'params' object structure:
     * // {
     * //   "message": {
     * //     "role": "user",
     * //     "parts": [
     * //       { "kind": "text", "text": "I want to write a blog about AI" }
     * //     ],
     * //     "messageId": "unique-uuid-string"
     * //   }
     * // }
     * 
     * @param {Object} updater - An object with methods to report progress back to the caller.
     */
    async execute(params, updater) {
        // Extract the user's text from the message parts
        const topic = params.message.parts[0].text;
        console.log(`[Routing Agent] Starting orchestration for topic: ${topic}`);

        /**
         * STEP 1: DISCOVERY
         * Before sending tasks, we check if the remote agents are online and what they are.
         */
        await updater.update_status('working', {
            message: { parts: [{ kind: 'text', text: 'Discovering remote agents...' }] }
        });
        const titleCard = await this.titleClient.getAgentCard();
        console.log('/********************************************************************/');
        console.log(`[Routing Agent] Discovered: ${titleCard.name}`);

        /**
         * STEP 2: GENERATE TITLE
         * We delegate the "Title Generation" task to the Title Agent.
         */
        await updater.update_status('working', {
            message: { parts: [{ kind: 'text', text: 'Requesting title from Title Agent...' }] }
        });
        const title = await this.titleClient.sendMessage(topic);
        console.log('/********************************************************************/');
        console.log(`[Routing Agent] Received title: ${title}`);

        /**
         * STEP 3: GENERATE OUTLINE
         * We take the OUTPUT from the Title Agent and use it as INPUT for the Outline Agent.
         */
        await updater.update_status('working', {
            message: { parts: [{ kind: 'text', text: `Requesting outline for: ${title}` }] }
        });
        const outline = await this.outlineClient.sendMessage(title);
        console.log('/********************************************************************/');  
        console.log(`[Routing Agent] Received outline from Outline Agent.`);

        /**
         * STEP 4: AGGREGATION
         * We combine the results from all specialized agents into a final response.
         */
        const finalResult = `Title: ${title}\n\nOutline:\n${outline}`;
        
        await updater.complete({
            message: { parts: [{ kind: 'text', text: finalResult }] }
        });

        return finalResult;
    }
}
