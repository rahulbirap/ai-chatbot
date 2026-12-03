# AI Chatbot – Full Stack AI Assistant

A modern AI chatbot application built using **React**, **Python**, **FastAPI**, **LangChain**, and **Ollama**. It supports real-time streaming responses, Markdown rendering, syntax-highlighted code blocks, and conversational context.

---

## Features

- Real-time AI response streaming
- Local LLM integration using Ollama
- LangChain-powered prompt management
- React-based modern chat interface
- Markdown response rendering
- Syntax highlighting for programming languages
- One-click copy code functionality
- Conversation context and message history
- Responsive dark-themed UI
- FastAPI REST API backend

---

## Technology Stack

| Technology | Purpose |
| :--- | :--- |
| **Python** | Backend programming |
| **FastAPI** | REST API development |
| **LangChain** | LLM orchestration |
| **Ollama** | Local LLM execution |
| **Llama 3.2** | Language model |
| **React** | Frontend development |
| **Vite** | Frontend build tool |
| **React Markdown** | Markdown rendering |
| **Highlight.js** | Code syntax highlighting |

---

## Project Architecture

```text
User
  │
  ▼
React Frontend
  │
  │ HTTP Streaming Request
  ▼
FastAPI Backend
  │
  ▼
LangChain
  │
  ▼
Ollama
  │
  ▼
Llama 3.2
  │
  ▼
AI Response Stream
  │
  ▼
React Chat Interface
```

---

## Project Structure

```text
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
```

---

## Prerequisites

Install the following before setting up the project:

- [Python 3.11+](https://python.org)
- [Node.js and npm](https://nodejs.org)
- [Git](https://git-scm.com)
- [Ollama](https://ollama.com)

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/rahulbirap/ai-chatbot.git
cd ai-chatbot
```

### 2. Download the LLM

Install Ollama and pull the Llama 3.2 model:

```bash
ollama pull llama3.2:3b
```

Start the Ollama server (if it is not already running in the background):

```bash
ollama serve
```

### 3. Setup the Backend

Navigate to the backend folder:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
# Create virtual environment
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Activate on Linux/macOS
source venv/bin/activate
```

Install dependencies and configure environment variables:

```bash
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` as a reference, then start FastAPI:

```bash
uvicorn main:app --reload --port 8000
```

- **Backend URL:** `http://localhost:8000`
- **API Documentation (Swagger UI):** `http://localhost:8000/docs`

### 4. Setup the Frontend

Open a new terminal window and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

- **Frontend URL:** `http://localhost:5173`

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | API welcome message |
| `GET` | `/health` | Health check |
| `POST` | `/chat` | Standard chatbot response |
| `POST` | `/chat/stream` | Streaming chatbot response |

---

## How It Works

1. The user submits a question through the React interface.
2. React sends the question and conversation history to FastAPI.
3. FastAPI processes the request using LangChain.
4. LangChain communicates with the locally running Ollama model.
5. The LLM generates the answer.
6. FastAPI streams the generated response back to React.
7. React renders the response with Markdown formatting and syntax highlighting.

---

## Future Enhancements

- Persistent chat history using PostgreSQL
- User authentication and authorization
- PDF document question answering using RAG
- Vector database integration
- Multiple LLM model selection
- Stop and regenerate response functionality
- Docker-based deployment

---

## License

This project is available for educational and portfolio purposes. Add an explicit open-source license (such as MIT) if you intend to grant broader reuse permissions.
