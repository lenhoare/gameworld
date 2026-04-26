import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { Server } from 'socket.io';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { World } from './world.js';
import { EVENTS } from '../shared/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const fastify = Fastify({ logger: false });

await fastify.register(fastifyStatic, {
  root: join(__dirname, '../client'),
  prefix: '/',
});

await fastify.ready();

const io = new Server(fastify.server, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling']
});

const world = new World();

io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`);

  socket.on(EVENTS.JOIN, ({ name, type = 'human' }) => {
    const player = world.addPlayer({
      id: socket.id,
      name: name || `Player ${socket.id.slice(0, 4)}`,
      type
    });

    socket.emit(EVENTS.WORLD_SNAPSHOT, world.getSnapshot());
    socket.broadcast.emit(EVENTS.PLAYER_JOINED, { player });

    console.log(`${player.name} joined at ${player.x},${player.y}`);
  });

  socket.on(EVENTS.MOVE, ({ x, y }) => {
    const success = world.movePlayer(socket.id, x, y);
    if (success) {
      io.emit(EVENTS.PLAYER_MOVED, { id: socket.id, x, y });
    }
  });

  socket.on(EVENTS.PICKUP, ({ itemId }) => {
    const item = world.pickUpItem(socket.id, itemId);
    if (item) {
      const player = world.players.get(socket.id);
      io.emit(EVENTS.ITEM_REMOVED, { itemId: item.id });
      socket.emit(EVENTS.INVENTORY_UPDATE, { inventory: player.inventory });
    }
  });

  socket.on(EVENTS.DROP_ITEM, ({ itemId }) => {
    const item = world.dropItem(socket.id, itemId);
    if (item) {
      const player = world.players.get(socket.id);
      io.emit(EVENTS.ITEM_SPAWNED, { item });
      socket.emit(EVENTS.INVENTORY_UPDATE, { inventory: player.inventory });
    }
  });

  socket.on(EVENTS.USE_ITEM, ({ itemId }) => {
    const result = world.useItem(socket.id, itemId);
    if (result) {
      const player = world.players.get(socket.id);
      socket.emit(EVENTS.ITEM_USED, { playerId: socket.id, itemId, result });
      socket.emit(EVENTS.INVENTORY_UPDATE, { inventory: player.inventory });
    }
  });

  socket.on(EVENTS.CHAT, ({ message }) => {
    const player = world.players.get(socket.id);
    if (!player) return;
    io.emit(EVENTS.CHAT, {
      playerId: socket.id,
      name: player.name,
      message: message.slice(0, 200),
      ts: Date.now()
    });
  });

  socket.on('disconnect', () => {
    world.removePlayer(socket.id);
    io.emit(EVENTS.PLAYER_LEFT, { id: socket.id });
    console.log(`Disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3000;
await fastify.listen({ port: PORT, host: '0.0.0.0' });
console.log(`IsoWorld server running on port ${PORT}`);
