import feedparser
import google.generativeai as genai
import json
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sentence_transformers import SentenceTransformer, util

genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))
llm = genai.GenerativeModel("gemini-3.8-flash")

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

RSS_URL = "http://feeds.bbci.co.uk/news/world/rss.xml"
model = SentenceTransformer("all-MiniLM-L6-v2")  

THRESHOLD = 0.85

def categorize_and_rank(articles):
    titles = "\n".join(f"{i}. {a['title']}" for i, a in enumerate(articles))
    prompt = f"""You are a news editor. For each headline below, return a JSON array.
Each item must have: 
"id" (the number), 
"category" (one word, e.g. Politics/ Tech/ Business/ World/ Health/ Sports), 
"importance" (1-10 integer).

Headlines:
{titles}

Return ONLY the JSON array, no markdown, no explanation.
"""

    response = llm.generate_content(prompt)
    text = response.text.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    return json.loads(text.strip())

@app.get("/api/news")
def get_news():
    feed = feedparser.parse(RSS_URL)
    articles = []
    for i, entry in enumerate(feed.entries[:30]):  
        articles.append({
            "id": i,
            "title": entry.title,
            "link": entry.link,
            "summary": entry.get("summary", ""),
        })

    if not articles:
        return {"news": []}

    titles = [article["title"] for article in articles]
    embeddings = model.encode(titles, convert_to_tensor=True)

    deduplicated_articles = []
    deduplicated_articles_indices = []
    for i in range(len(articles)):
        if not deduplicated_articles_indices:
            deduplicated_articles.append(articles[i])
            deduplicated_articles_indices.append(i)
            continue
        sims = util.cos_sim(embeddings[i], embeddings[deduplicated_articles_indices])[0]
        if sims.max() < THRESHOLD:
            deduplicated_articles.append(articles[i])
            deduplicated_articles_indices.append(i)

    try:
        metadatas = categorize_and_rank(deduplicated_articles)
        metadata_by_id = {metadata["id"]: metadata for metadata in metadatas}
        for deduplicated_article in deduplicated_articles:
            metadata = metadata_by_id.get(deduplicated_article["id"], {})
            deduplicated_article["category"] = metadata.get("category", "Unknown")
            deduplicated_article["importance"] = metadata.get("importance", 0)
        deduplicated_articles.sort(key=lambda x: x["importance"], reverse=True)
    except Exception as e:
        for deduplicated_article in deduplicated_articles:
            deduplicated_article["category"] = "Unknown"
            deduplicated_article["importance"] = 0
        print("LLM ranking failed:", e)

    return {"news": deduplicated_articles}