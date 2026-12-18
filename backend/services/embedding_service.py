
from functools import lru_cache

from langchain_huggingface import HuggingFaceEmbeddings


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def get_embedding_model():

    print("Initializing local HuggingFace embedding model...")

    embeddings = HuggingFaceEmbeddings(
        model_name=MODEL_NAME,
        model_kwargs={
            "device": "cpu"
        },
        encode_kwargs={
            "normalize_embeddings": True
        }
    )

    print("Embedding model initialized successfully.")

    return embeddings


def generate_embeddings(texts: list[str]) -> list[list[float]]:

    if not texts:
        return []

    model = get_embedding_model()

    vectors = model.embed_documents(texts)

    return vectors


def generate_query_embedding(question: str) -> list[float]:

    if not question.strip():
        raise ValueError("Question cannot be empty.")

    model = get_embedding_model()

    vector = model.embed_query(question)

    return vector
