import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as pdfjs from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";
import "./styles.css";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const copy = {
  en: {
    tagline: "A little space for your documents",
    models: "Open models",
    eyebrow: "YOUR DOCUMENT, UNDERSTOOD",
    headingTop: "Good questions",
    headingStart: "start",
    headingEnd: "right here.",
    introTop: "Bring a document. Get a thoughtful answer.",
    introBottom: "No digging through pages required.",
    conversation: "Your conversation",
    grounded: "Grounded in your document",
    welcome: "Hi there. Upload a document and ask me anything about it. I’ll keep my answers grounded in what you share.",
    ready: name => `“${name}” is ready. What would you like to know?`,
    remove: "Remove document",
    supported: "PDF, DOCX, TXT, or MD · up to 15 MB",
    choose: "Choose or drop a document",
    drop: "Drop your document here",
    replace: "Replace document",
    askPlaceholder: "Ask anything about your document…",
    uploadFirst: "Upload a document to get started…",
    send: "Send question",
    privacy: "Your file stays in this session and is never stored by folio.",
    tryAsking: "TRY ASKING",
    summary: "Can you summarize the main points?",
    attention: "What should I pay attention to?",
    made: "Made for the curious.",
    language: "Language",
    theme: "Switch theme",
    dark: "Dark",
    light: "Light",
    unsupported: "Please choose a PDF, DOCX, TXT, or MD file.",
    tooLarge: "This demo supports files up to 15 MB.",
    unreadable: "I couldn't read that document.",
    error: "Something went wrong.",
    connection: "I couldn't connect. Please try again.",
    unexpectedResponse: status => `The chat service returned an unexpected response (HTTP ${status}). Please try again. If it continues, check the Vercel function logs.`,
    timeout: "The model took too long to respond. Please try again.",
    requestFailed: "The request could not be completed. Please try again."
  },
  id: {
    tagline: "Ruang kecil untuk dokumen Anda",
    models: "Model terbuka",
    eyebrow: "DOKUMEN ANDA, DIPAHAMI",
    headingTop: "Pertanyaan bagus",
    headingStart: "dimulai",
    headingEnd: "di sini.",
    introTop: "Unggah dokumen. Dapatkan jawaban yang jelas.",
    introBottom: "Tak perlu mencari-cari di banyak halaman.",
    conversation: "Percakapan Anda",
    grounded: "Berdasarkan dokumen Anda",
    welcome: "Halo. Unggah dokumen dan tanyakan apa saja. Jawaban saya akan merujuk pada isi dokumen Anda.",
    ready: name => `“${name}” siap. Apa yang ingin Anda ketahui?`,
    remove: "Hapus dokumen",
    supported: "PDF, DOCX, TXT, atau MD · maks. 15 MB",
    choose: "Pilih atau jatuhkan dokumen",
    drop: "Jatuhkan dokumen di sini",
    replace: "Ganti dokumen",
    askPlaceholder: "Tanyakan apa saja tentang dokumen…",
    uploadFirst: "Unggah dokumen untuk memulai…",
    send: "Kirim pertanyaan",
    privacy: "File Anda hanya ada di sesi ini dan tidak disimpan oleh folio.",
    tryAsking: "COBA TANYAKAN",
    summary: "Bisakah Anda merangkum poin-poin utama?",
    attention: "Apa yang perlu saya perhatikan?",
    made: "Dibuat untuk yang ingin tahu.",
    language: "Bahasa",
    theme: "Ganti tema",
    dark: "Gelap",
    light: "Terang",
    unsupported: "Pilih file PDF, DOCX, TXT, atau MD.",
    tooLarge: "Ukuran file demo ini maksimal 15 MB.",
    unreadable: "Dokumen ini tidak dapat dibaca.",
    error: "Terjadi kesalahan.",
    connection: "Tidak dapat terhubung. Silakan coba lagi.",
    unexpectedResponse: status => `Layanan chat mengirim respons yang tidak terduga (HTTP ${status}). Coba lagi. Jika berulang, periksa log fungsi Vercel.`,
    timeout: "Model terlalu lama merespons. Silakan coba lagi.",
    requestFailed: "Permintaan tidak dapat diproses. Silakan coba lagi."
  }
};

function Icon({ name, size = 20 }) {
  const paths = {
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2"/></>,
    file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 15h8m-8 3h5"/></>,
    send: <><path d="m21 3-7.5 18-3.6-7.9L2 9.5 21 3Z"/><path d="M21 3 10 13"/></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"/><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    moon: <path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>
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
  const [language, setLanguage] = useState(() => localStorage.getItem("folio-language") || "en");
  const [theme, setTheme] = useState(() => localStorage.getItem("folio-theme") || "light");
  const t = copy[language] || copy.en;
  const [document, setDocument] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [messages, setMessages] = useState([{ role: "assistant", text: (copy[language] || copy.en).welcome }]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    localStorage.setItem("folio-language", language);
    localStorage.setItem("folio-theme", theme);
    window.document.documentElement.dataset.theme = theme;
  }, [language, theme]);

  function changeLanguage(nextLanguage) {
    setLanguage(nextLanguage);
    setMessages(current => {
      if (current.length !== 1 || current[0].role !== "assistant") return current;
      const nextCopy = copy[nextLanguage] || copy.en;
      return [{ role: "assistant", text: document ? nextCopy.ready(document.name) : nextCopy.welcome }];
    });
  }

  async function selectFile(file) {
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(extension)) {
      setNotice(t.unsupported);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setNotice(t.tooLarge);
      return;
    }
    setNotice("");
    setDocument({ name: file.name, size: file.size });
    setDocumentText("");
    setMessages([{ role: "assistant", text: t.welcome }]);
    try {
      const text = await extractText(file);
      if (!text.trim()) throw new Error("No selectable text was found in this file.");
      setDocumentText(text.slice(0, 100000));
      setMessages([{ role: "assistant", text: t.ready(file.name) }]);
    } catch (error) {
      setDocument(null);
      setNotice(error.message === "No selectable text was found in this file." ? t.unreadable : error.message || t.unreadable);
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
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 27000);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentText, question: prompt, language }),
        signal: controller.signal
      });
      const raw = await response.text();
      let result;
      try {
        result = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(t.unexpectedResponse(response.status));
      }
      if (!response.ok) throw new Error(result.error || t.error);
      if (typeof result.answer !== "string") throw new Error(t.unexpectedResponse(response.status));
      setMessages(current => [...current, { role: "assistant", text: result.answer }]);
    } catch (error) {
      const message = error.name === "AbortError" ? t.timeout : error.message || t.requestFailed;
      setMessages(current => [...current, { role: "assistant", text: message }]);
    } finally {
      window.clearTimeout(timeoutId);
      setBusy(false);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth" }));
    }
  }

  const fileSize = document ? (document.size < 1024 * 1024 ? `${Math.max(1, Math.round(document.size / 1024))} KB` : `${(document.size / 1024 / 1024).toFixed(1)} MB`) : "";

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="/" aria-label="folio home"><span className="brand-mark">f.</span><span>folio</span></a>
      <span className="topbar-note"><span className="status-dot" />{t.tagline}</span>
      <div className="topbar-actions">
        <label className="language-control">
          <span className="sr-only">{t.language}</span>
          <select aria-label={t.language} value={language} onChange={event => changeLanguage(event.target.value)}>
            <option value="en">English</option>
            <option value="id">Bahasa Indonesia</option>
          </select>
        </label>
        <button className="theme-toggle" type="button" onClick={() => setTheme(current => current === "light" ? "dark" : "light")} aria-label={t.theme} title={t.theme}>
          <Icon name={theme === "light" ? "moon" : "sun"} size={16} /><span>{theme === "light" ? t.dark : t.light}</span>
        </button>
        <a className="topbar-link" href="https://openrouter.ai/" target="_blank" rel="noreferrer">{t.models} <span aria-hidden="true">↗</span></a>
      </div>
    </header>

    <section className="workspace">
      <div className="intro">
        <div className="eyebrow"><span className="eyebrow-line" />{t.eyebrow}</div>
        <h1>{t.headingTop}<br />{t.headingStart} <em>{t.headingEnd}</em></h1>
        <p className="intro-copy">{t.introTop}<br className="desktop-break" /> {t.introBottom}</p>
      </div>

      <section className="chat-card" aria-label="Document chat">
        <div className="chat-header">
          <div className="chat-title"><span className="ai-icon"><Icon name="sparkle" size={17} /></span><div><strong>{t.conversation}</strong><span>{t.grounded}</span></div></div>
          {document && <button className="remove-file" onClick={() => { setDocument(null); setDocumentText(""); setMessages([{ role: "assistant", text: t.welcome }]); }} aria-label={t.remove}><Icon name="close" size={16} /></button>}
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

        {!document && <button className={`upload-area ${dragActive ? "drag-active" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} aria-label={t.choose}>
          <span className="upload-icon"><Icon name="upload" size={20} /></span>
          <span className="upload-copy"><strong>{dragActive ? t.drop : t.choose}</strong><span>{t.supported}</span></span>
          <span className="upload-arrow">↗</span>
        </button>}

        {document && <button className="add-another" onClick={() => inputRef.current?.click()}><Icon name="upload" size={15} /> {t.replace}</button>}
        <form className="composer" onSubmit={ask}>
          <input value={question} onChange={event => setQuestion(event.target.value)} placeholder={documentText ? t.askPlaceholder : t.uploadFirst} disabled={!documentText || busy} aria-label={t.askPlaceholder} />
          <button className="send-button" disabled={!question.trim() || !documentText || busy} aria-label={t.send}><Icon name="send" size={17} /></button>
        </form>
        <div className="privacy-note"><span className="tiny-lock">✳</span> {t.privacy}</div>
      </section>

      <div className="hint-row"><span className="hint-label">{t.tryAsking}</span><button onClick={() => setQuestion(t.summary)}>“{t.summary}”</button><span className="hint-divider">·</span><button onClick={() => setQuestion(t.attention)}>“{t.attention}”</button></div>
    </section>
    <footer className="footer"><span>{t.made}</span><span>{t.models} <span className="footer-spark">✳</span></span></footer>
    <input ref={inputRef} className="hidden-input" type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ""; }} />
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);

