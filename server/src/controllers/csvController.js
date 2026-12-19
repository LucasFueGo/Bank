import { parse } from "csv-parse/sync";
import prisma from "../config/db.js";
import { normalizeIban } from "../utils/iban.js";

const parseDate = (str) => {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(str?.trim() ?? "");
  if (!m) return null;
  const [, dd, mm, y] = m;
  const year = y.length === 2 ? 2000 + Number(y) : Number(y);
  const date = new Date(Date.UTC(year, Number(mm) - 1, Number(dd)));
  return isNaN(date.getTime()) ? null : date;
};

const parseAmount = (str) => {
  if (!str) return NaN;
  let s = str
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/[^\d,.\-+]/g, "");

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");

  if (lastComma > lastDot) {
    // format européen : 1.234,56
    s = s.replace(/\./g, "").replace(",", ".");
  } else {
    // format anglo : 1,234.56 ou -4.00
    s = s.replace(/,/g, "");
  }
  return Number(s);
};

// Catégorie par défaut de l'utilisateur (créée si elle n'existe pas)
const getDefaultCategoryId = async (userId) => {
  const category = await prisma.category.upsert({
    where: { userId_name: { userId, name: "Autre" } },
    update: {},
    create: { userId, name: "Autre" },
  });
  return category.id;
};

export const uploadCsv = async (req, res) => {
  const userId = req.user.userId;

  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier CSV reçu" });
  }

  try {
    const records = parse(req.file.buffer, {
      columns: true,
      delimiter: ";",
      skip_empty_lines: true,
      trim: true,
      bom: true,
    });

    if (records.length === 0) {
      return res.status(400).json({ error: "Le fichier est vide" });
    }

    const categoryId = await getDefaultCategoryId(userId);

    const transactions = [];
    const errors = [];
    let skipped = 0;

    const savings = await prisma.savingsAccount.findMany({
      where: { userId },
      select: { iban: true },
    });
    const savingsIbans = new Set(savings.map((s) => s.iban));

    records.forEach((row, i) => {
      const line = i + 2;

      if (row["Statut"] !== "Accepté") {
        skipped++;
        return;
      }

      const externalId = row["Nº de séquence"];
      const date = parseDate(row["Date d'exécution"]);
      const amount = parseAmount(row["Montant"]);

      if (!externalId) return errors.push(`Ligne ${line} : n° de séquence manquant`);
      if (!date) return errors.push(`Ligne ${line} : date invalide`);
      if (isNaN(amount)) return errors.push(`Ligne ${line} : montant invalide`);

      const description =
        [row["Nom de la contrepartie"], row["Communication"]]
          .filter(Boolean)
          .join(" - ") || "Sans description";

      const counterpartyAccount = normalizeIban(row["Contrepartie"]) || null;

      const isSavings = counterpartyAccount !== null && savingsIbans.has(counterpartyAccount);

      let type;
      if (isSavings) {
        type = amount < 0 ? "EPARGNE" : "DESEPARGNE";
      } else {
        type = amount < 0 ? "DEPENSE" : "GAIN";
      }

      transactions.push({
        userId,
        externalId,
        date,
        amount: Math.abs(amount),
        type,
        description,
        categoryId,
        counterpartyAccount,
        groupId: null,
      });
    });

    if (errors.length > 0) {
      return res.status(400).json({ error: "Fichier invalide", details: errors });
    }

    const result = await prisma.transaction.createMany({
      data: transactions,
      skipDuplicates: true,
    });

    return res.status(201).json({
      inserted: result.count,
      duplicates: transactions.length - result.count,
      skipped,
    });
  } catch (error) {
    console.error(error);
    if (error.code?.startsWith("CSV_")) {
      return res.status(400).json({ error: "CSV mal formé : " + error.message });
    }
    return res.status(500).json({ error: "Erreur lors de l'import du CSV" });
  }
};