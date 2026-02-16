const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4200';

/**
 * Envoie un email avec le lien de réinitialisation (si SMTP configuré + nodemailer installé).
 * Sinon retourne le lien pour l'afficher sur la page (mode dev, pas besoin de nodemailer).
 * @returns {Promise<string|null>} resetUrl si pas d'email envoyé, null si email envoyé
 */
export async function sendPasswordResetEmail(toEmail, resetToken) {
  const resetUrl = `${FRONTEND_URL}/reset-password?token=${resetToken}`;

  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    try {
      const nodemailer = (await import('nodemailer')).default;
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"E-Learning Pro" <noreply@elearning.com>',
        to: toEmail,
        subject: 'Réinitialisation de votre mot de passe - E-Learning Pro',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <h2 style="color: #1976d2;">Réinitialisation du mot de passe</h2>
            <p>Cliquez sur le lien pour choisir un nouveau mot de passe :</p>
            <p style="margin: 1.5rem 0;"><a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #1976d2; color: white; text-decoration: none; border-radius: 8px;">Réinitialiser</a></p>
            <p style="color: #666; font-size: 14px;">Ce lien expire dans 1 heure. Lien : ${resetUrl}</p>
          </div>
        `
      });
      return null;
    } catch (err) {
      console.warn('📧 Envoi email échoué (nodemailer manquant ou SMTP invalide), lien retourné:', err.message);
      return resetUrl;
    }
  }
  return resetUrl;
}
