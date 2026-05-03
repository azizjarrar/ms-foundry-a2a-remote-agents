# 🤖 Multi-Agent Blog Creator (Node.js + A2A)

This project is a professional Node.js implementation of the Microsoft Learn exercise **"09-multi-remote-agents-with-a2a"**. It demonstrates how to build a network of specialized AI agents that communicate using the **Agent-to-Agent (A2A)** protocol.

---

## 🏗️ The Architecture (The "Kitchen" Analogy)

Instead of one giant AI, we use a **Micro-Agent** approach. Think of it like a professional kitchen:

1.  **The Title Agent (`title_agent/`)**: The **Headline Specialist**. It only knows how to write catchy titles.
2.  **The Outline Agent (`outline_agent/`)**: The **Strategist**. It only knows how to create structured outlines.
3.  **The Routing Agent (`routing_agent/`)**: The **General Manager**. It doesn't cook; it coordinates the workflow.

---

## 🤝 The A2A Protocol (The "Unified Language")

All agents are "glued" together by the code in the `common/` folder. This ensures every agent speaks the same language regardless of its internal logic.

-   **`A2AServer.js` (The Ear)**: The **API Interface**. It listens on a Port for requests.
-   **`A2AClient.js` (The Mouth)**: The **API Caller**. The tool agents use to talk to *other* agents.

---

## 🚀 Execution Order (Step-by-Step)

1.  **Setup**: Configure `.env` with your `PROJECT_CONNECTION_STRING`.
2.  **Launch Servers**: Run `node run_all.js` in Terminal 1. (This makes the agents "Alive").
3.  **Run Test**: Run `node client.js` in Terminal 2. (This places the "Order").
4.  **Cleanup**: Press `Ctrl+C` in Terminal 1 to kill background processes.

---

## ❓ FAQ & Deep Dive

### **Why are there 3 separate folders?**
This follows the **Microservices** pattern. Each folder is a specialist. If you want to change how titles are made, you only touch one folder. This makes the system scalable and easy to debug.

### **What is the difference between `run_all.js` and `client.js`?**
-   **`run_all.js`** is the **Server Manager**. It starts the 3 agents and keeps them running.
-   **`client.js`** is the **Customer**. It sends one request to the system to see if it works, then stops.

### **Why use an `AgentCard` and an `Executor`?**
-   **AgentCard** is the **Identity** (The "Business Card"). It tells the world who the agent is and what skills it has.
-   **Executor** is the **Brain**. It contains the actual AI logic.
We separate them so the "Network" logic doesn't get mixed up with the "AI" logic.

### **Why is every function named `execute`?**
This is called **Polymorphism**. By using the same name for every agent, the `A2AServer` can be generic. It doesn't need to know *what* the agent does; it just needs to know that it can call `.execute()` to start the work. It’s like a USB port—the "shape" is always the same.

### **Why call it a "Routing Agent" if it just calls two APIs?**
In the AI industry, a "Router" is any agent whose job is to navigate a network of other agents. Even if the route is simple (1 ➔ 2), it is still "routing" the task through the network.

### **What is `/.well-known/agent-card.json`?**
There is no actual file with this name! The `A2AServer` "fakes" this file in memory. When someone asks for it, the server recites the `agentCard` data. This is a web standard for "Discovery."

### **How does `DefaultAzureCredential` know I'm logged in?**
It is a "Master Key." it checks a checklist on your computer:
1. Environment Variables
2. Azure CLI (`az login`)
3. VS Code Azure Account
As soon as it finds one, it uses it. This means you don't have to put passwords in your code!

### **What is `SIGINT`?**
It stands for **Signal Interrupt** (the tech name for `Ctrl+C`). We use a handler for it in `run_all.js` to ensure that when you stop the script, it also kills the "invisible" background agent processes so they don't become "Zombies" and hog your memory.

### **What should I do if I get a `rate_limit_exceeded` error?**
This means your Azure OpenAI quota is too low. Go to the Azure AI Foundry portal, find your **Deployment**, and increase the **Tokens per Minute (TPM)** to at least 10,000.
