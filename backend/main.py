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

prompt = ChatPromptTemplate.from_messages([
 (
    "system",
     "You are a helful AI assistant."
     "Answer clearly and accurately."
 ),
 MessagesPlaceholder(variable_name="history"),
 ("human", "{question}")

])

# Create LangChain chain

chain = prompt | llm

class ChatMessage(BaseModel):
  role: str
  content:str

class ChatRequest(BaseModel):
  question: str = Field(min_length=1, max_length=4000)
  history: list[ChatMessage] = Field(default_factory=list)

class ChatResponse(BaseModel):
  answer: str
  

@app.get("/")
def home():
  return {"Message" : "AI chatbot API is running"}

@app.get("/health")
def health():
  return {"status": "healthy"}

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
