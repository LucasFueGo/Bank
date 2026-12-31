import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceArea } from 'recharts';
import Layout from '@/components/Layout/Layout';
import Loader from '@/components/ui/Loader';
import { DateContext } from '@/context/DateContext';
import { VIEW_MODES } from '@/context/DatesModes';
import { formatEUR, formatSignedEUR, formatDate } from '@/utils/format';
import { getTypeStyle } from '@/utils/transactionStyles';
import { useDashboardData } from './useDashboardData';

const Card = ({ title, to, className = '', children }) => (
    <section className={`bg-white rounded-xl shadow-sm border border-gray-100 p-5 min-w-0 ${className}`}>
        <div className="flex justify-between items-baseline gap-3 mb-4">
            <h2 className="font-semibold text-gray-700">{title}</h2>
            {to && <Link to={to} className="text-sm text-gray-500 hover:text-red-600">Voir le détail</Link>}
        </div>
        {children}
    </section>
);

const Empty = ({ children }) => <p className="text-sm text-gray-500">{children}</p>;

// Ligne avec libellé, montant et barre de proportion
const Meter = ({ label, value, percent, color }) => (
    <li>
        <div className="flex justify-between gap-3 text-sm mb-1">
            <span className="text-gray-600 truncate">{label}</span>
            <span className="font-semibold tabular-nums whitespace-nowrap">{value}</span>
        </div>
        <div className="h-2 rounded-full bg-gray-100">
            <div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} />
        </div>
    </li>
);

// Couleur de fond selon ce qui reste après épargne et dépenses
const monthBackground = ({ income, expense, saving }) => {
    if (!income && !expense && !saving) return null;

    const left = Math.round((income - saving - expense) * 100); // en centimes
    if (left > 0) return '#10b981';
    if (left === 0) return '#f97316';
    return '#ef4444';
};

function Dashboard() {
    const { data, error } = useDashboardData();
    const { setMonth, setYear, setViewMode } = useContext(DateContext);
    const navigate = useNavigate();

    if (error) return <Layout><p className="text-red-600">{error}</p></Layout>;
    if (!data) return <Layout><Loader /></Layout>;

    const { months, accounts, totalSaved, categories, projects, recent } = data;
    const current = months[months.length - 1];
    const unassigned = totalSaved - accounts.reduce((s, a) => s + a.net, 0);
    const maxAccount = Math.max(...accounts.map((a) => a.net), 1);
    const maxCategory = categories[0]?.value || 1;

    const openMonth = ({ payload }) => {
        setMonth(payload.month);
        setYear(payload.year);
        setViewMode(VIEW_MODES.MONTH);
        navigate('/stats');
    };

    const summary = [
        ['Revenus du mois', formatEUR(current.income), 'text-emerald-600'],
        ['Dépenses du mois', formatEUR(current.expense), 'text-red-500'],
        ['Épargne du mois', formatSignedEUR(current.saving), 'text-blue-500'],
        ['Total mis de côté', formatEUR(totalSaved), 'text-gray-900'],
    ];

    return (
        <Layout>
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Vue d'ensemble</h1>

            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {summary.map(([label, value, color]) => (
                    <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                        <dt className="text-sm text-gray-500">{label}</dt>
                        <dd className={`text-xl font-bold tabular-nums ${color}`}>{value}</dd>
                    </div>
                ))}
            </dl>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card title="Les 12 derniers mois" to="/stats" className="lg:col-span-2">
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={months}>
                                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                                <YAxis tickLine={false} axisLine={false} fontSize={12} width={45} />
                                <Tooltip formatter={(v) => formatEUR(v)} />
                                <Legend />
                                {months.map((m) => {
                                    const color = monthBackground(m);
                                    return color && (
                                        <ReferenceArea key={m.key} x1={m.label} x2={m.label} fill={color} fillOpacity={0.1} />
                                    );
                                })}
                                <Bar dataKey="income" name="Revenus" fill="#10b981" onClick={openMonth} cursor="pointer" />
                                <Bar dataKey="expense" name="Dépenses" fill="#ef4444" onClick={openMonth} cursor="pointer" />
                                <Bar dataKey="saving" name="Épargne" fill="#3b82f6" onClick={openMonth} cursor="pointer" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                        Fond vert : il reste de l'argent. Orange : il ne reste rien. Rouge : tu as dépassé tes revenus.
                    </p>
                </Card>

                <Card title="Épargne par compte">
                    {accounts.length === 0 && <Empty>Ajoute un compte épargne dans les paramètres.</Empty>}
                    <ul className="space-y-4">
                        {accounts.map((a) => (
                            <Meter key={a.id} label={a.label || a.iban} value={formatEUR(a.net)}
                                percent={(a.net / maxAccount) * 100} color="bg-blue-500" />
                        ))}
                    </ul>
                    {Math.abs(unassigned) >= 0.01 && (
                        <p className="mt-4 text-xs text-gray-500">Hors compte : {formatEUR(unassigned)}</p>
                    )}
                </Card>

                <Card title="Dépenses du mois par catégorie" to="/stats">
                    {categories.length === 0 && <Empty>Aucune dépense ce mois-ci.</Empty>}
                    <ul className="space-y-3">
                        {categories.slice(0, 5).map((c, i) => (
                            <Meter key={i} label={c.name} value={formatEUR(c.value)}
                                percent={(c.value / maxCategory) * 100} color="bg-red-400" />
                        ))}
                    </ul>
                </Card>

                <Card title="Projets" to="/projects">
                    {projects.length === 0 && <Empty>Crée un projet pour suivre un objectif.</Empty>}
                    <ul className="space-y-3">
                        {projects.slice(0, 4).map((p) => (
                            <Meter key={p.id} label={p.name}
                                value={p.targetAmount != null ? `${p.progress} %` : formatEUR(p.saved)}
                                percent={p.progress ?? 0} color="bg-emerald-500" />
                        ))}
                    </ul>
                </Card>

                <Card title="Dernières transactions" to="/transactions">
                    {recent.length === 0 && <Empty>Ajoute une transaction ou importe un CSV.</Empty>}
                    <ul className="divide-y divide-gray-100">
                        {recent.map((t) => (
                            <li key={t.id}>
                                <Link to={`/transaction/${t.id}`} className="flex justify-between gap-3 py-2 text-sm">
                                    <span className="min-w-0">
                                        <span className="block truncate">{t.description}</span>
                                        <span className="text-xs text-gray-400">{formatDate(t.date)}</span>
                                    </span>
                                    <span className={`font-semibold whitespace-nowrap ${getTypeStyle(t.type).color}`}>
                                        {getTypeStyle(t.type).sign}{formatEUR(t.amount)}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </Layout>
    );
}

export default Dashboard;