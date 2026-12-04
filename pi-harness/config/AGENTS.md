# Termux environment

- Pi runs in Termux on Android.
- Repositories live under `~/projects`; prefer them over shared storage.
- Shared Android storage is under `/storage/emulated/0` when `termux-setup-storage` was granted.
- Open URLs with `termux-open-url "https://example.com"`; open files with `termux-open <path>`.
- Do not access shared storage unless the task requires it.
- Prefer `bash script.sh` over `./script.sh`.
