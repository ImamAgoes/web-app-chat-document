# folio

A simple document Q&A app. Upload a PDF, Word document, text file, or Markdown file and ask questions grounded in its contents.
The interface includes English and Bahasa Indonesia options plus a light/dark theme switcher. Both preferences stay saved in the browser.

## Stack

- React + Vite
- Browser-side text extraction with PDF.js and Mammoth
- Vercel serverless function
- OpenRouter chat completions (OpenRouter's free model router by default)

## Run locally

Requires Node.js 20 or newer.

```sh
npm install
npm run dev
```

For local chat requests, run the Vercel development server instead:

```sh
npx vercel dev
```

Set `OPENROUTER_API_KEY` in a local `.env` file or in the Vercel project environment settings. Optionally set `OPENROUTER_MODEL` to another OpenRouter model ID. The API key stays on the server.

## Deploy on Vercel

Import this repository into Vercel, add `OPENROUTER_API_KEY` as an environment variable, then deploy. No database or document storage is used.

## Notes

- Supported files: PDF (selectable text), DOCX, TXT, and MD, up to 15 MB.
- Extracted document text is sent to the selected model for answering and is not stored by this app.
- Scanned PDFs without a text layer are not OCR processed.
- The demo limits extracted text to 100,000 characters per request.
- OpenRouter's free model availability and rate limits can change; the default `openrouter/free` router selects an available free chat model. Set `OPENROUTER_MODEL` to use a different model.

