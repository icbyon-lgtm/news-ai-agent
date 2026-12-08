# AI News Application

A title based AI News Application that fetches live news, deduplicates it, then ranks the news by importance. User approval is required before publishing a final briefing.

## Screenshots
**Main live news UI**
![Review Desk](./screenshot1.png)

**Approved live news UI**
![Final Briefing](./screenshot2.png)

## Tech Stack
- **Frontend**: React (Vite), LocalStorage
- **Backend**: Python (FastAPI)
- **AI/ML**: 
  - `sentence-transformers` (MiniLM) for semantic deduplication
  - Google Gemini Flash for categorization and importance ranking

## How it Works
1. Fetches the top 30 RSS articles.
2. Converts titles to embeddings and calculates cosine similarity to remove duplicates (threshold > 0.85).
3. Gemini set the category and importance score (1-10) for the deduplicated titles.
4. The frontend displays the ranked list. User must Approve/Reject each item.
5. Clicking "Finalize" generates a clean briefing.

## Failure Handling (Engineering Choices)
- **LLM Failure Fallback**: If the Gemini API fails, the backend gracefully falls back to returning unranked articles (`[Unknown]`, `0`) instead of crashing the server.
![LLM failure fallback](./screenshot3.png)
- **User-in-the-Loop**: User can approve or reject the news to prevent AI hallucinations or bad rankings.
- **State Persistence**: Used `localStorage` to save user approval progress.

## Future Improvements
- **Multi-Reviewer**: Currently, the app supports a single user approval. The next step is to add authentication and a voting system where an article requires 2 or 3 user approvals to be published. If it receives a rejection, it is removed from the queue.
- **Database Integration**: Save the final approved briefings to database instead of local storage.