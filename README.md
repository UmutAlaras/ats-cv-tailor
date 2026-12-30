# ATS Tailor

ATS Tailor adapts your CV to a job description, entirely in the browser. You keep one Master Profile with everything you have done. For each application, an AI model reorders and rephrases it for the posting, a rule-based check compares the result with your profile, and your browser exports it as a PDF with selectable text.

It exists because AI-written CVs often contain invented facts, and because many CV builders export layouts or images that applicant tracking systems (ATS) read badly. There is no server, no account, no build step and no dependency: just HTML, CSS and JavaScript.

## Features

- Master Profile editor with a form view and a JSON view that stay in sync, plus JSON import and export.
- Keyword gap analysis: a local scan of the job description that works without any AI.
- Mode A: tailoring with your own API key for Google Gemini, OpenAI or Anthropic.
- Mode B: copy a prompt into any AI chat and paste the JSON answer back. No key needed.
- Integrity audit that lists everything it removed or could not confirm.
- Line-by-line editing of the tailored CV in the preview.
- Copy as plain text, for application forms with a text field.
- A4 preview with a page estimate, for both the master and the tailored version.
- CVs in seven languages: English, Turkish, German, French, Spanish, Portuguese and Russian.
- Interface in English or Turkish. It does not affect the language of the CV.
- PDF export through the browser's print function: one column, standard fonts, no images or tables.
- Everything is saved in your browser. A fictional sample profile is included.

## Quick start

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server
```

Then open <http://localhost:8000>. The first visit shows sample data. Select **Reset all** to start empty, or edit the sample.

## Deploy to GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings > Pages**.
3. Under **Build and deployment**, choose **GitHub Actions** as the source.
4. The next push to `main` publishes the app at `https://<username>.github.io/ats-cv-tailor/`. To publish without a push, run the workflow **Publish site** in the **Actions** tab.

The workflow in `.github/workflows/pages.yml` runs the tests first, so a broken version does not replace the live one. A new file that the page loads must be added to its copy step.

All paths are relative, so it also works under another repository name.

## Mode A: with your API key

Open **Settings**, choose a provider, paste a key and save. Then paste a job description and select **Tailor with AI**.

| Provider | Where to get a key | Default model |
| --- | --- | --- |
| Google Gemini | <https://aistudio.google.com/apikey> | `gemini-3.5-flash-lite` |
| OpenAI | <https://platform.openai.com/api-keys> | `gpt-6.1-terra` |
| Anthropic | <https://platform.claude.com/settings/keys> | `claude-opus-5-6` |

- If a default model is retired later, choose a current one in Settings.
- `claude-opus-5-6` needs 30-day data retention in your Anthropic organisation. If that is not an option, choose another model.
- **Load available models** lists the models your key can use. You can also type any model name.

## Mode B: without a key

1. Fill in the Master Profile and paste the job description.
2. Select **Copy AI Prompt** and paste it into any AI chat.
3. Copy the whole answer. Text or code fences around the JSON are ignored.
4. Select **Paste AI JSON Response**, paste the answer and apply it.

The pasted answer goes through the same validation and integrity checks as Mode A.

## Edit the tailored CV

Select **Edit text** above the preview and click a line to change it. An emptied line is left out of the CV. Enter goes to the next line, Esc undoes the current one, and **Undo edits** restores all of them.

Edits belong to the current result. They are saved with it, and a new AI result replaces them after asking. New facts belong in the Master Profile, so that every later CV can use them. Your own edits are not checked by the integrity guard.

## Export the PDF

Select **Print / Save PDF**, or press Ctrl+P (Cmd+P on a Mac). In the print dialog:

- Destination: **Save as PDF**
- Paper size: **A4**
- **Headers and footers**: off

The version shown in the preview is the one that prints. Native printing keeps the CV as real text that can be selected, searched and parsed. Tools that take a picture of the page and put it in a PDF do not.

For portals that ask for text instead of a file, **Copy text** copies the same version without line breaks inside sentences.

## How the integrity guard works

The AI is never trusted for facts. Its answer must match the schema below, and then plain code compares it with your Master Profile.

**Never taken from the AI:** companies, dates, locations, project names, education, languages and certifications. Entries are joined by `id`, and everything except the text comes from your profile. Job titles change only when the CV is translated, and the audit lists each one.

**Removed:**

- Bullets with a number that the same entry of your profile does not contain. "25 shipments" does not support "25%", "$25" or "25 years".
- Summaries with a number that appears nowhere in your profile. Your own summary is used instead.
- Text that claims a skill the AI itself lists as missing.
- Skills that are not in your profile, and entries with unknown or repeated ids.

If an entry loses all its bullets, your original bullets are restored.

**Marked as a warning, for you to decide:**

- Known skills, job keywords and capitalised names that are not in your profile, such as an unknown client or tool.
- A tool that your profile mentions elsewhere, but not for that entry.
- Quantities written as words, and everyday terms such as "communication" that the AI lists as missing.
- Text with little overlap with your own words.
- Results that are older than your latest profile or job description changes.

**What it cannot catch:** exaggeration ("led" instead of "helped with"), invented duties described in ordinary words, a real number attached to the wrong thing (25 customers instead of 25 shipments), and wrong translations. Read every tailored CV before you send it.

## Data formats

### AI response

The answer must contain exactly these seven keys. Extra keys are ignored and reported.

```json
{
  "matchScore": 72,
  "matchedKeywords": ["Incoterms"],
  "missingKeywords": ["SAP"],
  "tailoredSummary": "...",
  "tailoredExperience": [{ "id": "exp-1", "role": "...", "bullets": ["..."] }],
  "tailoredProjects": [{ "id": "proj-1", "bullets": ["..."] }],
  "prioritizedSkills": ["Microsoft Excel"]
}
```

`matchScore` is an integer from 0 to 100. It is the model's own estimate, not a score from a real ATS.

### Master Profile

This is the format of the JSON view and of exported files. Missing fields are filled in, and dates are free text.

```json
{
  "schemaVersion": 1,
  "personal": {
    "fullName": "", "headline": "", "email": "", "phone": "",
    "location": "", "linkedin": "", "github": "", "website": ""
  },
  "summary": "",
  "experience": [{
    "id": "exp-1", "role": "", "company": "", "location": "",
    "startDate": "Sep 2024", "endDate": "Present", "bullets": [""]
  }],
  "projects": [{
    "id": "proj-1", "name": "", "role": "", "link": "",
    "startDate": "", "endDate": "", "technologies": [""], "bullets": [""]
  }],
  "education": [{
    "id": "edu-1", "degree": "", "institution": "", "location": "",
    "startDate": "", "endDate": "", "details": [""]
  }],
  "skills": [{ "id": "skill-1", "category": "", "items": [""] }],
  "languages": [{ "id": "lang-1", "name": "", "level": "" }],
  "certifications": [{ "id": "cert-1", "name": "", "issuer": "", "date": "" }]
}
```

## Privacy and security

**Stored in this browser (`localStorage`):** your profile, the job description, the last AI result, and your settings including API keys. **Reset all** deletes all of it and leaves an empty form. Exported files never contain API keys.

**Sent to the AI provider:** the job description and your profile without the name, email, phone, location and link fields. If your name, email, phone number or links also appear in other text, exact matches of five characters or more are replaced with `[private]`, links also in their short form. Other personal details that you write in free text, such as a city in your summary, are sent. In Mode A, requests go straight from your browser to the provider you chose. There is no analytics or tracking.

**API keys:**

- Keys are stored unencrypted. Do not save one on a shared computer.
- All sites under the same `<username>.github.io` address share this storage, so any other page you publish there could read your keys. A custom domain or a separate account avoids this.
- Use a restricted key and set a spend limit.
- Free tiers may use your input for training. Check the provider's terms, or use a paid tier.

## Languages

### CV

The AI writes the CV in the language of the job description. These languages are fully supported: English, Turkish, German, French, Spanish, Portuguese and Russian. That covers language detection, section headings, dates, the keyword scan with inflected forms, and the units and amounts that the integrity guard compares.

In other languages the AI still writes the CV, but the headings are normally English and the keyword scan finds little. A closely related language can be mistaken for a supported one.

These stay as you typed them: skills and their categories, companies, project names, technologies, education, languages, certifications and locations. Entries that the AI leaves out are kept in the language of your profile. For a CV fully in one language, change those lines with **Edit text**, or keep a second profile file in that language.

### Interface

The list at the top right switches between English and Turkish. The English texts in the code are the keys of the translations in `lang-tr.js`. To add a language, follow the note at the top of that file. The tests report every text without a translation.

## Known limits

- Tested only in Chromium. Other browsers need to be recent; layout and printing there are unverified.
- The provider integrations were tested with simulated responses, not with the real APIs.
- The Portuguese and Russian headings, terms and rules have not been reviewed by native speakers.
- No tool can guarantee how an ATS reads or ranks a CV.
- The keyword scan uses a built-in list, strongest in trade, logistics, business and software. Specialist terms from other fields can be missed.
- The page count is an estimate. Check the print preview.
- With the app open in two tabs, the last edit wins. The other tab shows a notice to reload.

## Tests

The tests need Node.js 22 or later and no packages:

```sh
node --test
```

They cover the integrity guard, the answer parser, the prompt, the keyword scan, the translations and the page structure. GitHub Actions runs them for every pull request and every push to `main`.

## Project structure

```text
index.html   Page structure, dialogs and content security policy
style.css    Screen interface, A4 preview and print rules
lang-tr.js   Turkish interface texts
app.js       State, keyword scan, prompt, providers, integrity guard, preview
tests/       Tests for the pure functions and the page structure
README.md    This file
LICENSE      MIT License
```

## License

[MIT](LICENSE)
