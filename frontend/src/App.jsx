
import { useState, useRef } from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

import "highlight.js/styles/github-dark.css";
import "./App.css";

const API_URL = "http://localhost:8000";

// Extract text from React nodes
function extractText(node) {
  if (typeof node === "string") return node;

  if (typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }

  if (node?.props?.children) {
    return extractText(node.props.children);
  }

  return "";
}

// Code block with copy functionality
function CodeBlock({ children }) {
  const code = extractText(children);

  const language =
    children?.props?.className
      ?.match(/language-(\w+)/)?.[1] || "code";

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className="code-container">
      <div className="code-header">
        <span>{language.toUpperCase()}</span>

        <button onClick={copyCode} type="button">
          <span>Copy code</span>
        </button>
      </div>

      <pre>{children}</pre>
    </div>
  );
}

// Markdown renderer
function MarkdownRenderer({ content }) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: CodeBlock,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// Source citation component
function SourceList({ sources }) {
  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className="source-list">
      <div className="source-heading">
        <span>◈</span>
        <strong>Sources</strong>
      </div>

      {sources.map((source, index) => {
        const filename =
          source.filename ||
          source.source ||
          source.document ||
          source.name ||
          "Uploaded document";

        const page =
          source.page ??
          source.page_number ??
          source.pageNumber;

        return (
          <div
            className="source-item"
            key={`${filename}-${page ?? index}`}
          >
            <span className="source-icon">PDF</span>

            <div className="source-details">
              <strong>{filename}</strong>

              {page != null && (
                <span>Page {page}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}


function App() {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");

  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState("chat");

  const [chatId, setChatId] = useState(
    () => crypto.randomUUID()
  );

  // PDF states
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadError, setUploadError] = useState("");

  const fileInputRef = useRef(null);

  // Start a new chat
const newChat = () => {
  if (loading || uploading) return;

  setMessages([]);
  setQuestion("");

  // Reset documents belonging to the current chat
  setDocuments([]);

  setUploadStatus("");
  setUploadError("");

  // Generate a completely new chat ID
  setChatId(crypto.randomUUID());

  // Return to chat workspace
  setActiveView("chat");

  // Close mobile sidebar
  setSidebarOpen(false);

  // Reset file input
  if (fileInputRef.current) {
    fileInputRef.current.value = "";
  }
};


  // Handle multiple PDF uploads
  const handleFileUpload = async (event) => {
    const selectedFiles = Array.from(
      event.target.files || []
    );

    event.target.value = "";

    if (!selectedFiles.length || uploading || loading) {
      return;
    }

    const pdfFiles = selectedFiles.filter((file) =>
      file.name.toLowerCase().endsWith(".pdf")
    );

    if (pdfFiles.length !== selectedFiles.length) {
      setUploadError("Only PDF files are supported.");
    } else {
      setUploadError("");
    }

    if (!pdfFiles.length) return;

    const MAX_FILE_SIZE = 10 * 1024 * 1024;

    const validFiles = pdfFiles.filter(
      (file) => file.size <= MAX_FILE_SIZE
    );

    if (validFiles.length !== pdfFiles.length) {
      setUploadError(
        "Some files exceed the 10 MB size limit."
      );
    }

    if (!validFiles.length) return;

    setUploading(true);

    setUploadStatus(
      `Uploading ${validFiles.length} PDF(s)...`
    );

    let successCount = 0;
    const errors = [];

    try {
      for (let index = 0; index < validFiles.length; index++) {
        const file = validFiles[index];

        setUploadStatus(
          `Processing ${index + 1} of ${validFiles.length}: ${file.name}`
        );

        const formData = new FormData();

        formData.append("file", file);
        formData.append("chat_id", chatId);

        try {
          const response = await fetch(
            `${API_URL}/upload-pdf`,
            {
              method: "POST",
              body: formData,
            }
          );

          const result = await response.json();

          if (!response.ok) {
            throw new Error(
              result.detail || "PDF upload failed."
            );
          }

          setDocuments((previous) => [
            ...previous,
            {
              id: crypto.randomUUID(),
              filename: result.filename,
              totalPages: result.total_pages,
              totalChunks: result.total_chunks,
              status: result.status,
            },
          ]);

          successCount++;

        } catch (error) {
          console.error(
            `Upload failed: ${file.name}`,
            error
          );

          errors.push(
            `${file.name}: ${error.message}`
          );
        }
      }

      setUploadStatus(
        successCount > 0
          ? `${successCount} PDF(s) uploaded successfully.`
          : "No PDFs were uploaded successfully."
      );

      if (errors.length) {
        setUploadError(errors.join("\n"));
      }

    } finally {
      setUploading(false);
    }
  };
  
  // Send message and handle normal chat / RAG streaming
  const sendMessage = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading || uploading) {
      return;
    }

    const userQuestion = question.trim();

    const history = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    // Enable RAG when documents exist in this chat
    const useRAG = documents.length > 0;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userQuestion,
      },
      {
        role: "assistant",
        content: "",
        sources: [],
      },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const endpoint = useRAG
        ? "/chat/rag/stream"
        : "/chat/stream";

      const response = await fetch(
        `${API_URL}${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: userQuestion,
            history,
            chat_id: chatId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(
          () => ({})
        );

        throw new Error(
          errorData.detail || "API request failed."
        );
      }

      if (!response.body) {
        throw new Error("Streaming not supported.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let answer = "";
      let sources = [];
      let finished = false;

      // Update the current assistant message
      const updateAssistantMessage = () => {
        setMessages((previous) => {
          const updated = [...previous];
          const last = updated.length - 1;

          if (
            last < 0 ||
            updated[last].role !== "assistant"
          ) {
            return previous;
          }

          updated[last] = {
            ...updated[last],
            content: answer,
            sources,
          };

          return updated;
        });
      };

      // Process individual SSE events
      const processEvent = (event) => {
        if (!event.trim()) return;

        const lines = event.split(/\r?\n/);

        let eventType = "message";
        const dataLines = [];

        for (const line of lines) {
          if (line.startsWith("event:")) {
            eventType = line.slice(6).trim();
          }

          if (line.startsWith("data:")) {
            dataLines.push(
              line.slice(5).trimStart()
            );
          }
        }

        if (!dataLines.length) return;

        const data = dataLines.join("\n");

        // Handle source citations
        if (eventType === "sources") {
          sources = JSON.parse(data);
          updateAssistantMessage();
          return;
        }

        // Handle streaming errors
        if (eventType === "error") {
          const parsed = JSON.parse(data);

          throw new Error(
            parsed.error || "Streaming failed."
          );
        }

        // Handle stream completion
        if (data === "[DONE]") {
          finished = true;
          return;
        }

        const parsed = JSON.parse(data);

        if (parsed.error) {
          throw new Error(parsed.error);
        }

        // Append incoming tokens
        if (parsed.token) {
          answer += parsed.token;
          updateAssistantMessage();
        }
      };

      // Read the streaming response
      while (!finished) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, {
          stream: true,
        });

        const events = buffer.split(/\r?\n\r?\n/);

        buffer = events.pop() || "";

        for (const event of events) {
          processEvent(event);

          if (finished) break;
        }
      }

      // Process remaining buffered data
      buffer += decoder.decode();

      if (!finished && buffer.trim()) {
        processEvent(buffer);
      }

      updateAssistantMessage();

    } catch (error) {
      console.error("Chat error:", error);

      setMessages((previous) => {
        const updated = [...previous];
        const last = updated.length - 1;

        if (
          last >= 0 &&
          updated[last].role === "assistant"
        ) {
          updated[last] = {
            ...updated[last],
            content:
              "Something went wrong: " + error.message,
          };
        }

        return updated;
      });

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
<aside
  className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
>

  {/* Sidebar Header */}
  <div className="sidebar-top">

    <div className="brand">
      <div className="brand-icon">
        ✦
      </div>

      <span>AI ASSISTANT</span>
    </div>

    <button
      className="icon-button mobile-close"
      onClick={() => setSidebarOpen(false)}
      aria-label="Close sidebar"
    >
      ✕
    </button>

  </div>

  {/* New Chat */}
  <button
    className="new-chat-button"
    onClick={newChat}
    disabled={loading || uploading}
  >
    <span>＋</span>
    New Chat
  </button>

  {/* Navigation */}
  <div className="sidebar-section">

    <span className="sidebar-label">
      WORKSPACE
    </span>

    <button
      type="button"
      className={`sidebar-nav-item ${
        activeView === "chat" ? "active" : ""
      }`}
      onClick={() => {
        setActiveView("chat");
        setSidebarOpen(false);
      }}
    >
      <span>◈</span>
      Chat
    </button>

    <button
      type="button"
      className={`sidebar-nav-item ${
        activeView === "documents" ? "active" : ""
      }`}
      onClick={() => {
        setActiveView("documents");
        setSidebarOpen(false);
      }}
    >
      <span>▤</span>
      Documents

      {documents.length > 0 && (
        <span className="document-count">
          {documents.length}
        </span>
      )}
    </button>

  </div>

  {/* Sidebar Bottom */}
  <div className="sidebar-bottom">

    <div className="connection-card">

      <div className="connection-dot" />

      <div>
        <strong>Ollama Connected</strong>
        <span>Llama 3.2 · Local model</span>
      </div>

    </div>

  </div>

</aside>


      {/* Main workspace */}
      <main className="main-workspace">

        {/* Top navigation */}
        <header className="topbar">

          <div className="topbar-left">

            <button
              className="icon-button menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              ☰
            </button>

            <div className="mobile-brand">
              ✦ AI STUDIO
            </div>

            <div className="model-selector">
              <span className="model-status" />
              <span>Llama 3.2</span>
              <span className="dropdown-arrow">⌄</span>
            </div>

          </div>

          <div className="topbar-right">

            <span className="model-tag">
              {documents.length > 0
                ? "RAG ENABLED"
                : "LOCAL MODEL"}
            </span>

            <button
              className="icon-button"
              title="New chat"
              onClick={newChat}
              disabled={loading || uploading}
            >
              ＋
            </button>

          </div>
        </header>

        {/* Chat content */}
        {/* <section className="chat-area">

          <div className="chat-content">

            {messages.length === 0 ? (

              <div className="welcome-screen">

                <div className="welcome-icon">
                  ✦
                </div>

                <span className="welcome-eyebrow">
                  YOUR PERSONAL AI WORKSPACE
                </span>

                <h1>
                  What can I help you
                  <span> build today?</span>
                </h1>

                <p className="welcome-description">
                  Ask questions, explore ideas, write code,
                  or learn something new with your AI assistant.
                </p>

                <div className="suggestion-grid">

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion(
                        "Explain Python programming with examples"
                      )
                    }
                  >
                    <span className="suggestion-icon purple">
                      ⌘
                    </span>

                    <strong>Learn programming</strong>

                    <span>
                      Understand concepts with examples
                    </span>
                  </button>

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion(
                        "Write a Python program to solve a problem"
                      )
                    }
                  >
                    <span className="suggestion-icon blue">
                      {`</>`}
                    </span>

                    <strong>Write code</strong>

                    <span>
                      Build and debug applications
                    </span>
                  </button>

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion(
                        "Explain artificial intelligence"
                      )
                    }
                  >
                    <span className="suggestion-icon orange">
                      ✧
                    </span>

                    <strong>Explore AI</strong>

                    <span>
                      Discover machine learning and AI
                    </span>
                  </button>

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion(
                        "Give me some project ideas"
                      )
                    }
                  >
                    <span className="suggestion-icon green">
                      ◈
                    </span>

                    <strong>Explore ideas</strong>

                    <span>
                      Find inspiration for your next project
                    </span>
                  </button>

                </div>
              </div>

            ) : (

             
              <div className="messages-list">

                {messages.map((message, index) => (

                  <div
                    key={index}
                    className={`message-row ${message.role}`}
                  >

                    {message.role === "assistant" && (
                      <div className="assistant-avatar">
                        ✦
                      </div>
                    )}

                    <div className="message-content">

                      <div className="message-author">
                        {message.role === "user"
                          ? "You"
                          : "AI Assistant"}
                      </div>

                      {message.role === "assistant" ? (

                        <>
                          <MarkdownRenderer
                            content={message.content}
                          />

                          
                          <SourceList
                            sources={message.sources}
                          />
                        </>

                      ) : (

                        <div className="user-message-bubble">
                          {message.content}
                        </div>

                      )}

                      {message.role === "assistant" &&
                        loading &&
                        index === messages.length - 1 && (
                          <span className="typing-cursor">
                            ▋
                          </span>
                        )}

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>
        </section> */}

        {/* Main content area */}
<section className="chat-area">

  {activeView === "chat" ? (

    <div className="chat-content">

      {messages.length === 0 ? (

        <div className="welcome-screen">

          <div className="welcome-icon">
            ✦
          </div>

          <h1>
            Your AI workspace
          </h1>

          <p className="welcome-description">
            Chat with your local AI assistant or upload
            PDF documents to ask questions using AI.
          </p>

          <button
            className="welcome-upload-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || uploading}
          >
            ＋ Upload PDF documents
          </button>

        </div>

      ) : (

        <div className="messages-list">

          {messages.map((message, index) => (

            <div
              key={index}
              className={`message-row ${message.role}`}
            >

              {message.role === "assistant" && (
                <div className="assistant-avatar">
                  ✦
                </div>
              )}

              <div className="message-content">

                <div className="message-author">
                  {message.role === "user"
                    ? "You"
                    : "AI Assistant"}
                </div>

                {message.role === "assistant" ? (

                  <>
                    <MarkdownRenderer
                      content={message.content}
                    />

                    <SourceList
                      sources={message.sources}
                    />
                  </>

                ) : (

                  <div className="user-message-bubble">
                    {message.content}
                  </div>

                )}

                {message.role === "assistant" &&
                  loading &&
                  index === messages.length - 1 && (
                    <span className="typing-cursor">
                      ▋
                    </span>
                  )}

              </div>

            </div>

          ))}

        </div>

      )}

    </div>

  ) : (

    /* Documents Workspace */
    <div className="documents-page">

      <div className="documents-page-header">

        <div>
          <h2>Documents</h2>

          <p>
            Manage PDFs uploaded to this conversation.
          </p>
        </div>

        <button
          className="document-upload-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading || uploading}
        >
          ＋ Upload PDFs
        </button>

      </div>

      <div className="documents-summary">

        <div>
          <strong>{documents.length}</strong>
          <span>Uploaded documents</span>
        </div>

        <div>
          <strong>
            {documents.reduce(
              (total, doc) => total + (doc.totalPages || 0),
              0
            )}
          </strong>
          <span>Total pages</span>
        </div>

        <div>
          <strong>
            {documents.reduce(
              (total, doc) => total + (doc.totalChunks || 0),
              0
            )}
          </strong>
          <span>Indexed chunks</span>
        </div>

      </div>

      {documents.length === 0 ? (

        <div className="documents-empty">

          <div className="documents-empty-icon">
            ▤
          </div>

          <h3>No documents uploaded</h3>

          <p>
            Upload PDF documents to start asking
            questions using Retrieval-Augmented Generation.
          </p>

          <button
            className="document-upload-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || uploading}
          >
            Upload your first PDF
          </button>

        </div>

      ) : (

        <div className="documents-list">

          {documents.map((document) => (

            <div
              className="document-card"
              key={document.id}
            >

              <div className="document-icon">
                PDF
              </div>

              <div className="document-info">

                <strong>{document.filename}</strong>

                <span>
                  {document.totalPages} pages ·
                  {" "}
                  {document.totalChunks} chunks
                </span>

              </div>

              <span className="document-check">
                Indexed
              </span>

            </div>

          ))}

        </div>

      )}

    </div>

  )}

</section>

        {/* Prompt composer */}
      {activeView === "chat" && (
        <footer className="composer-area">

          {/* Uploaded PDF documents */}
          {documents.length > 0 && (

            <div className="uploaded-documents">

              <div className="uploaded-documents-heading">
                <span>◈ Uploaded documents</span>
                <span>{documents.length} PDF(s)</span>
              </div>

              {documents.map((document) => (

                <div
                  className="uploaded-document"
                  key={document.id}
                >

                  <span className="document-icon">
                    PDF
                  </span>

                  <div className="document-info">
                    <strong>{document.filename}</strong>

                    <span>
                      {document.totalPages} pages ·{" "}
                      {document.totalChunks} chunks
                    </span>
                  </div>

                  <span className="document-check">
                    ✓
                  </span>

                </div>

              ))}

            </div>

          )}

          {/* Upload status */}
          {uploadStatus && (
            <div className="upload-status">
              <span>{uploading ? "◌" : "✓"}</span>
              {uploadStatus}
            </div>
          )}

          {/* Upload errors */}
          {uploadError && (
            <div className="upload-error">
              {uploadError}
            </div>
          )}

          {/* Chat composer */}
          <form
            className="composer"
            onSubmit={sendMessage}
          >

            <textarea
              value={question}
              onChange={(e) =>
                setQuestion(e.target.value)
              }
              placeholder={
                documents.length > 0
                  ? "Ask a question about your documents..."
                  : "Message AI Assistant..."
              }
              rows={1}
              disabled={loading || uploading}
              onKeyDown={(e) => {

                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();

                  e.currentTarget.form.requestSubmit();
                }

              }}
            />

            {/* Hidden PDF input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              hidden
              onChange={handleFileUpload}
            />

            <div className="composer-bottom">

              <div className="composer-tools">

                {/* Attach PDF button */}
                <button
                  type="button"
                  className="attach-button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  disabled={loading || uploading}
                  title="Upload PDF documents"
                >
                  <span>＋</span>
                  <span>Attach PDFs</span>
                </button>

                <span className="composer-hint">
                  ↵ Enter to send · Shift + Enter for new line
                </span>

              </div>

              {/* Send button */}
              <button
                type="submit"
                className="send-button"
                disabled={
                  !question.trim() ||
                  loading ||
                  uploading
                }
                aria-label="Send message"
              >
                {loading ? "..." : "↑"}
              </button>

            </div>

          </form>

          <p className="disclaimer">
            AI can make mistakes. Check important information.
          </p>

        </footer>
      )}
      </main>
    </div>
  );
}

export default App;

