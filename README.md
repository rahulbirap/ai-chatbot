AI Chatbot – Full Stack AI Assistant

A modern AI chatbot application built using React, Python, FastAPI, LangChain, and Ollama. It supports real-time streaming responses, Markdown rendering, syntax-highlighted code blocks, and conversational context.

Features
Real-time AI response streaming
Local LLM integration using Ollama
LangChain-powered prompt management
React-based modern chat interface
Markdown response rendering
Syntax highlighting for programming languages
Copy code functionality
Conversation context and message history
Responsive dark-themed UI
FastAPI REST API backend
Technology Stack
Technology	Purpose
Python	Backend programming
FastAPI	REST API development
LangChain	LLM orchestration
Ollama	Local LLM execution
Llama 3.2	Language model
React	Frontend development
Vite	Frontend build tool
React Markdown	Markdown rendering
Highlight.js	Code syntax highlighting
Project Architecture
text
User
  |
  v
React Frontend
  |
  | HTTP Streaming Request
  v
FastAPI Backend
  |
  v
LangChain
  |
  v
Ollama
  |
  v
Llama 3.2
  |
  v
AI Response Stream
  |
  v
React Chat Interface

Project Structure
text
ai-chatbot/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md

Prerequisites

Install the following:

Python 3.11+
Node.js and npm
Git
Ollama
Installation and Setup
1. Clone the repository
bash
git clone https://github.com/YOUR_USERNAME/ai-chatbot.git

cd ai-chatbot

2. Download the LLM

Install Ollama and download the model:

bash
ollama pull llama3.2:3b


Start Ollama:

bash
ollama serve

3. Setup the backend
bash
cd backend


Create a virtual environment:

bash
python -m venv venv


Activate it on Windows:

bash
venv\Scripts\activate


Activate it on Linux/macOS:

bash
source venv/bin/activate


Install dependencies:

bash
pip install -r requirements.txt


Create your .env file using .env.example as a reference.

Start FastAPI:

bash
uvicorn main:app --reload --port 8000


Backend URL:

http://localhost:8000

API documentation:

http://localhost:8000/docs

4. Setup the frontend

Open another terminal:

bash
cd frontend


Install dependencies:

bash
npm install


Start React:

bash
npm run dev


Frontend URL:

http://localhost:5173

API Endpoints
Method	Endpoint	Description
GET	/	API welcome message
GET	/health	Health check
POST	/chat	Standard chatbot response
POST	/chat/stream	Streaming chatbot response
How It Works
The user submits a question through the React interface.
React sends the question and conversation history to FastAPI.
FastAPI processes the request using LangChain.
LangChain communicates with the locally running Ollama model.
The LLM generates the answer.
FastAPI streams the generated response to React.
React renders the response with Markdown and code syntax highlighting.
Future Enhancements
Persistent chat history using PostgreSQL
User authentication and authorization
PDF document question answering using RAG
Vector database integration
Multiple LLM model selection
Stop and regenerate response functionality
Docker-based deployment
License

This project is available for educational and portfolio purposes. Add an explicit open-source license if you intend to grant broader reuse permissions.