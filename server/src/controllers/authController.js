import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';
import jwt from 'jsonwebtoken';

export const register = async (req, res) => {
    const { name, password } = req.body;
    try {
        const existingUser = await prisma.user.findUnique({ where: { name } });
        if (existingUser) return res.status(400).json({ error: "Ce nom est déjà utilisé." });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await prisma.user.create({
            data: { name, password: hashedPassword }
        });

        res.status(201).json({ 
            user: { id: newUser.id, name: newUser.name } 
        });
    } catch (error) {
        res.status(500).json({ error: "Erreur lors de la création du compte." });
    }
};

export const login = async (req, res) => {
    const { name, password } = req.body;
    if (!name || !password) return res.status(400).json({ error: "Name and password required" });

    try {
        const user = await prisma.user.findUnique({ where: { name } });
        if (!user) return res.status(404).json({ error: "incorrect name/password" }); 

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: "incorrect name/password" });

        const token = jwt.sign(
            { userId: user.id }, 
            process.env.JWT_SECRET, 
            { expiresIn: '24h' }
        );

        res.status(200).json({
            token, 
            user: { id: user.id, name: user.name } 
        });
    } catch (error) {
        res.status(500).json({ error: "Erreur serveur" });
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { id: true, name: true }
        });

        if (!user) return res.status(404).json({ error: "User not found" });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
};

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

export const changePassword = async (req, res) => {
    const userId = req.user.userId;
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
        return res.status(400).json({ error: "Mot de passe actuel et nouveau mot de passe requis" });
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH || newPassword.length > MAX_PASSWORD_LENGTH) {
        return res.status(400).json({
            error: `Le nouveau mot de passe doit faire entre ${MIN_PASSWORD_LENGTH} et ${MAX_PASSWORD_LENGTH} caractères`,
        });
    }
    if (newPassword === currentPassword) {
        return res.status(400).json({ error: "Le nouveau mot de passe doit être différent de l'actuel" });
    }

    try {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        // 400 et non 401/403 : ces codes pourraient déclencher une déconnexion automatique côté front
        if (!isMatch) return res.status(400).json({ error: "Mot de passe actuel incorrect" });

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({ where: { id: userId }, data: { password: hashedPassword } });

        res.status(204).end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors du changement de mot de passe" });
    }
};