# PHASE 5 — BYOK AND MANAGED AI PROVIDER GATEWAY

## Objective

Allow users to connect their own AI provider keys while preserving Codo-managed AI.

## Implementation prompt

Implement the secure AI provider gateway.

### 5.1 AI modes

Managed AI: Codo supplies the provider connection and includes a monthly allowance.

BYOK: Users connect their own supported provider credentials and pay their provider directly.

### 5.2 Providers

Implement: Groq as the first managed provider. Groq BYOK. OpenAI BYOK adapter. Anthropic BYOK adapter. Expose additional providers only after integration tests pass. Maintain configurable model metadata.

### 5.3 Provider settings

Create /app/providers. Users can: select provider; add API key; test connection; select supported model; set default provider; replace credentials; disconnect provider; view connection status. Explain provider billing clearly.

### 5.4 Credential security

Implement: server-side encryption; authenticated encryption; external encryption-key management; key versioning; key rotation support; server-only decryption; ownership verification; masked display; credential replacement and deletion.

Never store plaintext API keys. Never return decrypted credentials to the browser. Never log credentials.

### 5.5 Gateway

The AI gateway must: resolve the provider; resolve the correct credentials; validate account entitlements; validate usage limits; validate model capabilities; submit the request; validate the response; normalise errors; track usage; return only required output.

### 5.6 Usage tracking

Record: user; project; provider; model; managed/BYOK mode; timestamp; input/output tokens where available; estimated cost where applicable; success/failure; duration.

Never store API keys in usage records. Avoid storing full prompts or source code in operational logs unless explicitly required and disclosed.

### 5.7 Rate limiting

Enforce: generation limits; connection-test limits; concurrency limits; abuse prevention; timeout handling.

## Acceptance criteria

BYOK connection works. Managed AI works. Credentials remain encrypted. User isolation is tested. Credentials never appear in client responses. Usage tracking works. Provider errors are handled. Rate limiting works.

Stop after Phase 5.
