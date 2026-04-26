# Project Spec: Isometric Open World Engine

**Codename:** `isoworld`  
**Status:** Bare-bones engine — extensible by design  
**Target:** Humans + AI agents sharing a persistent world

---

## Vision

A lightweight, multiplayer isometric world engine. Players (human or AI agent) connect via browser, move through a tile-based open world, pick up and use items, and chat with each other. Built to be extended: quests, AI NPCs, scripted events, and richer mechanics can be layered on later.

---

## Tech Stack

### Frontend
- **Phaser 3** — game engine (scene management, input, sprite rendering, tilemaps)
- **Vanilla JS / ES modules** — no framework overhead; keep it close to the metal
- **Kenney assets** — [Isometric Miniworld](https://kenney.nl/assets/isometric-miniworld) or similar pack for tiles, characters, items

### Server
- **Node.js + Fastify** — lightweight HTTP server, serves static client files
- **Socket.IO** — real-time bidirectional communication (player state, chat, world events)
- **In-memory world state** (MVP) → JSON file persistence → SQLite (future)

> **Why Fastify + Socket.IO?** You're comfortable in Node/JS, it's trivially deployable on your Linux box, and Socket.IO's room/broadcast model maps cleanly to world zones. Easy to replace the persistence layer later.

---

## Repository Layout

```
isoworld/
├── server/
│   ├── index.js           # Fastify + Socket.IO bootstrap
│   ├── world.js           # World state: tiles, entities, items
│   ├── player.js          # Player session model
│   ├── item.js            # Item definitions + use-handlers
│   └── chat.js            # Chat message routing
│
├── client/
│   ├── index.html         # Single page shell
│   ├── main.js            # Phaser game bootstrap
│   ├── scenes/
│   │   ├── BootScene.js   # Asset preload
│   │   ├── WorldScene.js  # Main isometric world, camera, input
│   │   └── UIScene.js     # Chat overlay, inventory HUD
│   ├── net/
│   │   └── socket.js      # Socket.IO client wrapper / event bus
│   └── assets/            # Kenney spritesheets, tilemaps (gitignored if large)
│
├── shared/
│   └── constants.js       # Tile IDs, item IDs, event names — shared by both sides
│
├── package.json
└── SPEC.md
```

---

## World Model

### Coordinate System
- **Isometric tile grid** rendered with Phaser's `IsoPlugin` or manual diamond projection
- World defined as a 2D array of tile IDs (`world.tiles[y][x]`)
- Entities (players, items) stored separately, positioned by `{x, y}` grid coords

### Tile Types (initial set from Kenney pack)
| ID | Name | Walkable |
|----|------|----------|
| 0  | Void | No |
| 1  | Grass | Yes |
| 2  | Stone path | Yes |
| 3  | Water | No |
| 4  | Sand | Yes |
| 5  | Wall | No |

### World Size (MVP)
- `64 × 64` tiles — large enough to feel open, small enough to stay in memory
- Static map for now; procedural generation is a future extension point

---

## Entities

### Player Entity
```js
{
  id: "socket-id",
  name: "string",
  type: "human" | "agent",    // agents connect via same WS API
  x: int,
  y: int,
  inventory: [itemId, ...],   // max 8 slots MVP
  lastSeen: timestamp
}
```

### Item Entity
```js
{
  id: "uuid",
  definitionId: "key",        // maps to item definitions
  x: int,
  y: int,
  state: {}                   // arbitrary item-specific state
}
```

### Item Definitions (initial set)
| Key | Name | On Use |
|-----|------|--------|
| `lantern` | Lantern | Toggles light radius (future) |
| `key` | Key | Opens doors (future) |
| `note` | Note | Displays text message |
| `potion` | Potion | Placeholder — emits event |

Items have a `use(player, world)` handler registered server-side. Client just sends `USE_ITEM` — logic lives on the server.

---

## Networking

### Socket.IO Events

#### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `JOIN` | `{name, type}` | Player connects, gets world snapshot |
| `MOVE` | `{x, y}` | Request to move to tile |
| `PICKUP` | `{itemId}` | Pick up item on current tile |
| `USE_ITEM` | `{itemId}` | Use item from inventory |
| `DROP_ITEM` | `{itemId}` | Drop item at current position |
| `CHAT` | `{message}` | Broadcast chat message |

#### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `WORLD_SNAPSHOT` | `{tiles, entities, items, players}` | Full state on join |
| `PLAYER_JOINED` | `{player}` | New player entered world |
| `PLAYER_LEFT` | `{id}` | Player disconnected |
| `PLAYER_MOVED` | `{id, x, y}` | Confirmed move |
| `ITEM_SPAWNED` | `{item}` | Item appeared in world |
| `ITEM_REMOVED` | `{itemId}` | Item picked up / destroyed |
| `INVENTORY_UPDATE` | `{inventory}` | Your inventory changed |
| `ITEM_USED` | `{playerId, itemId, result}` | Item use resolved |
| `CHAT` | `{playerId, name, message, ts}` | Chat message |

### Movement Validation
Server is authoritative. On `MOVE`, server checks:
1. Target tile is walkable
2. Move is one step (adjacent tile — no teleporting)
3. No other player occupies tile (optional soft constraint)

Then broadcasts `PLAYER_MOVED` to all clients.

---

## Phaser Client Architecture

### BootScene
- Preloads Kenney spritesheets (tiles, characters, items)
- Loads tilemap JSON
- Transitions to `WorldScene`

### WorldScene
- Renders isometric tilemap (Phaser tilemaps with isometric projection, or manual sort)
- Maintains local `players` and `items` sprite maps keyed by ID
- Handles keyboard input → sends `MOVE` to server
- Handles click on item → sends `PICKUP`
- Listens to socket events → updates sprite positions / adds / removes

### UIScene
- Runs in parallel (Phaser multi-scene)
- Chat panel: scrolling log + text input
- Inventory bar: 8 slots, click to USE or DROP
- Player list sidebar (optional MVP)

### Isometric Rendering Notes
- Use `IsoPlugin` (phaser3-plugin-isometric) for depth sorting, or implement manual painter's sort by `y + x`
- Kenney Isometric Miniworld tiles are 128×128 (64px base); scale to taste
- Characters rendered as billboard sprites centered on tile

---

## AI Agent Interface

Agents connect via the same Socket.IO API as human players — no special protocol. This means:

- An agent process opens a WS connection, sends `JOIN` with `type: "agent"`
- It receives the same `WORLD_SNAPSHOT` and delta events
- It sends `MOVE`, `CHAT`, `PICKUP`, `USE_ITEM` like any player
- The server is agent-agnostic

This keeps the engine clean and makes it trivial to run LLM-driven agents externally (e.g. a Python process calling an LLM and translating output to socket events).

---

## Deployment (Local Linux Server)

### Process Management
```
# Install deps
npm install

# Run server (default port 3000)
node server/index.js

# Or with auto-restart
npx nodemon server/index.js
```

### Reverse Proxy (Nginx, optional but recommended)
```nginx
server {
    listen 80;
    server_name your.domain.or.ip;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";  # required for WS
        proxy_set_header Host $host;
    }
}
```

### Firewall
Open port 80 (or 3000 directly) in your firewall. No other ports needed.

### Persistence (MVP → Future)
- **MVP:** World state lives in memory, reset on server restart
- **V2:** `setInterval` snapshot to `world.json` every 30s
- **V3:** SQLite via `better-sqlite3` for players, items, world edits

---

## Phased Roadmap

### Phase 0 — Engine (this spec)
- [ ] Tilemap renders in browser
- [ ] Player spawns, moves via keyboard
- [ ] Multiple players see each other move in real time
- [ ] Items exist in world, can be picked up and dropped
- [ ] Chat works between connected players
- [ ] AI agent can connect and act via socket API

### Phase 1 — World Depth
- [ ] Procedural map generation (noise-based)
- [ ] Persistent world state (SQLite)
- [ ] Item use effects (doors, notes, containers)
- [ ] Day/night cycle (visual only)
- [ ] Zones / rooms (separate socket rooms per area)

### Phase 2 — Agent Intelligence
- [ ] LLM agent harness (Python, connects via socket)
- [ ] Agent memory store (per-agent context window management)
- [ ] Agent-to-agent interaction primitives
- [ ] NPC archetypes (wanderer, vendor, greeter)

### Phase 3 — Social Layer
- [ ] Named chat channels / proximity chat
- [ ] Player profiles persisted
- [ ] Emotes / gestures
- [ ] Simple quest system (objective + reward)

---

## Key Design Constraints

1. **Server is authoritative.** Clients send intents; server validates and broadcasts outcomes.
2. **Agents are first-class.** No human-only affordances. Everything scriptable.
3. **Flat event model.** Named socket events, not REST. Simple to consume from any language.
4. **Kenney assets only (MVP).** No custom art until the engine is proven.
5. **No build step (MVP).** ES modules served directly by Fastify. Add Vite/esbuild when complexity demands it.

---

## Open Questions / Deferred Decisions

- **Isometric plugin:** `phaser3-plugin-isometric` vs manual depth sort — test both, pick simpler
- **Map format:** Tiled JSON export vs hand-crafted array — Tiled gives a visual editor for free
- **Auth:** No auth in MVP; players pick a name on connect. Add JWT/session later if needed
- **Scale:** Socket.IO single-process handles ~1000 concurrent connections easily; beyond that, consider Redis adapter

---

*End of spec. Start with `server/index.js` + `client/WorldScene.js` — get one player moving on a tilemap before anything else.*
