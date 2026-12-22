import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as pdfjs from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";
import "./styles.css";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const initialMessages = [{
  role: "assistant",
  text: "Hi there. Upload a document and ask me anything about it. I’ll keep my answers grounded in what you share."
}];

function Icon({ name, size = 20 }) {
  const paths = {
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2"/></>,
    file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 15h8m-8 3h5"/></>,
    send: <><path d="m21 3-7.5 18-3.6-7.9L2 9.5 21 3Z"/><path d="M21 3 10 13"/></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    check: <path d="m5 12 4 4L19 6"/>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

async function extractText(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  if (extension === "pdf") {
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;
    const pages = await Promise.all(Array.from({ length: pdf.numPages }, async (_, index) => {
      const page = await pdf.getPage(index + 1);
      const content = await page.getTextContent();
      return content.items.map(item => item.str).join(" ");
    }));
    return pages.join("\n\n");
  }
  if (extension === "docx") {
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  return file.text();
}

function App() {
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const [document, setDocument] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [messages, setMessages] = useState(initialMessages);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [dragActive, setDragActive] = useState(false);

  async function selectFile(file) {
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(extension)) {
      setNotice("Please choose a PDF, DOCX, TXT, or MD file.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setNotice("This demo supports files up to 15 MB.");
      return;
    }
    setNotice("");
    setDocument({ name: file.name, size: file.size });
    setDocumentText("");
    setMessages(initialMessages);
    try {
      const text = await extractText(file);
      if (!text.trim()) throw new Error("No selectable text was found in this file.");
      setDocumentText(text.slice(0, 100000));
      setMessages([{ ...initialMessages[0], text: `“${file.name}” is ready. What would you like to know?` }]);
    } catch (error) {
      setDocument(null);
      setNotice(error.message || "I couldn't read that document.");
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragActive(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget)) setDragActive(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragActive(false);
    selectFile(event.dataTransfer.files?.[0]);
  }

  async function ask(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || busy || !documentText) return;
    setQuestion("");
    setMessages(current => [...current, { role: "user", text: prompt }]);
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentText, question: prompt })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Something went wrong.");
      setMessages(current => [...current, { role: "assistant", text: result.answer }]);
    } catch (error) {
      setMessages(current => [...current, { role: "assistant", text: error.message || "I couldn't connect. Please try again." }]);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
    }
  }

  const fileSize = document ? (document.size < 1024 * 1024 ? `${Math.max(1, Math.round(document.size / 1024))} KB` : `${(document.size / 1024 / 1024).toFixed(1)} MB`) : "";

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="/" aria-label="folio home"><span className="brand-mark">f.</span><span>folio</span></a>
      <span className="topbar-note"><span className="status-dot" />A little space for your documents</span>
      <a className="topbar-link" href="https://openrouter.ai/" target="_blank" rel="noreferrer">Open models <span aria-hidden="true">↗</span></a>
    </header>

    <section className="workspace">
      <div className="intro">
        <div className="eyebrow"><span className="eyebrow-line" />YOUR DOCUMENT, UNDERSTOOD</div>
        <h1>Good questions<br />start <em>right here.</em></h1>
        <p className="intro-copy">Bring a document. Get a thoughtful answer.<br className="desktop-break" /> No digging through pages required.</p>
      </div>

      <section className="chat-card" aria-label="Document chat">
        <div className="chat-header">
          <div className="chat-title"><span className="ai-icon"><Icon name="sparkle" size={17} /></span><div><strong>Your conversation</strong><span>Grounded in your document</span></div></div>
          {document && <button className="remove-file" onClick={() => { setDocument(null); setDocumentText(""); setMessages(initialMessages); }} aria-label="Remove document"><Icon name="close" size={16} /></button>}
        </div>

        {document && <div className="file-chip"><span className="file-chip-icon"><Icon name="file" size={16} /></span><span className="file-chip-name">{document.name}</span><span className="file-chip-size">{fileSize}</span><span className="file-ready"><Icon name="check" size={14} /></span></div>}

        <div className="messages" aria-live="polite">
          {messages.map((message, index) => <div className={`message-row ${message.role}`} key={index}>
            {message.role === "assistant" && <span className="message-avatar"><Icon name="sparkle" size={15} /></span>}
            <div className={`message-bubble ${message.role}`}>{message.text}</div>
          </div>)}
          {busy && <div className="message-row assistant"><span className="message-avatar"><Icon name="sparkle" size={15} /></span><div className="message-bubble assistant typing"><i/><i/><i/></div></div>}
          <div ref={endRef} />
        </div>

        {notice && <p className="notice" role="alert">{notice}</p>}

        {!document && <button className={`upload-area ${dragActive ? "drag-active" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} aria-label="Choose or drop a document">
          <span className="upload-icon"><Icon name="upload" size={20} /></span>
          <span className="upload-copy"><strong>{dragActive ? "Drop your document here" : "Choose or drop a document"}</strong><span>PDF, DOCX, TXT, or MD · up to 15 MB</span></span>
          <span className="upload-arrow">↗</span>
        </button>}

        {document && <button className="add-another" onClick={() => inputRef.current?.click()}><Icon name="upload" size={15} /> Replace document</button>}
        <form className="composer" onSubmit={ask}>
          <input value={question} onChange={event => setQuestion(event.target.value)} placeholder={documentText ? "Ask anything about your document…" : "Upload a document to get started…"} disabled={!documentText || busy} aria-label="Your question" />
          <button className="send-button" disabled={!question.trim() || !documentText || busy} aria-label="Send question"><Icon name="send" size={17} /></button>
        </form>
        <div className="privacy-note"><span className="tiny-lock">✳</span> Your file stays in this session and is never stored by folio.</div>
      </section>

      <div className="hint-row"><span className="hint-label">TRY ASKING</span><button onClick={() => setQuestion("Can you summarize the main points?")}>“Can you summarize the main points?”</button><span className="hint-divider">·</span><button onClick={() => setQuestion("What should I pay attention to?")}>“What should I pay attention to?”</button></div>
    </section>
    <footer className="footer"><span>Made for the curious.</span><span>Powered by open models <span className="footer-spark">✳</span></span></footer>
    <input ref={inputRef} className="hidden-input" type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ""; }} />
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);

