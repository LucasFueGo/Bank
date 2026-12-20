export const TYPE_STYLES = {
    GAIN:       { label: 'Gain',              color: 'text-emerald-600', bg: 'bg-emerald-500', sign: '+ ' },
    DEPENSE:    { label: 'Dépense',           color: 'text-red-500',     bg: 'bg-red-500',     sign: '- ' },
    EPARGNE:    { label: 'Épargne',           color: 'text-blue-500',  bg: 'bg-blue-500',  sign: ''   },
    DESEPARGNE: { label: "Retrait d'épargne", color: 'text-purple-500',  bg: 'bg-purple-500',  sign: ''   },
};

export const DEFAULT_STYLE = { label: 'Autre', color: 'text-gray-500', bg: 'bg-gray-500', sign: '' };

export const getTypeStyle = (type) => TYPE_STYLES[type] ?? DEFAULT_STYLE;

export const SAVINGS_TYPES = ['EPARGNE', 'DESEPARGNE'];

export const TYPE_OPTIONS = Object.entries(TYPE_STYLES).map(([value, s]) => ({
    value,
    label: s.label,
}));