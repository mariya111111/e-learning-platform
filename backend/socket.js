import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io = null;
const userIdToSocketId = new Map();

/**
 * Initialise Socket.io sur le serveur HTTP.
 * Authentification par token JWT dans handshake.auth.token.
 */
export function initSocket(server) {
  io = new Server(server, {
    cors: { origin: 'http://localhost:4200', credentials: true }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
    if (!token) {
      return next(new Error('Token manquant'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id || decoded._id;
      next();
    } catch (err) {
      next(new Error('Token invalide'));
    }
  });

  io.on('connection', (socket) => {
    userIdToSocketId.set(socket.userId, socket.id);
    console.log(`[Socket] Utilisateur connecté: ${socket.userId}`);

    socket.on('disconnect', () => {
      userIdToSocketId.delete(socket.userId);
      console.log(`[Socket] Déconnexion: ${socket.userId}`);
    });
  });

  return io;
}

/**
 * Envoyer un événement à un utilisateur connecté (par son userId).
 */
export function emitToUser(userId, event, data) {
  const socketId = userIdToSocketId.get(userId);
  if (socketId && io) {
    io.to(socketId).emit(event, data);
  }
}
