# AI Chatbot with PDF-Based RAG

A full-stack AI chatbot built using **React**, **Python**, **FastAPI**, **LangChain**, and **Ollama**, featuring real-time AI response streaming and Retrieval-Augmented Generation (RAG) for PDF-based question answering.

The application allows users to interact with a locally running Large Language Model (LLM), upload multiple PDF documents within a chat session, and ask questions based on their document content.

It uses locally runnable AI technologies, including **Ollama** for LLM inference, **HuggingFace Sentence Transformers** for embeddings, and **ChromaDB** for vector storage.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Retrieval-Augmented Generation (RAG) Workflow](#retrieval-augmented-generation-rag-workflow)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [API Endpoints](#api-endpoints)
- [Multiple PDF Document Support](#multiple-pdf-document-support)
- [Local AI Processing](#local-ai-processing)
- [Testing](#testing)
- [Security and Configuration](#security-and-configuration)
- [Future Enhancements](#future-enhancements)
- [License](#license)
- [Author](#author)

---

## Features

### AI Chatbot

- Real-time token-by-token response streaming using Server-Sent Events (SSE).
- Local LLM integration using Ollama.
- Llama 3.2 model integration.
- LangChain-powered LLM orchestration and prompt management.
- Conversational context handling.
- Chat history support.
- Markdown response rendering.
- Programming code syntax highlighting.
- One-click code copying.
- Modern responsive dark-themed interface.

### PDF Upload and RAG

- Upload PDF documents directly through the chatbot interface.
- Support multiple PDF documents within a single chat session.
- Extract text and page information from PDF documents using PyPDF.
- Split extracted content into manageable text chunks.
- Generate semantic embeddings using local HuggingFace models.
- Store document embeddings in ChromaDB.
- Persistent local vector storage.
- Chat-specific document organization using unique chat IDs.
- Similarity-based document retrieval.
- Context-aware question answering using retrieved document content.
- Integration with the existing Ollama LLM pipeline.
- Stream RAG responses using Server-Sent Events.
- Display source document names and page numbers.
- Separate SSE events for source metadata.

### Backend Architecture

- FastAPI REST API backend.
- Modular document processing services.
- Separate services for PDF extraction, chunking, embeddings, vector storage, and RAG orchestration.
- Local-first architecture without requiring paid LLM APIs.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| Uvicorn | ASGI server |
| LangChain | LLM orchestration |
| LangChain Core | Prompt management |
| LangChain Ollama | Ollama integration |
| Ollama | Local LLM execution |
| Llama 3.2 (3B) | Language model |
| PyPDF | PDF text extraction |
| LangChain Text Splitters | Document chunking |
| Sentence Transformers | Local text embeddings |
| LangChain HuggingFace | Embedding integration |
| ChromaDB | Vector database |
| LangChain Chroma | Vector store integration |
| React | Frontend development |
| Vite | Frontend build tool |
| React Markdown | Markdown rendering |
| Highlight.js | Code syntax highlighting |
| Rehype Highlight | Markdown code highlighting |
| Remark GFM | GitHub Flavored Markdown support |

---

## System Architecture

```text
                    User
                      |
                      v
               React Frontend
                      |
                      v
                FastAPI Backend
                      |
          +-----------+-----------+
          |                       |
          v                       v
    Chat Processing          PDF Upload
          |                       |
          v                       v
    LangChain LLM             PyPDF
    Integration                  |
          |                       v
          |                 Text Extraction
          |                       |
          |                       v
          |                 Text Chunking
          |                       |
          |                       v
          |              HuggingFace Embeddings
          |                       |
          |                       v
          |                   ChromaDB
          |                       |
          |                       v
          |               Similarity Retrieval
          |                       |
          +-----------+-----------+
                      |
                      v
                  Ollama
                      |
                      v
                  Llama 3.2
                      |
                      v
              Response Generation
                      |
                      v
               SSE Streaming
                      |
                      v
               React Interface
                      |
                      v
             Answer with Sources
```

---

## Retrieval-Augmented Generation (RAG) Workflow

The application implements a document ingestion and retrieval pipeline to enable question answering based on uploaded PDF documents.

### 1. PDF Document Processing

1. The user uploads a PDF through the existing React chatbot interface.
2. React sends the PDF and associated chat ID to FastAPI.
3. FastAPI validates the uploaded file.
4. PyPDF extracts text and page information.
5. LangChain Text Splitters divide the extracted content into smaller chunks.
6. HuggingFace generates embeddings for each document chunk.
7. ChromaDB stores the embeddings along with document metadata.

### 2. Document Retrieval and Question Answering

1. The user submits a question in a chat containing uploaded documents.
2. FastAPI identifies the documents associated with the chat ID.
3. The retrieval service searches ChromaDB for semantically relevant chunks.
4. Relevant document content is prepared as context.
5. LangChain combines the retrieved context, conversation history, and user question.
6. Ollama sends the prompt to the locally running Llama 3.2 model.
7. The generated response is streamed to React using Server-Sent Events.
8. Source document metadata is sent separately to the frontend.

This approach allows the chatbot to generate answers grounded in uploaded document content.

---

## Project Structure

```text
ai-chatbot/
│
├── backend/
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── pdf_service.py
│   │   ├── chunking_service.py
│   │   ├── embedding_service.py
│   │   ├── vector_store_service.py
│   │   └── rag_service.py
│   │
│   ├── chroma_db/                 # Generated local vector storage
│   │
│   ├── main.py                    # FastAPI application
│   ├── requirements.txt           # Python dependencies
│   ├── .env.example               # Environment configuration
│   │
│   ├── test_chunking.py
│   ├── test_embeddings.py
│   ├── test_vector_store.py
│   ├── test_retrieval.py
│   └── test_rag_stream.py
│
├── frontend/
│   │
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

> **Note:** The `chroma_db/` directory is generated locally when documents are indexed. Its contents are excluded from Git.

---

## Prerequisites

Install the following before setting up the project:

- Python 3.11+
- Node.js and npm
- Git
- [Ollama](https://ollama.com/)

A machine with sufficient memory for local LLM inference and embedding generation is recommended.

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/rahulbirap/ai-chatbot.git
cd ai-chatbot
```

### 2. Install and Configure Ollama

Install Ollama from [https://ollama.com/](https://ollama.com/).

Download the Llama 3.2 3B model:

```bash
ollama pull llama3.2:3b
```

Start the Ollama server if it is not already running:

```bash
ollama serve
```

Verify the installed model:

```bash
ollama list
```

### 3. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

**Linux/macOS:**

```bash
source venv/bin/activate
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory by copying the example configuration.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Linux/macOS:**

```bash
cp .env.example .env
```

Default configuration:

```env
OLLAMA_MODEL=llama3.2:3b
OLLAMA_BASE_URL=http://localhost:11434
```

The application uses Ollama for local LLM inference.

### 5. Start the FastAPI Backend

From the `backend` directory:

```bash
uvicorn main:app --reload --port 8000
```

| Resource | URL |
|---|---|
| Backend | http://localhost:8000 |
| Swagger API documentation | http://localhost:8000/docs |
| Health check | http://localhost:8000/health |

### 6. Set Up the React Frontend

Open a new terminal, navigate to the project root, then into the frontend directory:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Frontend URL: http://localhost:5173

---

## API Endpoints

The FastAPI backend exposes the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API welcome message |
| `GET` | `/health` | Backend health check |
| `POST` | `/upload-pdf` | Upload and index a PDF |
| `POST` | `/chat` | Generate a standard AI response |
| `POST` | `/chat/stream` | Stream AI responses |
| `POST` | `/chat/rag` | Generate document-based answers |
| `POST` | `/chat/rag/stream` | Stream RAG responses with sources |

### PDF Upload

**Endpoint:**

```http
POST /upload-pdf
```

**Content type:** `multipart/form-data`

**Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `file` | File | PDF document |
| `chat_id` | String | Chat session identifier |

The endpoint validates the uploaded PDF, extracts text, creates document chunks, generates embeddings, and stores them in ChromaDB.

**Maximum supported upload size:** 10 MB per PDF.

### Standard Chat

**Endpoint:**

```http
POST /chat
```

**Example request:**

```json
{
  "question": "Explain Python decorators.",
  "history": [],
  "chat_id": "chat_123"
}
```

### Streaming Chat

**Endpoint:**

```http
POST /chat/stream
```

Streams generated response tokens using Server-Sent Events.

### RAG Chat

**Endpoint:**

```http
POST /chat/rag
```

**Example request:**

```json
{
  "question": "Summarize the uploaded document.",
  "history": [],
  "chat_id": "chat_123"
}
```

The response contains the generated answer and source metadata.

### Streaming RAG Chat

**Endpoint:**

```http
POST /chat/rag/stream
```

Streams the generated answer and subsequently sends source metadata through a separate SSE event.

**Example SSE response format:**

```text
data: {"token":"The document explains..."}

data: {"token":" the main concepts..."}

event: sources
data: [{"source":"document.pdf","page":1}]

data: [DONE]
```

> The example illustrates the event structure. Actual source metadata fields depend on the retrieval service implementation.

---

## Multiple PDF Document Support

The application supports uploading multiple PDF documents within a single chat session. Each uploaded document is associated with a chat ID.

**Example:**

```text
Chat ID: chat_123
    |
    ├── document_1.pdf
    |
    ├── document_2.pdf
    |
    └── document_3.pdf
```

When the user asks a question, the RAG pipeline retrieves relevant chunks from documents associated with that chat. This enables semantic search and question answering across multiple uploaded documents.

---

## Local AI Processing

The application uses locally runnable AI components for inference, embeddings, and vector storage.

| Component | Technology |
|---|---|
| LLM inference | Ollama |
| Language model | Llama 3.2 3B |
| Embedding generation | HuggingFace Sentence Transformers |
| Vector storage | ChromaDB |
| PDF processing | PyPDF |
| Retrieval and orchestration | LangChain |

No paid LLM API key is required for the configured local inference workflow.

The embedding model is downloaded and loaded locally through the HuggingFace integration.

---

## Testing

The backend includes separate test files for the main RAG components:

| Test File | Purpose |
|---|---|
| `test_chunking.py` | Document chunking |
| `test_embeddings.py` | Embedding generation |
| `test_vector_store.py` | Vector storage |
| `test_retrieval.py` | Document retrieval |
| `test_rag_stream.py` | RAG streaming |

These tests cover individual areas of the document processing and retrieval pipeline.

---

## Security and Configuration

- Environment files containing local configuration are excluded from Git.
- `.env.example` provides a template for required configuration.
- Generated ChromaDB files are excluded from Git.
- PDF uploads are restricted to PDF files.
- PDF upload size is limited to 10 MB.
- FastAPI currently allows requests from the local Vite development server.

> **Production consideration:** Before deploying publicly, configure production CORS origins, authentication, upload limits, persistent storage management, and appropriate API security controls.

---

## Future Enhancements

Potential improvements include:

- Persistent conversation history using PostgreSQL.
- User authentication and authorization.
- Multiple LLM model selection.
- Document management and deletion.
- Improved document retrieval and reranking.
- Docker-based deployment.
- Production deployment and monitoring.
- Automated integration testing.

---

## License

This project is available for educational and portfolio purposes.

An explicit open-source license can be added if broader reuse and distribution permissions are intended.

---

## Author

**Rahul Birap**

Full-Stack Developer | Generative AI and AI Engineering Enthusiast

GitHub: [github.com/rahulbirap](https://github.com/rahulbirap)