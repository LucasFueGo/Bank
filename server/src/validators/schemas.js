import { z } from 'zod';

// '', null, undefined ou NaN envoyés par le client -> null
const optionalId = z.preprocess(
    (v) => (v === '' || v === undefined || v === null || Number.isNaN(v) ? null : v),
    z.coerce.number().int().positive().nullable()
);

export const registerSchema = z.object({
    name: z.string({ required_error: "Nom requis" }).trim()
        .min(3, "Le nom doit faire au moins 3 caractères")
        .max(30, "Le nom ne doit pas dépasser 30 caractères"),
    password: z.string({ required_error: "Mot de passe requis" })
        .min(8, "Le mot de passe doit faire au moins 8 caractères")
        .max(72, "Le mot de passe ne doit pas dépasser 72 caractères"),
});

export const loginSchema = z.object({
    name: z.string({ required_error: "Name and password required" }).min(1, "Name and password required"),
    password: z.string({ required_error: "Name and password required" }).min(1, "Name and password required"),
});

export const transactionSchema = z.object({
    amount: z.coerce.number({ invalid_type_error: "Montant invalide" })
        .positive("Le montant doit être positif")
        .max(1_000_000_000, "Montant trop élevé"),
    type: z.enum(['GAIN', 'DEPENSE', 'EPARGNE', 'DESEPARGNE'], {
        errorMap: () => ({ message: "Type de transaction invalide" }),
    }),
    description: z.string({ required_error: "Description requise" }).trim()
        .min(1, "Description requise")
        .max(200, "Description trop longue (200 caractères max)"),
    categoryId: optionalId.optional(),
    groupId: optionalId.optional(),
    projectId: optionalId.optional(),
    savingsAccountId: optionalId.optional(),
    date: z.preprocess(
        (v) => (v === '' || v === null ? undefined : v),
        z.coerce.date({ invalid_type_error: "Date invalide" }).optional()
    ),
});

const nameOnly = (max) => z.object({
    name: z.string({ required_error: "Le nom est requis" }).trim()
        .min(1, "Le nom est requis")
        .max(max, `Le nom ne doit pas dépasser ${max} caractères`),
});

export const groupSchema = nameOnly(50);
export const categorySchema = nameOnly(50);
export const inviteSchema = nameOnly(30);
