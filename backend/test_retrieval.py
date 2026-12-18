
from services.vector_store_service import (
    retrieve_relevant_documents
)


def test_document_retrieval():

    chat_id = "test-chat-001"

    question = "What is Laravel middleware?"

    results = retrieve_relevant_documents(
        question=question,
        chat_id=chat_id,
        k=4
    )

    print("\nRetrieved documents:")

    for index, result in enumerate(results, start=1):

        print(f"\nResult {index}")

        print("Text:")
        print(result["text"])

        print("\nSource:")
        print(result["metadata"].get("source"))

        print("Page:")
        print(result["metadata"].get("page"))

        print("Distance:")
        print(result["distance"])

    assert len(results) > 0

    print("\nSemantic retrieval test passed!")


if __name__ == "__main__":
    test_document_retrieval()
