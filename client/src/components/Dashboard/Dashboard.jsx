import { useState } from 'react';
import Layout from '@/components/Layout/Layout';
import { Button } from '@/components/ui/Button';
import TransactionForm from '@/components/Transaction/TransactionForm';
import TransactionHistory from '@/components/Transaction/TransactionHistory';
import CategoryForm from '@/components/Category/CategoryForm';
import CsvUpload from '@/components/Csv/CsvUpload';

function Dashboard() {

    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);

    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

    const [refreshKey, setRefreshKey] = useState(0);

    const [isImportCsvModalOpen, setIsImportCsvModalOpen] = useState(false);

    const handleOpenNewTransaction = () => {
        setEditingTransaction(null);
        setIsTransactionModalOpen(true);
    };

    const handleOpenEditTransaction = (transaction) => {
        setEditingTransaction(transaction);
        setIsTransactionModalOpen(true);
    };

    const handleTransactionSuccess = () => {
        setIsTransactionModalOpen(false);
        setEditingTransaction(null);
        setRefreshKey(prev => prev + 1);
    };

    const handleCategorySuccess = () => {
        setIsCategoryModalOpen(false);
    };

    const handleOpenImportCsv = () => {
        setIsImportCsvModalOpen(true);
    }

    const handlecloseImportCsv = () => {
        setIsImportCsvModalOpen(false);
    }

    return (
        <Layout>
        </Layout>
    )
}

export default Dashboard;