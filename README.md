# LEXIQUE AI Studio

LEXIQUE French vocabulary-learning agent prototype. This repository is independent from the production LEXIQUE website and does not connect to its Supabase project or user data.

## Local model configuration

- **Primary model:** `qwen2.5:3b` (default)
- **Backup model:** `qwen3:4b` (manual fallback)
- **Runtime:** Ollama on the user's computer
- **Ollama endpoint:** `http://localhost:11434`

Open the GitHub Pages Studio, confirm Ollama is running, and click **检测 Ollama 连接**. The model selector defaults to `qwen2.5:3b`; choose `qwen3:4b` only when testing or using the backup model. Save the selection with **保存设置**.

The performance panel defaults to comparing the primary model (`qwen2.5:3b`) against the backup (`qwen3:4b`). Tests run sequentially to avoid loading both models at the same time.

Model availability depends on which models are installed locally in Ollama. This prototype has not been browser end-to-end tested after every code change; verify the connection and a short vocabulary prompt after deployment.
