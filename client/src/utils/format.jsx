export const formatEUR = (n) =>
    (n ?? 0).toLocaleString('fr-BE', { style: 'currency', currency: 'EUR' });

export const formatDate = (d) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export const formatSignedEUR = (n) =>
    (n ?? 0).toLocaleString('fr-BE', {
        style: 'currency',
        currency: 'EUR',
        signDisplay: 'exceptZero',
    });