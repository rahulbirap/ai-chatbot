
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

import "highlight.js/styles/github-dark.css";
import "./App.css";

function extractText(node) {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);

  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }

  if (node?.props?.children) {
    return extractText(node.props.children);
  }

  return "";
}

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

function App() {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const newChat = () => {
    if (loading) return;
    setMessages([]);
    setQuestion("");
    setSidebarOpen(false);
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    const history = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userQuestion },
      { role: "assistant", content: "" },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:8000/chat/stream",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: userQuestion,
            history,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("API request failed");
      }

      if (!response.body) {
        throw new Error("Streaming not supported");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let answer = "";
      let finished = false;

      const updateAnswer = (token) => {
        answer += token;

        setMessages((prev) => {
          const updated = [...prev];
          const last = updated.length - 1;

          updated[last] = {
            role: "assistant",
            content: answer,
          };

          return updated;
        });
      };

      const processEvent = (event) => {
        const dataLine = event
          .split(/\r?\n/)
          .find((line) => line.startsWith("data:"));

        if (!dataLine) return;

        const data = dataLine.slice(5).trim();

        if (data === "[DONE]") {
          finished = true;
          return;
        }

        const parsed = JSON.parse(data);

        if (parsed.error) {
          throw new Error(parsed.error);
        }

        if (parsed.token) {
          updateAnswer(parsed.token);
        }
      };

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

      // Process any remaining buffered event
      buffer += decoder.decode();

      if (!finished && buffer.trim()) {
        processEvent(buffer);
      }

    } catch (error) {
      console.error(error);

      setMessages((prev) => {
        const updated = [...prev];
        const last = updated.length - 1;

        updated[last] = {
          role: "assistant",
          content: "Something went wrong: " + error.message,
        };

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
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-icon">
              <span>✦</span>
            </div>
            <span>AI STUDIO</span>
          </div>

          <button
            className="icon-button mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <button
          className="new-chat-button"
          onClick={newChat}
          disabled={loading}
        >
          <span>＋</span>
          New chat
        </button>

        <div className="sidebar-section">
          <span className="sidebar-label">YOUR WORKSPACE</span>

          <div className="sidebar-info">
            <span className="sidebar-item-icon">◈</span>
            <span>AI Assistant</span>
          </div>

          <div className="sidebar-info">
            <span className="sidebar-item-icon">⌘</span>
            <span>Local AI models</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <div className="connection-dot" />
            <div>
              <strong>Ollama Connected</strong>
              <span>Local model running</span>
            </div>
          </div>

          <div className="profile">
            <div className="profile-avatar">U</div>
            <div className="profile-details">
              <strong>My Workspace</strong>
              <span>Personal assistant</span>
            </div>
            <span className="profile-menu">•••</span>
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

            <div className="mobile-brand">✦ AI STUDIO</div>

            <div className="model-selector">
              <span className="model-status" />
              <span>Llama 3.2</span>
              <span className="dropdown-arrow">⌄</span>
            </div>
          </div>

          <div className="topbar-right">
            <span className="model-tag">LOCAL MODEL</span>
            <button
              className="icon-button"
              title="New chat"
              onClick={newChat}
              disabled={loading}
            >
              ＋
            </button>
          </div>
        </header>

        {/* Chat content */}
        <section className="chat-area">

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
                      setQuestion("Explain Python programming with examples")
                    }
                  >
                    <span className="suggestion-icon purple">⌘</span>
                    <strong>Learn programming</strong>
                    <span>Understand concepts with examples</span>
                  </button>

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion("Write a Python program to solve a problem")
                    }
                  >
                    <span className="suggestion-icon blue">{`</>`}</span>
                    <strong>Write code</strong>
                    <span>Build and debug applications</span>
                  </button>

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion("Explain artificial intelligence")
                    }
                  >
                    <span className="suggestion-icon orange">✧</span>
                    <strong>Explore AI</strong>
                    <span>Discover machine learning and AI</span>
                  </button>

                  <button
                    className="suggestion-card"
                    onClick={() =>
                      setQuestion("Give me some project ideas")
                    }
                  >
                    <span className="suggestion-icon green">◈</span>
                    <strong>Explore ideas</strong>
                    <span>Find inspiration for your next project</span>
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

                    {message.role === "assistant" ? (

                      <div className="assistant-avatar">
                        ✦
                      </div>

                    ) : null}

                    <div className="message-content">

                      <div className="message-author">
                        {message.role === "user"
                          ? "You"
                          : "AI Assistant"}
                      </div>

                      {message.role === "assistant" ? (
                        <MarkdownRenderer
                          content={message.content}
                        />
                      ) : (
                        <div className="user-message-bubble">
                          {message.content}
                        </div>
                      )}

                      {message.role === "assistant" &&
                        loading &&
                        index === messages.length - 1 && (
                          <span className="typing-cursor">▋</span>
                        )}

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

        </section>

        {/* Prompt composer */}
        <footer className="composer-area">

          <form
            className="composer"
            onSubmit={sendMessage}
          >

            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Message AI Assistant..."
              rows={1}
              disabled={loading}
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

            <div className="composer-bottom">

              <div className="composer-tools">
                <span className="composer-hint">
                  ↵ Enter to send · Shift + Enter for new line
                </span>
              </div>

              <button
                type="submit"
                className="send-button"
                disabled={!question.trim() || loading}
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

      </main>
    </div>
  );
}

export default App;
