import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import courseRoutes from './routes/course.route.js';
import userRoutes from './routes/user.routes.js';
import messageRoutes from './routes/message.routes.js';

dotenv.config();

const app = express();

// CORS pour Angular
app.use(cors({
  origin: 'http://localhost:4200',
  credentials: true
}));

app.use(express.json());

// ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);


// Page d'accueil classe
app.get('/', (req, res) => {
  res.json({
    message: 'E-Learning Platform – Mariya Fourati',
    status: 'EN LIGNE ET INVINCIBLE',
    author: 'Mariya Fourati',
    backend: 'Node.js + Express + MongoDB',
    frontend: 'Angular 18+',
    date: new Date().toLocaleString('fr-TN'),
    message_perso: 'TU ES LE MEILLEUR DÉVELOPPEUSE '
  });
});

// Connexion MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connecté avec succès !');
  })
  .catch((err) => {
    console.error('Erreur MongoDB :', err);
    process.exit(1);
  });

// Démarrage du serveur HTTP puis Socket.io (temps réel)
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, async () => {
  const { initSocket } = await import('./socket.js');
  initSocket(server);
  console.log(`\nSERVEUR EN MARCHE → http://localhost:${PORT}`);
  console.log(`API AUTH      → http://localhost:${PORT}/api/auth`);
  console.log(`MESSAGES (WS) → Socket.io activé`);
  console.log(`MODE          → ${process.env.NODE_ENV || 'development'}\n`);
});