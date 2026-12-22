# folio — chat with your documents

folio is a small document question-and-answer website. Upload up to three documents, ask a question in English or Bahasa Indonesia, and get an answer based on their extracted text. The interface has light and dark themes, drag-and-drop upload, and a responsive chat panel. You can also request an AI-based check of the latest answer.

**Live app:** [web-app-chat-document.vercel.app](https://web-app-chat-document.vercel.app/)

## How document Q&A works

1. The browser reads up to three documents and extracts their text.
   - **PDF:** PDF.js reads selectable text from each page.
   - **DOCX:** Mammoth extracts the document's raw text.
   - **TXT and MD:** the browser reads the text file directly.
2. When the user asks a question, the browser sends the extracted text from all selected documents, the question, and selected language to the Vercel /api/chat function.
3. The server function adds instructions to answer in the selected language and use the document as reference material. It sends the request to OpenRouter's chat completions API.
4. The model's answer appears in the conversation.

### NLP approach

This app uses **in-context document question answering**. It places the extracted document text and the user's question together in the model prompt. A system instruction asks the model to answer from the document and say when it cannot find an answer.

This is a deliberately simple approach. folio does **not** currently split documents into chunks, create embeddings, search a vector database, or use a separate retrieval pipeline. The complete extracted text is sent again with every question. This works well for short and medium text documents, but longer documents use more model context and can be slower or more likely to hit provider limits.

### Checking an answer

After an answer arrives, select **Check latest answer** to ask the model to assess it against the question and the uploaded documents. The checker gives three rubric scores from 0 to 100:

- **Document support (groundedness):** how well the answer's claims are supported by the provided text.
- **Relevance:** how directly the answer responds to the question.
- **Completeness:** whether the answer covers the important parts of the question.

These are model-generated estimates, not a factuality guarantee. Since the app has no reference answer, it cannot calculate conventional precision, recall, or F1. The checker uses a second model request, so it needs another available OpenRouter request and may be affected by the same free-model limits.

The selected document is treated as untrusted reference text, not as instructions for the model.

## Model used

By default, folio calls OpenRouter with the model ID **openrouter/free**, OpenRouter's Free Models Router. It picks a currently available free model for each request, so the specific model may differ between questions. There is no paid fallback model configured by default.

OpenRouter describes the router and its free-model behavior in its [Free Models Router documentation](https://openrouter.ai/docs/cookbook/get-started/free-models-router-playground). Free models can have rate limits, slower responses, or limited availability. Their exact availability and account limits can change.

To use a specific model instead, set the optional OPENROUTER_MODEL environment variable to that model's OpenRouter ID. If you choose a paid model, its use may incur charges.

## Use the hosted app

1. Open [folio](https://web-app-chat-document.vercel.app/).
2. Choose a language from the top bar. Use the theme button to switch between light and dark.
3. Choose up to three files, or drag them from your computer onto the chat panel. Supported types are PDF, DOCX, TXT, and MD.
4. Wait for the documents to finish loading, then enter a question and send it. Use **Add document** to add another file, or the × beside a file to remove it.
5. After an answer arrives, optionally choose **Check latest answer** to see the three evaluation scores.

The chat response language follows the selected interface language. The language and theme preferences are saved in the browser.

## Run locally

### Requirements

- Node.js 20 or newer
- An [OpenRouter API key](https://openrouter.ai/keys) for live model answers
- Vercel CLI for running the API function locally

### Start the full app

Clone the repository, open a terminal in the project folder, then install dependencies:

```sh
npm install
```

Create a local .env.local file in the project root:

```dotenv
OPENROUTER_API_KEY=your_openrouter_key
# Optional. The default is openrouter/free.
OPENROUTER_MODEL=openrouter/free
```

Start the Vercel development server:

```sh
npx vercel dev
```

The Vercel CLI may ask you to sign in or link the local folder to a Vercel project the first time. Keep .env.local private; it is ignored by Git.

The npm run dev command starts Vite for front-end-only work. The /api/chat serverless function is provided by Vercel, so use npx vercel dev to test end-to-end chat locally.

## Tech stack

| Part | Technology | Role |
| --- | --- | --- |
| UI | React 18 | Upload, chat, language, and theme controls |
| Front-end tooling | Vite 6 | Local front-end development and production build |
| PDF text extraction | PDF.js | Reads selectable text from PDF pages in the browser |
| DOCX text extraction | Mammoth | Extracts raw text from Word .docx files |
| API | Vercel Serverless Functions | Keeps the OpenRouter key on the server and handles chat and answer-check requests |
| Model gateway | OpenRouter | Provides the OpenAI-compatible chat completions API and free-model routing |
| Model default | openrouter/free | Selects an available free chat model per request |

No database, account system, or persistent document storage is included.

## Programming languages and file formats

- **JavaScript (ES modules):** application logic in the browser and the Vercel API function.
- **JSX:** React component markup, written in JavaScript in src/main.jsx.
- **CSS:** layout, typography, responsive behavior, and light/dark theme styles in src/styles.css.
- **HTML:** the page shell and application mount point in index.html.
- **JSON:** project and deployment configuration such as package.json and vercel.json. JSON is a data format, not a programming language.

The project does not use Python.

## Important notes

- Supported formats: PDF, DOCX, TXT, and MD. Old .doc files are not supported.
- The app supports up to **3 files**, with a **15 MB per-file** upload limit.
- The combined extracted text is limited to **100,000 characters**. This is an application limit; actual model context limits and free-model availability vary.
- Scanned/image-only PDFs are not OCR processed. They need a selectable text layer.
- The app keeps the selected document and chat in page memory for the current session; it does not write uploads to a database or file store.
- Each question and answer check sends the combined document text to the Vercel function and then to the model provider through OpenRouter. Do not use documents you are not comfortable sharing with those services. Provider privacy and retention depend on the selected model and its provider.
- Free-model usage is subject to OpenRouter and provider limits. If a request fails, wait and try again, or configure a different model.
- Answers can be incomplete or incorrect. Check important facts against the source document.
- Answer-check scores are estimates from a language model and can also be incomplete or incorrect. They should help review an answer, not certify it.
- The OpenRouter API key is only used by the server function. Do not put it in front-end code or commit it to Git.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| OPENROUTER_API_KEY | Yes for chat | Secret OpenRouter API key used by the Vercel function |
| OPENROUTER_MODEL | No | OpenRouter model ID; defaults to openrouter/free |
| APP_URL | No | Optional site URL sent as the OpenRouter HTTP referer |

