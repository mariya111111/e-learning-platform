import { body, validationResult } from 'express-validator';

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Erreurs de validation:', errors.array()); // DEBUG
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array(), // Envoie toutes les erreurs pour debug
      success: false
    });
  }
  next();
};

// Validation pour l'inscription
export const validateRegister = [
  body('fullname')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Le nom complet doit contenir entre 3 et 50 caractères'),

  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Veuillez entrer un email valide'),

  body('password')
    .isLength({ min: 8 })
    .matches(/\d/)
    .withMessage('Le mot de passe doit contenir au moins 8 caractères et un chiffre'),

  body('role')
    .optional()
    .isIn(['student', 'teacher', 'admin'])
    .withMessage('Le rôle doit être student, teacher ou admin'),

  handleValidationErrors
];

// Validation pour la création d'utilisateur par l'admin
export const validateCreateUser = [
  body('fullname')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Le nom complet doit contenir entre 3 et 50 caractères'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Veuillez entrer un email valide'),
  body('password')
    .isLength({ min: 8 })
    .matches(/\d/)
    .withMessage('Le mot de passe doit contenir au moins 8 caractères et un chiffre'),
  body('role')
    .isIn(['student', 'teacher', 'admin'])
    .withMessage('Le rôle doit être student, teacher ou admin'),
  handleValidationErrors
];

// Validation pour la connexion
export const validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Email invalide'),

  body('password')
    .notEmpty()
    .withMessage('Mot de passe requis'),

  handleValidationErrors
];

// Mot de passe oublié : email uniquement
export const validateForgotPassword = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Veuillez entrer un email valide'),
  handleValidationErrors
];

// Réinitialisation : token + nouveau mot de passe
export const validateResetPassword = [
  body('token').notEmpty().withMessage('Token manquant'),
  body('newPassword')
    .isLength({ min: 8 })
    .matches(/\d/)
    .withMessage('Le mot de passe doit contenir au moins 8 caractères et un chiffre'),
  handleValidationErrors
];

// Bonus pour plus tard (création de cours)
export const validateCourse = [
  body('title')
    .trim()
    .isLength({ min: 5 })
    .withMessage('Le titre doit faire au moins 5 caractères'),

  body('description')
    .trim()
    .isLength({ min: 10 })
    .withMessage('La description doit faire au moins 10 caractères'),

  handleValidationErrors
];