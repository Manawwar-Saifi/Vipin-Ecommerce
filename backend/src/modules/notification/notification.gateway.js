/**
 * Notification Gateway — real-time push via Socket.io.
 *
 * PLACEHOLDER: Socket.io will be integrated here when the
 * `socket.io` package is installed (Batch 9).
 *
 * For now, notifications are delivered via REST polling:
 *   GET /api/v1/notifications           → list
 *   GET /api/v1/notifications/unread-count → badge count
 *
 * Future implementation:
 *   - Initialize Socket.io with the HTTP server
 *   - On user connect: join room `user:${userId}`
 *   - On notification create: emit to user's room
 *   - Client listens for 'notification' event
 */

export function initializeGateway(_server) {
  // TODO: Install socket.io and implement
  // import { Server } from 'socket.io';
  // const io = new Server(server, { cors: { origin: env.corsOrigins } });
  // io.on('connection', (socket) => { ... });
  console.log('ℹ Notification gateway: REST polling mode (Socket.io not configured)');
}

export function pushToUser(_userId, _notification) {
  // TODO: io.to(`user:${userId}`).emit('notification', notification);
  // For now, this is a no-op. Notifications are stored in DB
  // and fetched via REST API.
}
