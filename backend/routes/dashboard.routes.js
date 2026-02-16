// backend/routes/dashboard.routes.js → VERSION ULTIME QUI MARCHE TOUJOURS
import express from 'express';
import Enrollment from '../models/Enrollement.model.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', authMiddleware, async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: 'Non authentifié' });
    }

    const userId = req.user.id;

    const enrollments = await Enrollment.find({ user: userId })
      .populate('course', 'title duration thumbnail')
      .lean();

    const stats = {
      coursesEnrolled: enrollments.length,
      coursesCompleted: enrollments.filter(e => e.completed).length,
      totalHours: Math.round(enrollments.reduce((acc, e) => acc + (e.course?.duration || 0), 0)),
      certificates: enrollments.filter(e => e.completed).length,
      currentStreak: 7,
      lastCourse: enrollments[0]?.course?.title || 'Aucun cours',
      progress: enrollments.length > 0
        ? Math.round(enrollments.reduce((acc, e) => acc + (e.progress || 0), 0) / enrollments.length)
        : 0,
      recentCourses: enrollments.slice(0, 4).map(e => ({
        title: e.course?.title || 'Cours sans titre',
        progress: e.progress || 0,
        thumbnail: e.course?.thumbnail || 'https://via.placeholder.com/300x200/78DBE2/ffffff?text=Cours'
      }))
    };

    // CETTE LIGNE EST LA CLÉ
    return res.status(200).json({ stats });

  } catch (error) {
    console.error('ERREUR DASHBOARD:', error);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
});

export default router;