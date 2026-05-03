import { A2AClient } from './common/a2a-client.js';
import 'dotenv/config';

const routingAgentUrl = `http://localhost:${process.env.ROUTING_AGENT_PORT || 8000}`;
const client = new A2AClient(routingAgentUrl);

async function runTest() {
    const topic = "The Future of Multi-Agent Systems with A2A Protocol";
    console.log(`\n--- Starting Test ---`);
    console.log(`Target: ${routingAgentUrl}`);
    console.log(`Topic: ${topic}\n`);

    try {
        const result = await client.sendMessage(topic);
        console.log(`\n--- Final Result ---`);
        console.log(result);
        console.log(`\n--- Test Completed Successfully ---`);
    } catch (error) {
        console.error(`\n--- Test Failed ---`);
        console.error(error.message);
    }
}

runTest();
