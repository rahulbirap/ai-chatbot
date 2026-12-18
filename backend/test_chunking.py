
from services.chunking_service import split_documents


sample_pages = [
    {
        "text": """
        Retrieval Augmented Generation is an AI architecture.

        It combines information retrieval with language generation.

        The retrieval system searches relevant documents and
        provides their content to the language model.

        This helps the model generate answers grounded in
        external knowledge sources.
        """,
        "metadata": {
            "source": "AI_Guide.pdf",
            "page": 1
        }
    },
    {
        "text": """
        Vector databases store numerical representations
        of text called embeddings.

        These embeddings allow semantic similarity search.

        Relevant document chunks can be retrieved based
        on the meaning of a user's question.
        """,
        "metadata": {
            "source": "AI_Guide.pdf",
            "page": 2
        }
    }
]


chunks = split_documents(
    sample_pages,
    chunk_size=100,
    chunk_overlap=20
)


print("Total chunks:", len(chunks))

for index, chunk in enumerate(chunks, start=1):

    print(f"\nChunk {index}")
    print("Text:", chunk["text"])
    print("Metadata:", chunk["metadata"])
