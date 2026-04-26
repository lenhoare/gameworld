import { EVENTS } from '../shared/constants.js';

const socket = io();

export function join(name, type = 'human') {
  socket.emit(EVENTS.JOIN, { name, type });
}

export function move(x, y) {
  socket.emit(EVENTS.MOVE, { x, y });
}

export function pickUp(itemId) {
  socket.emit(EVENTS.PICKUP, { itemId });
}

export function dropItem(itemId) {
  socket.emit(EVENTS.DROP_ITEM, { itemId });
}

export function useItem(itemId) {
  socket.emit(EVENTS.USE_ITEM, { itemId });
}

export function sendChat(message) {
  socket.emit(EVENTS.CHAT, { message });
}

export function on(event, handler) {
  socket.on(event, handler);
}

export function off(event, handler) {
  socket.off(event, handler);
}

export function once(event, handler) {
  socket.once(event, handler);
}

export function getSocket() {
  return socket;
}
