import React, { useEffect, useState } from 'react';
import ProjectCard from './ProjectCard';
import { projectService } from '@/controller/projectService';

const ProjectList = ({ refreshTrigger }) => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                setProjects(await projectService.getAll());
            } catch (err) {
                console.error(err);
                setError("Impossible de charger les projets.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [refreshTrigger]);

    if (loading) return <div className="text-center p-8 text-gray-500">Chargement...</div>;
    if (error) return <div className="text-center p-8 text-red-500">{error}</div>;
    if (projects.length === 0) {
        return (
            <div className="text-center p-8 text-gray-400">
                Aucun projet pour l'instant. Crée-en un pour suivre ton épargne.
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
            ))}
        </div>
    );
};

export default ProjectList;