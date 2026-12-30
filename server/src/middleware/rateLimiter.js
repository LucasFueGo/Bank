import { rateLimit } from 'express-rate-limit';

const limiter = (options, message) =>
    rateLimit({
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        handler: (req, res) => res.status(429).json({ error: message }),
        ...options,
    });

// 10 connexions ratées max / IP / 15 min (les connexions réussies ne comptent pas)
export const loginLimiter = limiter(
    { windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true },
    "Trop de tentatives de connexion. Réessaie dans 15 minutes."
);

// 5 créations de compte max / IP / heure
export const registerLimiter = limiter(
    { windowMs: 60 * 60 * 1000, limit: 5 },
    "Trop de créations de compte. Réessaie plus tard."
);

export const passwordLimiter = limiter(
    { windowMs: 15 * 60 * 1000, limit: 10 },
    "Trop de tentatives. Réessaie dans 15 minutes."
);

export const inviteLimiter = limiter(
    { windowMs: 60 * 60 * 1000, limit: 20 },
    "Trop d'invitations envoyées. Réessaie plus tard."
);
