# 0034 — Voice-note orders on WhatsApp and Telegram

Date: 2026-12-16. Status: accepted.

## Context

Many customers of small Israeli businesses prefer to send a voice note ("two challahs for Friday,
pickup") rather than type. Until now the ordering agent only saw "[הלקוח שלח הקלטה]".

## Decision

- **Webhooks.** The webhook stores only the provider's file reference in `chat_messages.media`:
  the WhatsApp media id or the Telegram `file_id`, plus the duration and size when given, with status
  `pending`. There is no network call in the webhook. Audio is never stored.
- **Reply job.** The `chat_reply` job transcribes the conversation's pending notes before the rules
  and the agent run:
  1. **Claim.** Each note is claimed with `pending → processing`, so a retry or a concurrent job never
     pays twice.
  2. **Download.** From the store's own channel credentials: Graph media URL (on Meta's hosts only),
     or Telegram `getFile`. The size cap is 3 MB, and notes longer than 2 minutes are not transcribed
     (cost cap).
  3. **Transcribe.** OpenAI `POST /v1/audio/transcriptions`, model `gpt-transcribe` (override with
     `TRANSCRIBE_MODEL`), `languages[]=he`. Up to 60 active product titles are sent as `keywords[]`,
     so catalog names are spelled right. Field names come from the official `openai` SDK types,
     v7.76.
  4. **Store.** The message body becomes `🎤 <transcript>`, so rules, the agent and the inbox read it
     like typed text.
- **Agent.** The agent is told that 🎤 messages may contain mistakes. It restates the products and
  quantities it understood, and confirms with the customer before creating the payment link.
  Prices still come only from the server.
- **Failure markers.** The agent understands the following markers and asks the customer to write
  instead, or to send a shorter recording:
  - transcription off;
  - no `OPENAI_API_KEY`;
  - note too long;
  - download or transcription error.
- **Setting.** The owner can turn voice notes off under "ערוצי צ׳אט". The setting is on by default.

## Consequences

- **Privacy.** Customers' voice is sent to OpenAI for transcription. The privacy policy should say
  so.
- **Cost.** Transcription cost is not yet charged to the store. Seconds and bytes are recorded per
  message, ready to be added to the fuel model (ADR 0033).
- **Human mode.** In conversations handled by a person, voice notes are not transcribed yet; the
  inbox shows the marker.
- **Not verified live.** Transcription has not been tested against the real API: no key in
  development.
