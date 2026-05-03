import { A2AServer } from '../common/a2a-server.js';
import { TitleAgentExecutor } from './agent.js';
import 'dotenv/config';

const port = process.env.TITLE_AGENT_PORT || 8001;

const agentCard = {
    name: 'Microsoft Foundry Title Agent (Node.js)',
    description: 'An intelligent title generator agent powered by Foundry.',
    url: `http://localhost:${port}/`,
    version: '1.0.0',
    default_input_modes: ['text'],
    default_output_modes: ['text'],
    capabilities: {},
    skills: [
        {
            id: 'generate_blog_title',
            name: 'Generate Blog Title',
            description: 'Generates a blog title based on a topic',
            tags: ['title'],
            examples: ['Can you give me a title for this article?'],
        },
    ],
};

const executor = new TitleAgentExecutor();
const server = new A2AServer(agentCard, executor);

server.listen(port);
