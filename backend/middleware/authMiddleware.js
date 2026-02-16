import jwt from 'jsonwebtoken';

export const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Vérifie le header Bearer
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Accès refusé : token manquant' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Vérifie et décode le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // On ajoute l'utilisateur dans req.user
    req.user = {
      id: decoded.id || decoded._id,
      fullname: decoded.fullname || null,
      role: decoded.role || 'student'
    };

    next(); // Tout est bon → on passe à la route
  } catch (error) {
    console.error('Token invalide ou expiré');
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }
};

// Middleware admin uniquement
export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès interdit : admin uniquement' });
  }
  next();
};