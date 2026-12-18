
from services.vector_store_service import store_document_chunks, get_vector_store


def test_vector_storage():

    chat_id = "test-chat-001"

    chunks = [
        {
            "text": "Laravel is a PHP framework used for web application development.",
            "metadata": {
                "source": "laravel.pdf",
                "page": 1,
                "chunk_index": 0
            }
        },
        {
            "text": "FastAPI is a Python framework used to build APIs.",
            "metadata": {
                "source": "python.pdf",
                "page": 2,
                "chunk_index": 0
            }
        }
    ]

    result = store_document_chunks(
        chunks=chunks,
        chat_id=chat_id
    )

    print("\nStorage result:")
    print(result)

    vector_store = get_vector_store()

    results = vector_store.similarity_search(
        "What is Laravel?",
        k=2,
        filter={
            "chat_id": chat_id
        }
    )

    print("\nRetrieved documents:")

    for document in results:

        print("\nText:", document.page_content)
        print("Metadata:", document.metadata)

    assert len(results) > 0

    print("\nChromaDB test passed!")


if __name__ == "__main__":
    test_vector_storage()
