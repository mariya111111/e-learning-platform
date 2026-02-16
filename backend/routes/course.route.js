import express from 'express';
import Course from '../models/Course.model.js';
const router = express.Router();

// GET tous les cours
router.get('/', async (req, res) => {
  try {
    const courses = await Course.find();
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération des cours.' });
  }
});

// GET un cours par ID
router.get('/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Cours non trouvé' });
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
});
// POST - créer un cours
router.post('/', async (req, res) => {
  try {
    const { title, thumbnail, duration, instructor } = req.body;
    const newCourse = new Course({ title, thumbnail, duration, instructor });
    await newCourse.save();
    res.status(201).json(newCourse);
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la création du cours.' });
  }
});

// PUT - modifier un cours
router.put('/:id', async (req, res) => {
  try {
    const { title, description, thumbnail, duration, level, instructor, price, isPublished } = req.body;
    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      { title, description, thumbnail, duration, level, instructor, price, isPublished },
      { new: true, runValidators: true }
    );
    if (!updatedCourse) {
      return res.status(404).json({ message: 'Cours non trouvé' });
    }
    res.json(updatedCourse);
  } catch (error) {
    console.error('Erreur modification cours:', error);
    res.status(500).json({ message: 'Erreur lors de la modification du cours.' });
  }
});

// DELETE - supprimer un cours
router.delete('/:id', async (req, res) => {
  try {
    const deletedCourse = await Course.findByIdAndDelete(req.params.id);
    if (!deletedCourse) {
      return res.status(404).json({ message: 'Cours non trouvé' });
    }
    res.json({ message: 'Cours supprimé avec succès', course: deletedCourse });
  } catch (error) {
    console.error('Erreur suppression cours:', error);
    res.status(500).json({ message: 'Erreur lors de la suppression du cours.' });
  }
});

export default router;