
import json
import requests


URL = "http://localhost:8000/chat/rag/stream"


payload = {
    "question": "What information is available in the document?",
    "chat_id": "test-chat-001",
    "history": []
}


with requests.post(
    URL,
    json=payload,
    stream=True,
    timeout=(10, 300)
) as response:

    response.raise_for_status()

    print("\nStreaming response:\n")

    for line in response.iter_lines(decode_unicode=True):

        if not line:
            continue

        if line.startswith("event:"):

            print("\nEvent:", line[6:].strip())

        elif line.startswith("data:"):

            data = line[5:].strip()

            if data == "[DONE]":

                print("\nStreaming completed.")
                break

            parsed = json.loads(data)

            if "token" in parsed:

                print(parsed["token"], end="", flush=True)

            elif "error" in parsed:

                print("\nError:", parsed["error"])

            else:

                print("\nSources:", parsed)


