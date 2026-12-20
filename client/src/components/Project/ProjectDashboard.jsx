import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import Layout from '@/components/Layout/Layout';
import { Button } from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import ProjectList from '@/components/Project/ProjectList';
import ProjectForm from '@/components/Project/ProjectForm';

const ProjectDashboard = () => {
    const [showForm, setShowForm] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleSuccess = () => {
        setShowForm(false);
        setRefreshTrigger((n) => n + 1);
    };

    return (
        <Layout>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">Mes Projets</h1>
                <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Nouveau projet
                </Button>
            </div>

            <ProjectList refreshTrigger={refreshTrigger} />

            <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Nouveau projet">
                <ProjectForm onSuccess={handleSuccess} />
            </Modal>
        </Layout>
    );
};

export default ProjectDashboard;