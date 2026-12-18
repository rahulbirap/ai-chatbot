
from langchain_text_splitters import RecursiveCharacterTextSplitter


def split_documents(
    extracted_pages: list[dict],
    chunk_size: int = 1000,
    chunk_overlap: int = 200
) -> list[dict]:

    if chunk_size <= 0:
        raise ValueError("Chunk size must be positive.")

    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError(
            "Chunk overlap must be non-negative and smaller than chunk size."
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        length_function=len,
        separators=[
            "\n\n",
            "\n",
            ". ",
            " ",
            ""
        ]
    )

    chunks = []

    for page in extracted_pages:

        text = page.get("text", "")
        metadata = page.get("metadata", {})

        if not text.strip():
            continue

        page_chunks = splitter.split_text(text)

        for chunk_index, chunk_text in enumerate(page_chunks):

            if not chunk_text.strip():
                continue

            chunks.append({
                "text": chunk_text,
                "metadata": {
                    "source": metadata.get("source", "unknown"),
                    "page": metadata.get("page", 1),
                    "chunk_index": chunk_index
                }
            })

    return chunks
