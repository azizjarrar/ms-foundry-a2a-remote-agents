import { A2AServer } from '../common/a2a-server.js';
import { OutlineAgentExecutor } from './agent.js';
import 'dotenv/config';

const port = process.env.OUTLINE_AGENT_PORT || 8002;

const agentCard = {
    name: 'Microsoft Foundry Outline Agent (Node.js)',
    description: 'An intelligent outline generator agent powered by Foundry.',
    url: `http://localhost:${port}/`,
    version: '1.0.0',
    default_input_modes: ['text'],
    default_output_modes: ['text'],
    capabilities: {},
    skills: [
        {
            id: 'generate_blog_outline',
            name: 'Generate Blog Outline',
            description: 'Generates a blog outline based on a topic or title',
            tags: ['outline'],
            examples: ['Can you give me an outline for this topic?'],
        },
    ],
};

const executor = new OutlineAgentExecutor();
const server = new A2AServer(agentCard, executor);

server.listen(port);
