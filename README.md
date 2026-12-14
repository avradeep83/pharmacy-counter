# Ballygunge Pharmacy counter

A demo pharmacy counter, published as its own agentic website on its own origin. It is Kin
Desk's first peer: the desk reads this counter's prescription record through the counter's
action bridge, after the desk's visitor allows the contact.

**Fictional record.** No real patient, prescription, pharmacy or licence. Nothing here is
medical advice.

## Run it

Needs Node 18 or newer, and nothing else.

```shell
node tools/serve.mjs 8081 localhost
```

Open http://localhost:8081/ . The record renders with no AI key; the chat needs one.

Use `localhost` and port 8081: the desk's page is wired to exactly this address.

## Test it

```shell
node tools/check.mjs            # OK: the bundle is consistent.
node --test "tests/*.test.mjs"  # pass 4, fail 0
```

## Allow a different caller

```shell
node tools/set-origin.mjs https://kin-desk.vercel.app
```

The bridge shares one read, `get_prescription_status`, with the exact origins in `CALLERS`
in `bridge/bridge-actions.js`. There is no wildcard: this is one patient's medicine list, so
only the site the visitor is on may read it.

## Deploy

Its own Vercel project, so it gets its own origin. `vercel.json` carries the CORS headers on
the public files and the sandbox worker's Content-Security-Policy. Set the desk's real origin
with `tools/set-origin.mjs` before the desk goes live, or its read will be refused.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `styles.css` | The counter's page |
| `app.js` | Reads `data/status.json`; the page, the page's action and the bridge share it |
| `data/status.json` | The one fictional record |
| `site-actions.js` | `get_prescription_status`, for this page's own assistant |
| `bridge/bridge-actions.js` | The same read, shared with the sites in `CALLERS` |
| `pharmacy_counter.hocon`, `pharmacy_counter.network.json` | The network, as source and as published |
| `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` | The public bundle |
| `runtime/` | The browser runtime, unchanged |
| `tests/counter.test.mjs` | The record reader, its refusal, and the fields the checks need |
| `tools/` | `serve.mjs`, `check.mjs`, `set-origin.mjs` |
