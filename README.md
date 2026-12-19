# HireLens AI

A hackathon project for evidence-based resume review and job posting assistance with FastAPI and Groq.

[Open HireLens](https://hirelens-ai-phi.vercel.app) · [Watch the 3-minute 14-second demo](https://drive.google.com/file/d/1FV-BJTKElWJQtZbhRjoTSrx7afzXykzw/view)

The dashboard opens with six fictional profiles. Click a name to inspect evidence or star a row to shortlist. To try live analysis, choose **New role** and use fictional data only. The public demo sends job and resume text to Groq. Refreshing resets the session.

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


## Run locally

~~~powershell
.\.venv\Scripts\python -m uvicorn main:app --host 127.0.0.1 --port 8137
~~~

Open http://127.0.0.1:8137 and select Load sample role for a synthetic offline walkthrough. For live analysis choose a Groq chat model with JSON object support. Paste a job description, select Analyze role, check the posting and edit criteria before approving the batch.

Upload up to ten text PDFs (15 pages maximum), DOCX or UTF-8 TXT files, up to 4 MB each. Each file needs 20–22,000 readable characters. Scans need external OCR. The browser processes files sequentially. A failed review is flagged separately.

Weighted coverage sums the weights of demonstrated skills plus half the weights of mentions, divided by total active weight. Missing evidence receives zero. Excerpts are checked for exact text after whitespace normalization. This check cannot validate AI interpretations. Review source documents and posting claims manually. Scores measure evidence coverage only. The recruiter controls the shortlist.

## Privacy and scope

Single-user local prototype. No authentication or persistent candidate storage. Refresh clears the session. Groq receives the job description and resume text during live analysis. Contact filtering is partial. Hiding filenames affects display only. Use synthetic documents for demos. Use fictional data only. Vercel deployments limit each running worker to 12 POST requests per minute and 60 per hour. Workers reset and scale independently. These limits are not an account-wide spending cap.

## Tests

~~~powershell
.\.venv\Scripts\python -m pytest -q
~~~


