
import os
from functools import lru_cache
from uuid import uuid4

from langchain_chroma import Chroma

from services.embedding_service import get_embedding_model


# Persistent ChromaDB storage directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CHROMA_DIRECTORY = os.path.join(
    BASE_DIR,
    "chroma_db"
)

# Collection name
COLLECTION_NAME = "chatbot_documents"


@lru_cache(maxsize=1)
def get_vector_store():

    print("Initializing ChromaDB vector store...")

    embeddings = get_embedding_model()

    vector_store = Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=CHROMA_DIRECTORY
    )

    print("ChromaDB initialized successfully.")

    return vector_store


def store_document_chunks(
    chunks: list[dict],
    chat_id: str
) -> dict:

    if not chat_id.strip():
        raise ValueError("Chat ID cannot be empty.")

    if not chunks:
        raise ValueError("No document chunks provided.")

    vector_store = get_vector_store()

    texts = []
    metadatas = []
    ids = []

    for chunk in chunks:

        text = chunk.get("text", "").strip()
        metadata = chunk.get("metadata", {})

        if not text:
            continue

        texts.append(text)

        metadatas.append({
            "source": str(metadata.get("source", "unknown")),
            "page": int(metadata.get("page", 1)),
            "chunk_index": int(metadata.get("chunk_index", 0)),
            "chat_id": chat_id
        })

        ids.append(str(uuid4()))

    if not texts:
        raise ValueError("No valid text chunks found.")

    vector_store.add_texts(
        texts=texts,
        metadatas=metadatas,
        ids=ids
    )

    return {
        "message": "Document chunks stored successfully.",
        "chat_id": chat_id,
        "total_chunks": len(texts)
    }


def retrieve_relevant_documents(
    question: str,
    chat_id: str,
    k: int = 4
) -> list[dict]:

    if not question or not question.strip():
        raise ValueError("Question cannot be empty.")

    if not chat_id or not chat_id.strip():
        raise ValueError("Chat ID cannot be empty.")

    if k <= 0:
        raise ValueError("k must be greater than zero.")

    vector_store = get_vector_store()

    results = vector_store.similarity_search_with_score(
        query=question,
        k=k,
        filter={
            "chat_id": chat_id
        }
    )

    retrieved_documents = []

    for document, distance in results:

        retrieved_documents.append({
            "text": document.page_content,
            "metadata": document.metadata,
            "distance": float(distance)
        })

    return retrieved_documents
