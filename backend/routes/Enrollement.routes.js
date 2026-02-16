// backend/routes/enrollment.routes.js
import express from 'express';
import Enrollment from '../models/Enrollement.model.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// RÉCUPÉRER TOUS LES COURS INSCRITS DE L'UTILISATEUR
router.get('/my-enrollments', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const enrollments = await Enrollment.find({ user: userId })
      .populate({
        path: 'course',
        select: 'title thumbnail duration instructor description level'
      })
      .lean();

    res.json(enrollments);
  } catch (error) {
    console.error('Erreur my-enrollments:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

export default router;