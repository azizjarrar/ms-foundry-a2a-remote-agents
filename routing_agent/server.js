import { A2AServer } from '../common/a2a-server.js';
import { RoutingAgentExecutor } from './agent.js';
import 'dotenv/config';

const port = process.env.ROUTING_AGENT_PORT || 8000;

const agentCard = {
    name: 'Microsoft Foundry Routing Agent (Node.js)',
    description: 'An orchestrator agent that coordinates title and outline generation.',
    url: `http://localhost:${port}/`,
    version: '1.0.0',
    default_input_modes: ['text'],
    default_output_modes: ['text'],
    capabilities: {},
    skills: [
        {
            id: 'orchestrate_blog_creation',
            name: 'Orchestrate Blog Creation',
            description: 'Coordinates specialized agents to create a blog post structure',
            tags: ['orchestrator', 'blog'],
            examples: ['I want to write a blog about AI.'],
        },
    ],
};

const executor = new RoutingAgentExecutor();
const server = new A2AServer(agentCard, executor);

server.listen(port);
