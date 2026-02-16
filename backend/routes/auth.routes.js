import express from 'express';
import crypto from 'crypto';
import User from '../models/User.model.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { validateRegister, validateLogin, validateForgotPassword, validateResetPassword } from '../middleware/validate.js';
import { sendPasswordResetEmail } from '../utils/email.js';

const router = express.Router();

// REGISTER
router.post('/register', validateRegister, async (req, res) => {
  try {
    console.log('📥 Données reçues:', req.body); // DEBUG
    const { fullname, email, password, role } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullname,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: role || 'student'
    });

    const token = jwt.sign(
      { 
        id: user._id.toString(), 
        fullname: user.fullname,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Inscription réussie ! Bienvenue sur E-Learning Pro',
      token,
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Erreur register:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// LOGIN
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ message: 'Email ou mot de passe incorrect' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Email ou mot de passe incorrect' });
    }

    const token = jwt.sign(
      { 
        id: user._id.toString(), 
        fullname: user.fullname,
        role: user.role || 'student'
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Connexion réussie ! Bon retour parmi nous',
      token,
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Erreur login:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// MOT DE PASSE OUBLIÉ : envoi d'un email avec lien (token)
router.post('/forgot-password', validateForgotPassword, async (req, res) => {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ message: 'Si ce compte existe, un email vous a été envoyé pour réinitialiser votre mot de passe.' });
    }
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    const resetLink = await sendPasswordResetEmail(user.email, resetToken);
    const payload = { message: 'Si ce compte existe, un email vous a été envoyé pour réinitialiser votre mot de passe.' };
    if (resetLink) payload.resetLink = resetLink;
    res.json(payload);
  } catch (err) {
    console.error('Erreur forgot-password:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// RÉINITIALISATION : token + nouveau mot de passe
router.post('/reset-password', validateResetPassword, async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() }
    });
    if (!user) {
      return res.status(400).json({ message: 'Lien invalide ou expiré. Demandez un nouveau lien.' });
    }
    user.password = await bcrypt.hash(newPassword, 12);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    res.json({ message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' });
  } catch (err) {
    console.error('Erreur reset-password:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

export default router;