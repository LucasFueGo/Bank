import prisma from "../config/db.js";
import { normalizeIban, isValidIbanFormat } from "../utils/iban.js";

export const getSavingsAccounts = async (req, res) => {
  const userId = req.user.userId;
  try {
    const accounts = await prisma.savingsAccount.findMany({ where: { userId } });
    res.json(accounts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur récupération comptes épargne" });
  }
};

export const addSavingsAccount = async (req, res) => {
  const userId = req.user.userId;
  const iban = normalizeIban(req.body.iban);
  const label = req.body.label?.trim() || null;

  if (!isValidIbanFormat(iban)) {
    return res.status(400).json({ error: "Numéro de compte invalide" });
  }

  try {
    const [account, , ] = await prisma.$transaction([
      prisma.savingsAccount.create({ data: { userId, iban, label } }),
      // Reclassement des transactions déjà importées
      prisma.transaction.updateMany({
        where: { userId, counterpartyAccount: iban, type: "DEPENSE" },
        data: { type: "EPARGNE" },
      }),
      prisma.transaction.updateMany({
        where: { userId, counterpartyAccount: iban, type: "GAIN" },
        data: { type: "DESEPARGNE" },
      }),
    ]);
    res.status(201).json(account);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ error: "Ce compte est déjà enregistré" });
    }
    console.error(error);
    res.status(500).json({ error: "Erreur ajout compte épargne" });
  }
};

export const deleteSavingsAccount = async (req, res) => {
  const userId = req.user.userId;
  const id = parseInt(req.params.id);
  try {
    const result = await prisma.savingsAccount.deleteMany({ where: { id, userId } });
    if (result.count === 0) return res.status(404).json({ error: "Compte introuvable" });
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur suppression compte épargne" });
  }
};