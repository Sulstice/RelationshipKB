# The web page and the relay

The MemoryKB web page lets anyone offer memories without a GitHub account. It has three parts.

| Part | Where it lives | What it does |
| --- | --- | --- |
| The web page | Its own repository, built with Lovable and served by GitHub Pages. [`lovable-prompt.md`](lovable-prompt.md) describes it. | Checks memories in the browser with the bot's own script, then sends them to the relay. |
| The relay | [`relay.js`](relay.js), a Cloudflare Worker | Refuses memories that break the rules, then opens the issue as the MemoryKB bot, a GitHub App. |
| The bot | [`../.github/workflows/memory.yml`](../.github/workflows/memory.yml) | Checks the issue against the whole registry and replies. A maintainer approves it, as with any issue. |

The page runs `.github/memory.py` itself, in the browser, with [Pyodide](https://pyodide.org). [`page.py`](page.py) is the small set of functions it calls. So the page gives the same answers as the bot, and nothing leaves the browser before the person presses send.

Anyone can send to the relay without the page. So the relay runs the bot's rules too: [`rules.js`](rules.js) is generated from `memory.py`. The bot's account never publishes a memory that breaks a rule.

## Who sees what

| Who | What they see |
| --- | --- |
| The web page | Runs in the visitor's browser. Nothing is sent until the visitor presses send. Then the page sends the titles, the texts, the three ticked statements and, if set up, a Turnstile token. |
| The relay, on Cloudflare | The request and its network address. It uses the address only for the rate limit, and keeps and logs nothing. `wrangler.toml` turns logging off. |
| GitHub, and everyone | The issue, opened by the bot. It names no account and holds no address. |
| raw.githubusercontent.com | That someone loaded `global.memory` and the scripts. |

The writing itself can still point to a person. The checks catch shapes such as emails and dates, not meaning. A maintainer reads every memory before it goes in.

## Set it up

### 1. Create the GitHub App

1. In the organization's settings, open **Developer settings**, then **GitHub Apps**, then **New GitHub App**.
2. Name it, for example `MemoryKB bot`. For the homepage, give the web page's address.
3. Under **Webhook**, clear **Active**. The relay needs no events.
4. Under **Repository permissions**, set **Issues** to **Read and write**. Leave every other permission at **No access**. GitHub adds **Metadata: Read-only** itself.
5. Under **Where can this GitHub App be installed?**, choose **Only on this account**, and create the App.
6. Note the **App ID**. Under **Private keys**, choose **Generate a private key**. GitHub downloads a `.pem` file.
7. Choose **Install App**, pick the organization, then **Only select repositories** and the registry.

The relay asks GitHub for a token that can only write issues, and only in the registry, each time it opens one.

### 2. Deploy the relay

Check `REPOSITORY` and `ALLOWED_ORIGIN` in `wrangler.toml` first. `ALLOWED_ORIGIN` is the page's origin: the scheme and host, with no path.

```bash
cd web
```

```bash
npx wrangler login
```

```bash
npx wrangler secret put GITHUB_APP_ID
```

```bash
npx wrangler secret put GITHUB_APP_PRIVATE_KEY < memorykb-bot.private-key.pem
```

```bash
npx wrangler deploy
```

Wrangler prints the relay's address, such as `https://memorykb-relay.<account>.workers.dev`. Then delete the `.pem` file, or keep it in a password manager.

The relay takes at most 3 submissions a minute from one address. Change `limit` in `wrangler.toml` to allow more.

### 3. Optional: Turnstile

[Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) checks that a person is sending, usually without a puzzle. The page then loads a script from Cloudflare.

1. In the Cloudflare dashboard, open **Turnstile**, add a widget, and enter the page's host, such as `sensein.github.io`.
2. Give the relay the secret key:

```bash
npx wrangler secret put TURNSTILE_SECRET
```

3. Give the page the site key, as the `TURNSTILE_SITE_KEY` variable of its repository.

### 4. Build the page

Follow [`lovable-prompt.md`](lovable-prompt.md). In the page's repository, open **Settings**, then **Secrets and variables**, then **Actions**, then **Variables**. Add `RELAY_URL`, the relay's address. Under **Settings**, then **Pages**, set the source to **GitHub Actions**.

Without `RELAY_URL`, the page still works. It sends people to the GitHub issue form instead, which shows their account.

### Other hosts

`relay.js` uses only web standards: `fetch` and Web Crypto. On Deno, or Supabase Edge Functions:

```ts
import { handle } from "./relay.js"
Deno.serve(request => handle(request, Deno.env.toObject()))
```

There, add a rate limit of your own.

## Tests

```bash
cd web && npm install && npm test
```

The tests check four things:

- The bot reads the relay's issue the way it reads the issue form.
- The relay refuses what the bot refuses, message for message, on 6,000 generated texts.
- The App's token can only write issues, and nothing refused reaches GitHub.
- The page, running `memory.py` in Pyodide, gets the bot's own answers.

After you change a rule in `memory.py`, regenerate the relay's copy:

```bash
python3 .github/memory.py rules --out web/rules.js
```

## Limits

- Every site under `sensein.github.io` shares one origin, so any of them could call the relay. A script can also send any `Origin` header. The origin check only stops other web pages. Turnstile, the rate limit and the relay's own rule check are the real guards.
- Anonymous sending removes the brake that an account gives. Expect some spam. Maintainers close spam issues, and an organization admin can delete them.
