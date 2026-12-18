
from services.embedding_service import (
    generate_embeddings,
    generate_query_embedding
)


# Sample document chunks
documents = [
    "Artificial Intelligence enables machines to perform tasks that normally require human intelligence.",
    "Machine Learning is a subset of Artificial Intelligence.",
    "Python is a popular programming language used in backend development."
]


print("\nGenerating document embeddings...")

document_vectors = generate_embeddings(documents)

print("Total document vectors:", len(document_vectors))

for index, vector in enumerate(document_vectors):

    print(f"\nDocument {index + 1}")
    print("Vector dimensions:", len(vector))
    print("First 5 values:", vector[:5])


# Generate question embedding

question = "What is machine learning?"

print("\nGenerating question embedding...")

query_vector = generate_query_embedding(question)

print("Query vector dimensions:", len(query_vector))
print("First 5 values:", query_vector[:5])


print("\nEmbedding test completed successfully.")
