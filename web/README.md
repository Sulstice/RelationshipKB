# The web page and the relay

The web page is [`index.html`](../index.html) at the repository root. [`pages.yml`](../.github/workflows/pages.yml) publishes it at https://sensein.github.io/RelationshipKB/ with the three modules it imports from this folder.

| Part | Where it lives | What it does |
| --- | --- | --- |
| The web page | [`../index.html`](../index.html) | Shows `global.memory` and the seeds in `seed/` as a mind of neurons. Ask is a chat that finds the lessons closest to a situation, in the browser. Memories draws a knowledge graph of sources and themes, and lists every lesson with its source and license. Checks memories in the browser with the bot's rules, then sends them. Downloads `global.memory` and its exports. |
| The rules | [`checks.js`](checks.js), with [`rules.js`](rules.js) | The bot's rules, word for word. `rules.js` is generated from `.github/memory.py`. |
| The reader | [`registry.js`](registry.js) | Reads `global.memory`: its memories, vectors and checksums. Its exports are `memory.py export`, byte for byte. |
| The relay | [`relay.js`](relay.js), a Cloudflare Worker | Optional. Refuses memories that break the rules, then opens the issue as the MemoryKB bot, a GitHub App. |
| The bot | [`../.github/workflows/memory.yml`](../.github/workflows/memory.yml) | Checks the issue against the whole registry and replies. A maintainer approves it, as with any issue. |

**How the page sends memories.** Without a relay, the page opens GitHub's issue form with the memories filled in. The person ticks the three boxes and presses Create, and the issue shows their account. With a relay, the page sends the memories to it, and the MemoryKB bot opens the issue, so it shows no account. Either way the bot reads the same issue.

Anyone can send to the relay without the page. So the relay runs the bot's rules too, and the bot's account never publishes a memory that breaks a rule.

## Who sees what

| Who | What they see |
| --- | --- |
| The web page | Runs in the visitor's browser. Nothing is sent until the visitor presses Send. |
| GitHub | Serves the page and `global.memory` (from raw.githubusercontent.com), so it sees each visitor's network address, as for any GitHub page. |
| Everyone | The issue. From the issue form, it shows the person's account. From the relay, it names no account, unless the person later comments on it or subscribes to it. |
| The relay, on Cloudflare | Only if set up. The request and its network address. It uses the address only for the rate limit, and keeps and logs nothing. `wrangler.toml` turns logging off. |

The writing itself can still point to a person. The checks catch shapes such as emails and dates, not meaning. A maintainer reads every memory before it goes in.

## Publish the page

1. Under **Settings**, then **Pages**, set **Source** to **GitHub Actions**.
2. Merge to `main`. The `pages` workflow tests the page against the bot, then publishes it. Run it by hand from the **Actions** tab at any time.

The page reads `global.memory` from the `main` branch each time it opens, so new memories need no new deploy.

To try the page on your own computer, serve the repository root, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```

## Optional: send with no account, through the relay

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
npx wrangler secret put GITHUB_APP_PRIVATE_KEY < ~/Downloads/<app-slug>.<date>.private-key.pem
```

```bash
npx wrangler deploy
```

Use the name of the `.pem` file GitHub downloaded. Wrangler prints the relay's address, such as `https://memorykb-relay.<account>.workers.dev`. Then delete the `.pem` file, or keep it in a password manager.

The relay takes about 3 submissions a minute from one address, or one IPv6 network, and about 10 a minute from everyone together. Cloudflare counts each limit per location, so treat them as rough. Change the `limit` values in `wrangler.toml` to allow more.

### 3. Turn it on in the page

In [`index.html`](../index.html), set `RELAY_URL` to the relay's address. The `pages` workflow publishes the change.

### 4. Optional: Turnstile

[Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) checks that a person is sending, usually without a puzzle. The page then loads a script from challenges.cloudflare.com.

1. In the Cloudflare dashboard, open **Turnstile**, add a widget, and enter the page's host, `sensein.github.io`.
2. Give the relay the secret key:

```bash
npx wrangler secret put TURNSTILE_SECRET
```

3. In `index.html`, set `TURNSTILE_SITE_KEY` to the site key.

### Other hosts

`relay.js` uses only web standards: `fetch` and Web Crypto. On Deno:

```ts
import { handle } from "./relay.js"
Deno.serve(request => handle(request, Deno.env.toObject()))
```

On Supabase Edge Functions, deploy with `--no-verify-jwt`, or set `verify_jwt = false` for the function in `supabase/config.toml`, because the page sends no Supabase key. The relay's address is then `https://<project>.supabase.co/functions/v1/<name>`. On either host, add a rate limit of your own.

## Tests

```bash
cd web && npm install && npm test
```

The tests check five things:

- The page's downloads are `memory.py export`, byte for byte, and it leaves out and refuses what the bot does.
- The issue form the page opens, and the relay's issue, are both read by the bot.
- The rules here refuse what the bot refuses, message for message, on 6,000 generated texts.
- The App's token can only write issues, and nothing refused reaches GitHub.
- `memory.py` runs in the browser with [Pyodide](https://pyodide.org), through [`page.py`](page.py), and gives the bot's own answers. The page does not use this today; it is there for a page that wants the whole script.

After you change a rule in `memory.py`, regenerate `rules.js`, from the repository root:

```bash
python3 .github/memory.py rules --out web/rules.js
```

## Prompts

- [`video-prompt.md`](video-prompt.md): a prompt for Claude's Motion artifacts, for a 3-minute explainer film, exported as MP4.
- [`lovable-prompt.md`](lovable-prompt.md): the first plan for the page, to build it on Lovable. The page in `index.html` replaces it; it is kept for anyone who wants to build another.

## Limits

- Every site under `sensein.github.io` shares one origin, so any of them could call the relay. A script can also send any `Origin` header. The origin check only stops other web pages. Turnstile, the rate limits and the relay's own rule check are the real guards.
- Sending with no account removes the brake that an account gives. Expect some spam. Maintainers close spam issues, and an organization admin can delete them.
