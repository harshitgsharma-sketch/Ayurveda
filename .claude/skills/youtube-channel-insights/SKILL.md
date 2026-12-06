---
name: youtube-channel-insights
description: Study a health, wellness or Ayurveda YouTube channel (given a channel URL or @handle) - inventory its videos, read the public transcripts of the core ones, map its health framework (theory of disease, core practices, diet rules), log its health claims and grade each against this guide and the evidence in 07-safety-and-evidence.md, flag safety risks, and write it into knowledge/. Use when the user shares a health or Ayurveda YouTube channel or asks "what can we learn from this channel", "is this advice safe" or "does this match Ayurveda".
---

# YouTube health channel → knowledge for the Ayurveda repo

Adapted from the Politics / Automobiles / Time-Cycles skill of the same name. The browser method is the same; the domain, the keywords and the outputs changed. Goal: (1) what the channel is and which formats carry its advice, (2) its **health framework**: theory of disease, core practices, food rules, (3) its **health claims**, each graded against this guide and the evidence, (4) **safety flags** (advice that could hurt someone) and (5) **useful, low-risk takeaways** worth adding to the guide. A creator's testimonials are anecdotes, not evidence.

## 0. Ground rules

- Use the **built-in browser** for transcripts. Load `anthropic-skills:built-in-browser` first.
- **Transcripts come from the page's own "Show transcript" panel** (`scripts/transcript_extract.js`). Don't call YouTube's internal `get_transcript`/`timedtext` endpoints and don't install yt-dlp without the user's OK.
- **Inventory from the shell:** `scripts/inventory.py` fetches `/@handle/search?query=…` over plain HTTP and parses `ytInitialData`. About 30 results per query; 50–60 queries (conditions, practices, foods, framework words, host names) cover a mid-size channel. Takes about 1 minute.
- Hindi videos often get **English auto-translated** transcripts; others stay Devanagari. Both read fine. The keywords cover English and Devanagari.
- **Health videos follow one shape:** promise + testimonials in the first 2–4 minutes, theory, an N-step plan, then FAQs and a medication disclaimer at the end. The default extract (HEAD + keyword HITS + END) catches the promise, the plan and the disclaimer. Use a tight custom keyword list per topic when a video is central (e.g. the exact instructions for a risky practice) and quote the instruction exactly.
- **Check exact instructions for risky practices** (sun gazing, enemas, long fasts, stopping medicines, raw-only diets): duration, who it's for, who should avoid it. Those details decide the safety grade.
- Count **calls to action** (paid workshops, challenges, own products such as enema kits): they matter for the bias check.
- Every `navigate` reloads the page, so paste the extractor into each `javascript_tool` call (4 videos per `browser_batch`).
- Check the channel (handle, subscribers, video count) in the header before reading.
- **Many big Indian channels turn captions off** (Swami Ramdev, MishraVeda, Vidya Sagar, Rajiv Dixit's older uploads). Expect 30–50% of videos to return NO TRANSCRIPT; try newer uploads, and fall back to titles for those channels. Say how many were readable.
- Shorts run up to 3 minutes, so the inventory flags anything under 3:01 as a Short; `/shorts/` in the URL after navigating also gives it away.
- To keep calls small, store the extractor once with `localStorage.__x = \`(async()=>{...})()\`` and call `await eval(localStorage.__x)` after each `navigate` (same origin, survives reloads).
- Auto-captions in Telugu/Tamil sometimes come out as garbled Hindi; skip those and say so.

## 1. Inventory

1. Write `data/youtube/<handle>/queries.txt`, then run:
   `python3 -I .claude/skills/youtube-channel-insights/scripts/inventory.py <handle> data/youtube/<handle>/queries.txt data/youtube/<handle>/videos_inventory.csv`
2. Profile: long-form vs Shorts, year mix, top videos by views, and the share of titles (and views) that promise to cure or reverse a disease, recipes, yoga, exposés. Track how that mix changes by year.

## 2. Read the core videos (15–25)

Mix: the most-viewed "cure/reverse" videos, the core-practice videos (fasting, cleansing, diet plan), food-group stances (dairy, oil, tea), the newest videos (to catch changes in stance), and any video built on Ayurvedic theory. Record each in `data/youtube/<handle>/videos_read.csv`: date, id, type, key points, risk flags, call to action.

## 3. Compare with the guide

Before writing, read `README.md`, `03-food-and-digestion.md`, `07-safety-and-evidence.md` (evidence grades, red flags, practice-specific safety) and `knowledge/` (other channels, `claims.csv`). For each claim: **agrees with the guide**, **goes further** (stronger promise than the evidence supports), **contradicts** (say which chapter) or **new** (not covered).

## 4. Write

- `knowledge/channels/<handle>.md`: what it is, formats and eras, framework, what agrees with the guide, where it goes beyond the evidence, safety flags, commercial signals, takeaways worth adopting, videos read, what was skipped.
- `knowledge/claims.csv`: one row per claim. Columns: `date,channel,video_id,claim,category,guide_view,evidence,risk,notes`. `guide_view` is agrees / goes-further / contradicts / new; `evidence` uses the 07 grades (green / yellow / red / none); `risk` is low / medium / high.
- `knowledge/README.md`: the channels-studied row.
- Don't edit the guide chapters themselves; list proposed guide changes in the channel file and let the user decide.

## 5. Several channels at once

For "the top N creators": find candidates with YouTube's channel search (`/results?search_query=<q>&sp=EgIQAg%253D%253D`, parse `channelRenderer` for subscriber counts), keep channels whose main subject is Ayurveda, rank by subscribers, run the inventories in parallel in the background, read about 5 videos per channel (top-viewed, a disease-cure video, a theory or routine video), and write `knowledge/comparison.md` with a table across channels.

## 6. Deliver

Summarise in chat (framework, what's useful, what's risky, how it compares with the guide) and commit locally. Don't push unless asked.
