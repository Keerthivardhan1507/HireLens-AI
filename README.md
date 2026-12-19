# HireLens AI

A hackathon project for evidence-based resume review and job posting assistance with FastAPI and Groq.

## Setup

Use Python 3.13 and uv. From the repository root run these commands in PowerShell.

~~~powershell
uv venv --python 3.13
uv pip sync requirements.txt
uv pip check
if (!(Test-Path .env)) { Copy-Item .env.example .env }
~~~

Set GROQ_API_KEY and GROQ_MODEL locally in .env. Keep credentials and candidate documents out of Git. Use synthetic resumes for demos.

Edit requirements.in to change dependencies and run `uv pip compile requirements.in -o requirements.txt` before syncing again.

This initial scaffold contains the environment and directory layout. Application development follows.
