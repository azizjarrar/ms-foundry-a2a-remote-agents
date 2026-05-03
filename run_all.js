import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const agents = [
    { name: 'Title Agent', script: 'title_agent/server.js' },
    { name: 'Outline Agent', script: 'outline_agent/server.js' },
    { name: 'Routing Agent', script: 'routing_agent/server.js' },
];

console.log('Starting all agents...');

// Loop through our list of agents and launch each one as a separate background process
const processes = agents.map(agent => {
    /**
     * spawn: This command "spawns" (starts) a new child process.
     * 'node': The program we are running.
     * [path.join(...)]: The specific script file for each agent (e.g., title_agent/server.js).
     * stdio: 'inherit': This tells the child process to share the same terminal output as this script,
     *                  so you can see the logs from all agents in one place.
     * shell: true: Ensures the command works across different operating systems (Windows, Mac, Linux).
     */
    const p = spawn('node', [path.join(__dirname, agent.script)], {
        stdio: 'inherit',
        shell: true
    });

    // Every running program has a Process ID (pid). We log it here for tracking.
    console.log(`[System] Started ${agent.name} (pid: ${p.pid})`);
    
    // If the process fails to start (e.g., file not found), log the error.
    p.on('error', (err) => {
        console.error(`[System] Error starting ${agent.name}:`, err);
    });

    // Return the process object so we can manage/stop it later.
    return p;
});

process.on('SIGINT', () => {
    console.log('\nStopping all agents...');
    processes.forEach(p => p.kill());
    process.exit();
});

// Keep the main process alive
console.log('All agents are running. Press Ctrl+C to stop.');
