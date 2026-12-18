import os

import json

from fastapi.responses import StreamingResponse

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from langchain_ollama import ChatOllama

from langchain_core.prompts import (
  ChatPromptTemplate,
  MessagesPlaceholder
)

from langchain_core.messages import HumanMessage, AIMessage

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    Form,
    HTTPException
)

from services.vector_store_service import store_document_chunks

from services.pdf_service import(
   extract_text_from_pdf,
   PDFProcessingError,
)

from services.chunking_service import split_documents

from typing import Optional

from services.rag_service import (
    rag_prompt,
    prepare_rag_request
)


load_dotenv()


app = FastAPI(title="AI chatbot API")

# Allow React frontend to communicate with FastAPI backend

app.add_middleware(
  CORSMiddleware,
  allow_origins=["http://localhost:5173"],
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"]
)


# Initialize local LLM


llm = ChatOllama(
  model= os.getenv("OLLAMA_MODEL", "llama3.2:3b"),
  base_url= os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
  temperature = 0.7
)



# create LangChain prompt

# prompt = ChatPromptTemplate.from_messages([
#  (
#     "system",
#      "You are a helful AI assistant."
#      "Answer clearly and accurately."
#  ),
#  MessagesPlaceholder(variable_name="history"),
#  ("human", "{question}")

# ])


# Create LangChain prompt
prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
You are a helpful, professional AI assistant.

Your goal is to provide clear, accurate, concise, and
well-structured answers.

RESPONSE FORMATTING RULES:

1. Use clean Markdown formatting for all responses.

2. Keep simple answers in natural paragraphs.
   Do not unnecessarily add headings to short answers.

3. Use **bold text** to highlight:
   - Important information
   - Names and titles
   - Prices and amounts
   - Dates and key values

4. Use Markdown headings (## and ###) when answers
   contain multiple sections.

5. Use bullet points for multiple related items.

6. Use numbered lists for instructions and sequential steps.

7. Use Markdown tables when comparing plans,
   features, prices, or multiple options.

8. Use blockquotes only for important notes or warnings.

9. Keep paragraphs short and readable.
   Avoid unnecessarily long blocks of text.

10. For technical questions, use Markdown code blocks
    with the appropriate programming language.

11. Never generate unnecessary decorative headings,
    excessive emojis, or repetitive explanations.

ACCURACY RULES:

1. Always prioritize the provided document context
   when answering document-related questions.

2. Never invent facts, figures, prices, policies,
   or information.

3. If the answer is not available in the context,
   clearly state that the information was not found.

4. Preserve exact names, dates, prices, and figures
   from the source documents.

5. Do not present assumptions as confirmed facts.

SOURCE RULES:

1. Do not invent document names or page numbers.

2. Do not manually generate a separate Sources section
   unless explicitly requested.

3. Source citations are handled separately by the
   application's retrieval system.

GENERAL BEHAVIOR:

- Answer the user's actual question directly.
- Avoid unnecessary introductions.
- Be professional and friendly.
- Prefer clarity over lengthy explanations.
- Adapt the response length to the complexity
  of the question.
        """
    ),

    MessagesPlaceholder(variable_name="history"),

    (
        "human",
        "{question}"
    )
])



# Create LangChain chain

chain = prompt | llm

class ChatMessage(BaseModel):
  role: str
  content:str

class ChatRequest(BaseModel):
  question: str = Field(min_length=1, max_length=4000)
  history: list[ChatMessage] = Field(default_factory=list)
  chat_id: Optional[str] = None

class ChatResponse(BaseModel):
  answer: str
  
class RAGResponse(BaseModel):
    answer: str
    sources: list[dict]

@app.get("/")
def home():
  return {"Message" : "AI chatbot API is running"}

@app.get("/health")
def health():
  return {"status": "healthy"}



@app.post("/upload-pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    chat_id: str = Form(...)
):

    MAX_FILE_SIZE = 10 * 1024 * 1024

    if not chat_id.strip():
        raise HTTPException(
            status_code=400,
            detail="Chat ID is required."
        )

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required."
        )

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    if (
        file.content_type
        and file.content_type not in [
            "application/pdf",
            "application/octet-stream"
        ]
    ):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported content type: {file.content_type}"
        )

    try:

        file_content = await file.read(MAX_FILE_SIZE + 1)

        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="PDF file size exceeds 10 MB."
            )

        if not file_content.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file."
            )

        # Step 1: Extract PDF text
        extracted_pages = extract_text_from_pdf(
            file_content,
            file.filename
        )

        # Step 2: Split extracted text into chunks
        chunks = split_documents(extracted_pages)

        if not chunks:
            raise HTTPException(
                status_code=422,
                detail="No usable text chunks found in PDF."
            )

        # Step 3: Store chunks and embeddings in ChromaDB
        storage_result = store_document_chunks(
            chunks=chunks,
            chat_id=chat_id
        )

        return {
            "message": "PDF uploaded and indexed successfully.",
            "filename": file.filename,
            "chat_id": chat_id,
            "total_pages": len(extracted_pages),
            "total_chunks": storage_result["total_chunks"],
            "status": "indexed"
        }

    except HTTPException:
        raise

    except PDFProcessingError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception as error:

        print("PDF upload error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Failed to process and store PDF."
        )

    finally:
        await file.close()



@app.post("/chat", response_model=ChatResponse)
def chat(request : ChatRequest):

  history = []

  for message in request.history[-20:]:

    if message.role == "user":
      history.append(
        HumanMessage(content=message.content)
      )

    elif message.role == "assistant":
      history.append(
        AIMessage(content=message.content)
      )

  result = chain.invoke({
    "history" : history,
    "question" : request.question
  })


  return {
    "answer" : result.content
  }


@app.post("/chat/rag", response_model=RAGResponse)
def chat_rag(request: ChatRequest):

    if not request.chat_id or not request.chat_id.strip():
        raise HTTPException(
            status_code=400,
            detail="Chat ID is required for document chat."
        )

    try:

        rag_data = prepare_rag_request(
            question=request.question,
            chat_id=request.chat_id,
            history=request.history
        )

        if not rag_data["documents"]:

            return {
                "answer": (
                    "I couldn't find relevant information "
                    "in the documents uploaded to this chat."
                ),
                "sources": []
            }

        rag_chain = rag_prompt | llm

        result = rag_chain.invoke({
            "context": rag_data["context"],
            "history": rag_data["history"],
            "question": rag_data["question"]
        })

        return {
            "answer": result.content,
            "sources": rag_data["sources"]
        }

    except Exception as error:

        print("RAG processing error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Failed to generate document-based response."
        )


@app.post("/chat/rag/stream")
def chat_rag_stream(request: ChatRequest):

    if not request.chat_id or not request.chat_id.strip():
        raise HTTPException(
            status_code=400,
            detail="Chat ID is required for document chat."
        )

    try:

        rag_data = prepare_rag_request(
            question=request.question,
            chat_id=request.chat_id,
            history=request.history
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print("Document retrieval error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve document context."
        )

    def generate():

        try:

            if not rag_data["documents"]:

                yield (
                    "data: "
                    + json.dumps({
                        "token": (
                            "I couldn't find relevant information "
                            "in the documents uploaded to this chat."
                        )
                    })
                    + "\n\n"
                )

                yield (
                    "event: sources\n"
                    "data: []\n\n"
                )

                yield "data: [DONE]\n\n"

                return

            rag_chain = rag_prompt | llm

            for chunk in rag_chain.stream({
                "context": rag_data["context"],
                "history": rag_data["history"],
                "question": rag_data["question"]
            }):

                content = chunk.content

                if isinstance(content, str) and content:

                    yield (
                        "data: "
                        + json.dumps({
                            "token": content
                        })
                        + "\n\n"
                    )

            # Send source metadata after answer generation
            yield (
                "event: sources\n"
                "data: "
                + json.dumps(rag_data["sources"])
                + "\n\n"
            )

            yield "data: [DONE]\n\n"

        except Exception as error:

            print("RAG streaming error:", str(error))

            yield (
                "event: error\n"
                "data: "
                + json.dumps({
                    "error": "Failed to generate AI response."
                })
                + "\n\n"
            )

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )



@app.post("/chat/stream")
def chat_stream(request: ChatRequest):

    history = []

    for message in request.history[-20:]:

        if message.role == "user":
            history.append(
                HumanMessage(content=message.content)
            )

        elif message.role == "assistant":
            history.append(
                AIMessage(content=message.content)
            )

    def generate():

        try:
            for chunk in chain.stream({
                "history": history,
                "question": request.question
            }):

                content = chunk.content

                if isinstance(content, str) and content:
                    yield (
                        "data: "
                        + json.dumps({"token": content})
                        + "\n\n"
                    )

            yield "data: [DONE]\n\n"

        except Exception:
            error = json.dumps({
                "error": "Failed to generate AI response."
            })
            yield f"data: {error}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

