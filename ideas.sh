# ============================================================
#  FRICTION.JS — SEARCH TERMS TO TRY
#  Run any line: node friction.js "search term"
#  Or rename this to searches.sh and run the whole thing as a
#  batch (note: it launches a visible browser each time, so it
#  will be slow and run sequentially — picking by hand is fine).
# ============================================================
#
#  STRATEGY NOTES (read first):
#  - SPECIFIC > BROAD. "anki sync" surfaces one fixable bug.
#    "studying" surfaces vague feelings. Both useful, different jobs.
#  - Emotional subs (r/rant, r/mildlyinfuriating) = strongest pain
#    signal. The "rage mining" cluster below leans into that.
#  - You want pain you can fix with a SMALL, CLIENT-SIDE-ish tool
#    that costs ~$0 per user after they buy it. The clusters are
#    ordered roughly best-fit -> riskiest for your model.
#  - Ignore the generated "idea name + React/Node/Mongo" fluff.
#    Mine the raw complaint quotes. That's the real signal.
#
# ============================================================


# ------------------------------------------------------------
# CLUSTER 1 — DEV TOOLING ANNOYANCES
# Best fit: extensions, CLIs, desktop utilities = one-time $ works
# ------------------------------------------------------------
node friction.js "vibe coding" --headless
node friction.js "cursor ai" --headless
node friction.js "github copilot" --headless
node friction.js "self hosting" --headless
node friction.js "homelab" --headless
node friction.js "docker" --headless
node friction.js "regex" --headless
node friction.js "git merge conflicts" --headless
node friction.js "env files" --headless
node friction.js "api keys" --headless
node friction.js "json formatting" --headless
node friction.js "vscode extensions" --headless
node friction.js "terminal setup" --headless
node friction.js "cron jobs" --headless
node friction.js "ssl localhost" --headless


# ------------------------------------------------------------
# CLUSTER 2 — STUDENT / STUDY PAIN
# Best fit for you: you live this, you ARE the target user
# ------------------------------------------------------------
node friction.js "anki" --headless
node friction.js "note taking" --headless
node friction.js "online courses" --headless
node friction.js "thesis writing" --headless
node friction.js "citations" --headless
node friction.js "group projects" --headless
node friction.js "exam prep" --headless
node friction.js "lecture recordings" --headless
node friction.js "flashcards" --headless
node friction.js "studying adhd" --headless


# ------------------------------------------------------------
# CLUSTER 3 — PRODUCTIVITY UTILITIES
# Classic one-time-purchase territory; people pay for polish
# ------------------------------------------------------------
node friction.js "pomodoro" --headless
node friction.js "habit tracking" --headless
node friction.js "time tracking" --headless
node friction.js "screenshot tools" --headless
node friction.js "clipboard manager" --headless
node friction.js "duplicate files" --headless
node friction.js "file renaming" --headless
node friction.js "to do list app" --headless
node friction.js "focus apps" --headless
node friction.js "calendar scheduling" --headless


# ------------------------------------------------------------
# CLUSTER 4 — NICHE HOBBIES
# Passionate, underserved, low competition, happy to pay small
# ------------------------------------------------------------
node friction.js "3d printing" --headless
node friction.js "mechanical keyboards" --headless
node friction.js "home assistant" --headless
node friction.js "meal planning" --headless
node friction.js "dnd" --headless
node friction.js "tabletop rpg" --headless
node friction.js "running app" --headless
node friction.js "language learning" --headless
node friction.js "budgeting app" --headless
node friction.js "plant care" --headless


# ------------------------------------------------------------
# CLUSTER 5 — FREELANCER / CREATOR / SMALL BIZ
# Will pay for tools that save time or look professional
# ------------------------------------------------------------
node friction.js "freelancing" --headless
node friction.js "invoicing" --headless
node friction.js "etsy seller" --headless
node friction.js "newsletter" --headless
node friction.js "podcast editing" --headless
node friction.js "twitch streaming" --headless
node friction.js "client management" --headless


# ------------------------------------------------------------
# CLUSTER 6 — AI-ADJACENT FRESH PAIN
# Lots of new, unsolved frustration. Watch ongoing-cost trap:
# if the fix needs LLM calls per use, one-time $8 won't cover it.
# ------------------------------------------------------------
node friction.js "chatgpt" --headless
node friction.js "ai agents" --headless
node friction.js "prompt engineering" --headless
node friction.js "stable diffusion" --headless
node friction.js "local llm" --headless
node friction.js "ai subscriptions" --headless


# ------------------------------------------------------------
# CLUSTER 7 — RAGE MINING (broad, emotional, high signal)
# Use these to find pain you didn't know existed, then narrow.
# ------------------------------------------------------------
node friction.js "app got worse" --headless
node friction.js "subscription fatigue" --headless
node friction.js "enshittification" --headless
node friction.js "why is this so hard" --headless
node friction.js "i hate" --headless