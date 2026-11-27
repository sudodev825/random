#!/usr/bin/env node
/**
 * ╔══════════════════════════════════════════════════════╗
 * ║   FRICTION.JS — Reddit Problems → Startup Ideas      ║
 * ╚══════════════════════════════════════════════════════╝
 *
 *  npm install puppeteer groq-sdk
 *  export GROQ_API_KEY=your_key_here
 *
 *  node friction.js "student stress"
 *  node friction.js "remote work" --headless
 */

const puppeteer = require('puppeteer');
const Groq = require('groq-sdk');

// ── Config ────────────────────────────────────────────────────────────────────

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const SHOW_BROWSER = !process.argv.includes('--headless');
const MIN_PROBLEMS = 5;   // keep scraping subreddits until we hit this
const MAX_IDEAS = 5;
const IDEA_DELAY = 2500; // generous gap between Groq calls (avoids rate limits)

const PROBLEM_KEYWORDS = [
    'hate', 'annoying', 'frustrating', 'frustration',
    'wish', 'problem', 'broken', 'fix', 'difficult',
    'worst', 'terrible', 'useless', "can't", 'impossible',
    'sucks', 'awful', 'painful', 'nightmare',
];

const groq = GROQ_API_KEY ? new Groq({ apiKey: GROQ_API_KEY }) : null;

// ── Helpers ───────────────────────────────────────────────────────────────────

const sleep = ms => new Promise(r => setTimeout(r, ms));
const jitter = (min, max) => sleep(min + Math.random() * (max - min));

const log = {
    step: txt => console.log(`\n  ▶  ${txt}`),
    info: txt => console.log(`     ${txt}`),
    ok: txt => console.log(`  ✅  ${txt}`),
    warn: txt => console.log(`  ⚠️   ${txt}`),
    err: txt => console.log(`  ❌  ${txt}`),
};

// ── Stealth patches ───────────────────────────────────────────────────────────
// Injected before any page load. Covers the most common bot-detection signals.

async function applyStealth(page) {
    await page.evaluateOnNewDocument(() => {

        // 1. navigator.webdriver is the clearest bot giveaway
        Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined, configurable: true,
        });

        // 2. Headless has no plugins; real Chrome has several
        const fakePl = [
            { name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer', description: 'Portable Document Format' },
            { name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai', description: '' },
            { name: 'Native Client', filename: 'internal-nacl-plugin', description: '' },
        ];
        Object.defineProperty(navigator, 'plugins', {
            get: () => {
                const a = [...fakePl];
                a.item = i => a[i] ?? null;
                a.namedItem = n => a.find(p => p.name === n) ?? null;
                a.refresh = () => { };
                return a;
            },
        });

        // 3. Languages
        Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
        Object.defineProperty(navigator, 'language', { get: () => 'en-US' });

        // 4. window.chrome — missing entirely in headless
        window.chrome = {
            app: { isInstalled: false, InstallState: {}, RunningState: {} },
            runtime: {
                connect: () => ({}),
                sendMessage: () => { },
                onMessage: { addListener: () => { }, removeListener: () => { } },
                onConnect: { addListener: () => { } },
                id: undefined, lastError: undefined,
                getManifest: () => ({}),
                getURL: s => s,
            },
            loadTimes: () => ({
                requestTime: performance.now() / 1000, startLoadTime: performance.now() / 1000,
                finishLoadTime: performance.now() / 1000, firstPaintTime: performance.now() / 1000,
                firstPaintAfterLoadTime: 0, navigationType: 'Other',
                wasFetchedViaSpdy: false, wasNpnNegotiated: false,
                npnNegotiatedProtocol: '', wasAlternateProtocolAvailable: false,
                connectionInfo: 'http/1.1',
            }),
            csi: () => ({ startE: Date.now(), onloadT: Date.now(), pageT: 1, tran: 15 }),
        };

        // 5. Permissions query — fails oddly in headless
        try {
            const orig = navigator.permissions.query.bind(navigator.permissions);
            navigator.permissions.query = p =>
                p.name === 'notifications'
                    ? Promise.resolve({ state: Notification.permission, onchange: null })
                    : orig(p);
        } catch (_) { }

        // 6. Wipe CDP-injected variable names sites sniff for
        Object.keys(window).filter(k => k.startsWith('cdc_'))
            .forEach(k => { try { delete window[k]; } catch (_) { } });
    });
}

// ── Human-like movement ───────────────────────────────────────────────────────

async function humanMouseMove(page, x, y) {
    await page.mouse.move(x, y, { steps: 15 + Math.floor(Math.random() * 15) });
    await jitter(80, 200);
}

async function humanScroll(page, totalPx = 600) {
    const chunks = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < chunks; i++) {
        const px = Math.round((totalPx / chunks) * (0.7 + Math.random() * 0.6));
        await page.evaluate(n => window.scrollBy({ top: n, behavior: 'smooth' }), px);
        await jitter(300, 800);
        if (Math.random() > 0.55) {
            await humanMouseMove(page, 300 + Math.random() * 600, 200 + Math.random() * 400);
        }
    }
}

// ── Step 1: Ask Groq which subreddits to search ───────────────────────────────

async function getSubreddits(keyword) {
    const fallback = ['cscareerquestions', 'learnprogramming', 'college', 'webdev', 'devops', 'rant', 'TrueOffMyChest', 'sideprojects'];

    if (!groq) {
        log.warn('No API key — using generic fallback subreddits');
        return fallback;
    }

    log.info('Asking Groq for relevant subreddits...');

    try {
        const resp = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [{
                role: 'user',
                content: `List 8 Reddit subreddits where students or developers in the "${keyword}" space frequently post about frustrations, pain points, and problems they wish someone would fix.

Prioritize active communities with real complaint threads — not just informational subreddits. Mix specific topic subs with general venting spaces.

Return ONLY a raw JSON array of subreddit names. No r/ prefix, no markdown, no explanation.
Example: ["cscareerquestions","learnprogramming","college","webdev","rant"]`,
            }],
            temperature: 0.7,
            max_tokens: 256,
            stream: false,
        });

        const text = resp.choices[0]?.message?.content?.trim() ?? '';

        const match = text.trim().match(/\[[\s\S]*?\]/);
        if (match) {
            const parsed = JSON.parse(match[0]);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const clean = parsed.map(s => String(s).replace(/^r\//i, '')).slice(0, 8);
                log.ok(`Subreddits: ${clean.map(s => 'r/' + s).join('  ')}`);
                return clean;
            }
        }
    } catch (err) {
        log.warn(`Subreddit lookup failed: ${err.message.slice(0, 60)}`);
    }

    log.warn('Falling back to generic subreddits');
    return fallback;
}

// ── Step 2: Open browser and scrape subreddits one by one ────────────────────

async function openBrowserSession() {
    const browser = await puppeteer.launch({
        headless: SHOW_BROWSER ? false : 'new',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-blink-features=AutomationControlled',
            '--window-size=1200,850',
        ],
        defaultViewport: null,
    });

    const page = await browser.newPage();
    await applyStealth(page);
    await page.setUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ' +
        'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );
    await page.setExtraHTTPHeaders({
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
    });

    // Land on Reddit homepage first — builds cookies, looks natural
    log.info('Visiting Reddit homepage to warm up session...');
    await page.goto('https://www.reddit.com', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await jitter(2500, 4500);
    await humanMouseMove(page, 350 + Math.random() * 500, 250 + Math.random() * 250);
    await jitter(600, 1400);
    await humanScroll(page, 400);
    await jitter(1200, 2500);

    return { browser, page };
}

// Fetch posts from one subreddit by navigating the browser directly to the JSON URL.
// page.goto() looks like a real user typing a URL — Reddit blocks XHR/fetch requests
// from inside the page but rarely blocks actual browser navigations.
async function fetchSubreddit(page, subreddit, keyword) {
    const url = (
        `https://www.reddit.com/r/${subreddit}/search.json` +
        `?q=${encodeURIComponent(keyword)}&restrict_sr=on&sort=relevance&t=year&limit=25`
    );

    try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await jitter(1000, 2200); // pause like a human glancing at the response

        const raw = await page.evaluate(() => document.body.innerText);

        // If Reddit gave us an HTML page (redirect / block) body won't be JSON
        if (!raw || !raw.trim().startsWith('{')) {
            log.warn(`r/${subreddit}: non-JSON response — skipping`);
            return [];
        }

        const data = JSON.parse(raw);
        const posts = data?.data?.children
            ?.map(c => c?.data?.title?.trim())
            ?.filter(t => t && t.length > 15 && t.length < 500)
            ?? [];

        return posts;

    } catch (err) {
        log.warn(`r/${subreddit}: ${err.message.slice(0, 60)}`);
        return [];
    }
}

// Scrapes subreddits in order, stops as soon as MIN_PROBLEMS problem posts found.
async function scrapeUntilEnough(keyword, subreddits) {
    log.step(`Launching browser...`);
    log.info(SHOW_BROWSER ? 'Running visible — watch it work' : 'Running headless');

    const { browser, page } = await openBrowserSession();
    let allPosts = [];

    for (const sub of subreddits) {
        log.info(`Searching r/${sub}...`);
        const posts = await fetchSubreddit(page, sub, keyword);
        allPosts = [...allPosts, ...posts];

        // Deduplicate running total
        allPosts = [...new Map(allPosts.map(p => [p.toLowerCase(), p])).values()];

        const problems = allPosts.filter(p => PROBLEM_KEYWORDS.some(kw => p.toLowerCase().includes(kw)));
        log.info(`${problems.length} problem posts collected so far`);

        if (problems.length >= MIN_PROBLEMS) {
            log.ok(`Hit target of ${MIN_PROBLEMS} — stopping early`);
            break;
        }

        await jitter(1200, 2500); // polite pause between subreddits
    }

    await browser.close();
    return allPosts;
}

// ── Step 3: Filter ────────────────────────────────────────────────────────────

function filterProblems(posts) {
    const filtered = posts.filter(p => PROBLEM_KEYWORDS.some(kw => p.toLowerCase().includes(kw)));
    const unique = [...new Map(filtered.map(p => [p.toLowerCase(), p])).values()];
    log.ok(`${unique.length} problem posts matched out of ${posts.length} total`);
    return unique;
}

// ── Step 4: Generate idea — single non-streaming call, full response ──────────

async function generateIdea(text) {
    if (!groq) {
        return [
            'Idea name:   [Set GROQ_API_KEY to generate real ideas]',
            'Description: export GROQ_API_KEY=your_key  then rerun.',
            'Why now:     Groq has a generous free tier with fast inference.',
            'Build it:    Free key at https://console.groq.com',
            'First users: —',
        ].join('\n');
    }

    const prompt = `You are helping a student developer find a startup idea they can actually build and launch.

Problem spotted on Reddit: "${text}"

Generate a practical, focused startup idea a solo developer could ship as an MVP in 4-6 weeks.

Reply ONLY in this exact format — no preamble, no markdown, no extra text:
Idea name:   [short memorable product name]
Description: [2-3 sentences: what it does, who it helps, what makes it different]
Why now:     [one specific reason this is underserved or poorly solved today]
Build it:    [2-3 core MVP features + a simple tech stack the student already knows]
First users: [concrete plan to get the first 50-100 real users — name specific places/communities]`;

    // Show a waiting indicator — no streaming means we wait for the full response
    process.stdout.write('  ⏳ thinking');
    const dots = setInterval(() => process.stdout.write('.'), 700);

    try {
        const resp = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.8,
            max_tokens: 1024,
            stream: false,
        });

        clearInterval(dots);
        process.stdout.write('\n\n');

        return resp.choices[0]?.message?.content?.trim() ?? '(no response)';

    } catch (err) {
        clearInterval(dots);
        process.stdout.write('\n');
        throw err; // let caller handle
    }
}

// ── Output ────────────────────────────────────────────────────────────────────

function printBanner(keyword) {
    const L = '═'.repeat(60);
    console.log('\n' + L);
    console.log('  🚀  FRICTION.JS  ·  Reddit Problems → Startup Ideas');
    console.log(L);
    console.log(`  🔍  Topic: "${keyword}"`);
    if (!GROQ_API_KEY) {
        console.log('  ⚠️   No GROQ_API_KEY — ideas will show placeholder text');
        console.log('       Free key → https://console.groq.com');
    }
    console.log('');
}

function printIdeaHeader(post, index, total) {
    console.log('\n' + '─'.repeat(60));
    console.log(`  💡  IDEA ${index + 1} of ${total}`);
    console.log('─'.repeat(60));
    // Word-wrap the problem at ~56 chars
    const words = post.split(' ');
    let line = '      "';
    for (const w of words) {
        if ((line + w).length > 58) { console.log(line); line = '       '; }
        line += w + ' ';
    }
    console.log(line.trimEnd() + '"');
}

function printDone(count) {
    console.log('\n' + '═'.repeat(60));
    console.log(`  ✅  Done — ${count} startup idea${count !== 1 ? 's' : ''} generated`);
    console.log('═'.repeat(60) + '\n');
}

// ── Main pipeline ─────────────────────────────────────────────────────────────

async function main() {
    const keyword = process.argv.find((a, i) => i >= 2 && !a.startsWith('--')) || 'productivity';
    printBanner(keyword);

    // 1. Get relevant subreddits from AI
    log.step('Finding relevant subreddits...');
    const subreddits = await getSubreddits(keyword);

    // 2. Scrape — stop as soon as we hit MIN_PROBLEMS
    let rawPosts = await scrapeUntilEnough(keyword, subreddits);
    let problems = filterProblems(rawPosts);

    // 3. Auto-retry: if still short, ask for backup subreddits and try again
    if (problems.length < MIN_PROBLEMS) {
        log.warn(`Only ${problems.length}/${MIN_PROBLEMS} problems found — generating backup subreddits...`);

        const backupSubs = await getSubreddits(`${keyword} problems complaints frustrations`);
        const freshSubs = backupSubs.filter(s => !subreddits.includes(s));

        if (freshSubs.length > 0) {
            log.info(`Trying ${freshSubs.length} new subreddits: ${freshSubs.map(s => 'r/' + s).join('  ')}`);
            const morePosts = await scrapeUntilEnough(keyword, freshSubs);
            rawPosts = [...rawPosts, ...morePosts];
            problems = filterProblems(rawPosts);
        }
    }

    // Hard stop if nothing worked
    if (problems.length === 0) {
        log.err('No problem posts found after trying multiple subreddits.');
        log.err('Reddit is likely rate-limiting or blocking. Try again in a few minutes.');
        process.exit(1);
    }

    if (problems.length < MIN_PROBLEMS) {
        log.warn(`Proceeding with ${problems.length} problems (target was ${MIN_PROBLEMS})`);
    }

    // 4. Generate ideas
    const selected = problems.slice(0, MAX_IDEAS);
    log.step(`Generating ${selected.length} ideas via Groq...\n`);

    for (let i = 0; i < selected.length; i++) {
        printIdeaHeader(selected[i], i, selected.length);
        try {
            const idea = await generateIdea(selected[i]);
            // Print each line of the response with consistent indentation
            idea.split('\n').forEach(line => { if (line.trim()) console.log('  ' + line.trim()); });
        } catch (err) {
            log.err(`Groq failed for this idea: ${err.message.slice(0, 60)}`);
        }
        console.log('');
        if (i < selected.length - 1) await sleep(IDEA_DELAY);
    }

    printDone(selected.length);
}

main().catch(err => {
    console.error('\n  ❌  Fatal:', err.message);
    process.exit(1);
});