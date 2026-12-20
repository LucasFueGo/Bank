import { useNavigate } from 'react-router-dom';
import { ChevronRight, PiggyBank, Users } from 'lucide-react';
import ProgressRing from './ProgressRing';
import { formatEUR, formatDate } from '@/utils/format';

const ProjectCard = ({ project }) => {
    const navigate = useNavigate();
    const hasGoal = project.targetAmount != null;
    const reached = hasGoal && project.progress >= 100;

    const ringProgress = hasGoal ? project.progress : 100;
    const ringColor = reached ? 'text-emerald-500' : 'text-orange-500';

    return (
        <div
            onClick={() => navigate(`/projects/${project.id}`)}
            className="flex items-center gap-4 bg-white rounded-xl border border-gray-100 shadow-sm p-4 cursor-pointer hover:shadow-md hover:border-orange-200 transition"
        >
            <ProgressRing progress={ringProgress} colorClass={ringColor}>
                {hasGoal ? `${project.progress}%` : <PiggyBank className="h-5 w-5 text-orange-500" />}
            </ProgressRing>

            <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{project.name}</h3>

                {(project.memberCount > 1 || !project.isOwner) && (
                    <p className="flex items-center gap-1 text-xs text-gray-400">
                        <Users className="h-3 w-3" />
                        {project.isOwner
                            ? `Partagé avec ${project.memberCount - 1} personne${project.memberCount > 2 ? 's' : ''}`
                            : `Projet de ${project.owner.name}`}
                    </p>
                )}

                <p className="text-sm text-gray-600">
                    <span className="font-bold text-gray-900">{formatEUR(project.saved)}</span>
                    {hasGoal ? ` sur ${formatEUR(project.targetAmount)}` : ' mis de côté'}
                </p>

                {hasGoal && !reached && project.monthlyNeeded != null && (
                    <p className="text-xs text-gray-500">
                        ≈ {formatEUR(project.monthlyNeeded)} / mois
                        {project.targetDate && ` jusqu'au ${formatDate(project.targetDate)}`}
                    </p>
                )}
                {reached && <p className="text-xs font-medium text-emerald-600">Objectif atteint 🎉</p>}
                {!hasGoal && <p className="text-xs text-gray-400">Sans objectif</p>}
            </div>

            {/* Dépensé : visible seulement si un groupe est lié (sur écran large) */}
            {project.spent != null && (
                <div className="hidden sm:block text-right">
                    <p className="text-xs text-gray-400">Dépensé ({project.group?.name})</p>
                    <p className="text-sm font-semibold text-red-500">{formatEUR(project.spent)}</p>
                </div>
            )}

            <ChevronRight className="h-5 w-5 text-gray-300 shrink-0" />
        </div>
    );
};

export default ProjectCard;