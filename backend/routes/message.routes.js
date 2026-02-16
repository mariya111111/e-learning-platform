import express from 'express';
import Message from '../models/Message.model.js';
import User from '../models/User.model.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { emitToUser } from '../socket.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authMiddleware);

// GET - Récupérer toutes les conversations de l'utilisateur connecté
router.get('/conversations', async (req, res) => {
  try {
    const userId = req.user.id;

    // Récupérer tous les messages où l'utilisateur est sender ou receiver
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }]
    })
      .populate('sender', 'fullname email role')
      .populate('receiver', 'fullname email role')
      .sort({ createdAt: -1 });

    // Grouper par conversation (autre utilisateur)
    const conversationsMap = new Map();

    messages.forEach(msg => {
      const sender = msg.sender && typeof msg.sender === 'object' ? msg.sender : null;
      const receiver = msg.receiver && typeof msg.receiver === 'object' ? msg.receiver : null;
      if (!sender || !receiver) return;

      const senderId = String(sender._id);
      const receiverId = String(receiver._id);
      const otherUserId = senderId === userId ? receiverId : senderId;
      const otherUser = senderId === userId ? receiver : sender;

      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          userId: otherUserId,
          user: {
            _id: String(otherUser._id),
            fullname: otherUser.fullname || 'Utilisateur',
            email: otherUser.email || '',
            role: otherUser.role || 'student'
          },
          lastMessage: msg.content || '',
          lastMessageDate: msg.createdAt,
          unreadCount: 0
        });
      }

      const conversation = conversationsMap.get(otherUserId);

      // Compter les messages non lus
      if (receiverId === userId && !msg.read) {
        conversation.unreadCount++;
      }
    });

    // Convertir la Map en array et trier par date du dernier message
    const conversations = Array.from(conversationsMap.values())
      .sort((a, b) => new Date(b.lastMessageDate) - new Date(a.lastMessageDate));

    res.json(conversations);
  } catch (error) {
    console.error('Erreur récupération conversations:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des conversations' });
  }
});

// GET - Récupérer les messages avec un utilisateur spécifique
router.get('/conversations/:userId', async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const otherUserId = req.params.userId;

    // Vérifier que l'utilisateur existe
    const otherUser = await User.findById(otherUserId);
    if (!otherUser) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    // Récupérer tous les messages entre les deux utilisateurs
    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: otherUserId },
        { sender: otherUserId, receiver: currentUserId }
      ]
    })
      .populate('sender', 'fullname email role')
      .populate('receiver', 'fullname email role')
      .sort({ createdAt: 1 });

    // Marquer les messages comme lus
    await Message.updateMany(
      { sender: otherUserId, receiver: currentUserId, read: false },
      { read: true, readAt: new Date() }
    );

    res.json({
      user: {
        _id: String(otherUser._id),
        fullname: otherUser.fullname || 'Utilisateur',
        email: otherUser.email || '',
        role: otherUser.role || 'student'
      },
      messages: messages.map(msg => {
        const sender = msg.sender && typeof msg.sender === 'object' ? msg.sender : null;
        const isMe = sender && String(sender._id) === currentUserId;
        return {
          _id: String(msg._id),
          content: msg.content || '',
          sender: isMe ? 'me' : 'other',
          senderInfo: sender ? {
            _id: String(sender._id),
            fullname: sender.fullname || 'Utilisateur',
            role: sender.role || 'student'
          } : undefined,
          read: !!msg.read,
          createdAt: msg.createdAt ? new Date(msg.createdAt).toISOString() : new Date().toISOString()
        };
      })
    });
  } catch (error) {
    console.error('Erreur récupération conversation:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération de la conversation' });
  }
});

// GET - Récupérer tous les utilisateurs pour envoyer des messages (tous sauf soi)
router.get('/users', async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const users = await User.find({
      _id: { $ne: currentUserId },
      role: { $in: ['student', 'teacher', 'admin'] }
    }).select('_id fullname email role').lean();

    res.json(users.map(user => ({
      _id: String(user._id),
      fullname: user.fullname || 'Utilisateur',
      email: user.email || '',
      role: user.role || 'student'
    })));
  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des utilisateurs' });
  }
});

// POST - Envoyer un message
router.post('/send', async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.id;

    if (!receiverId || !content || !content.trim()) {
      return res.status(400).json({ message: 'Destinataire et contenu requis' });
    }

    // Vérifier que le destinataire existe
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'Destinataire non trouvé' });
    }

    // Créer le message
    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      content: content.trim()
    });

    // Populate pour retourner les infos complètes
    await message.populate('sender', 'fullname email role');
    await message.populate('receiver', 'fullname email role');

    const sender = message.sender && typeof message.sender === 'object' ? message.sender : null;
    const createdAt = message.createdAt ? new Date(message.createdAt).toISOString() : new Date().toISOString();
    const responsePayload = {
      _id: String(message._id),
      content: message.content,
      sender: 'me',
      senderInfo: sender ? {
        _id: String(sender._id),
        fullname: sender.fullname || 'Utilisateur',
        role: sender.role || 'student'
      } : undefined,
      read: !!message.read,
      createdAt
    };
    res.status(201).json(responsePayload);

    // Envoi en temps réel au destinataire s'il est connecté
    const payloadForReceiver = {
      _id: String(message._id),
      content: message.content,
      sender: 'other',
      senderId: String(senderId),
      receiverId: String(receiverId),
      senderInfo: sender ? {
        _id: String(sender._id),
        fullname: sender.fullname || 'Utilisateur',
        role: sender.role || 'student'
      } : undefined,
      read: false,
      createdAt
    };
    emitToUser(receiverId, 'new_message', payloadForReceiver);
  } catch (error) {
    console.error('Erreur envoi message:', error);
    res.status(500).json({ message: 'Erreur lors de l\'envoi du message' });
  }
});

// PUT - Marquer un message comme lu
router.put('/read/:messageId', async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const userId = req.user.id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message non trouvé' });
    }

    // Vérifier que l'utilisateur est le destinataire
    if (message.receiver.toString() !== userId) {
      return res.status(403).json({ message: 'Accès refusé' });
    }

    message.read = true;
    message.readAt = new Date();
    await message.save();

    res.json({ message: 'Message marqué comme lu' });
  } catch (error) {
    console.error('Erreur marquage message lu:', error);
    res.status(500).json({ message: 'Erreur lors du marquage du message' });
  }
});

// GET - Compter les messages non lus
router.get('/unread-count', async (req, res) => {
  try {
    const userId = req.user.id;

    const count = await Message.countDocuments({
      receiver: userId,
      read: false
    });

    res.json({ count });
  } catch (error) {
    console.error('Erreur comptage messages non lus:', error);
    res.status(500).json({ message: 'Erreur lors du comptage' });
  }
});

export default router;

