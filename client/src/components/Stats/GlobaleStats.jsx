import React, { useState, useContext, useEffect } from 'react';
import { DateContext } from '@/context/DateContext';
import { statsService } from '@/controller/statsService';
import { VIEW_MODES } from '@/context/DatesModes';
import { formatEUR, formatSignedEUR } from '@/utils/format';

const Stat = ({ label, value, className = '' }) => (
    <div className="flex flex-col min-w-0">
        <span className="text-[11px] sm:text-xs text-gray-500 uppercase font-medium tracking-wide">
            {label}
        </span>
        <span className={`font-bold text-base sm:text-lg whitespace-nowrap tabular-nums ${className}`}>
            {value}
        </span>
    </div>
);

const GlobaleStats = ({ title = "Vue d'ensemble", refreshTrigger = 0, showSwitch = true }) => {
    const { month, setMonth, year, setYear, months, years, viewMode, setViewMode } = useContext(DateContext);
    const [globalStats, setglobalStats] = useState({ income: 0, expense: 0, saving:0, balance: 0, balanceSave:0 });
    const isMonthly = !showSwitch || viewMode === VIEW_MODES.MONTH;

    useEffect(() => {
        const fetchData = async () => {
            try {
                let stats;
                if(isMonthly){
                    stats = await statsService.getMonthlyStats(month, year);
                } else {
                    stats = await statsService.getYearStats(year);
                }
                setglobalStats(stats);
                
            } catch (error) {
                console.error(error);
            }
        };
        fetchData();
    }, [month, year, viewMode, refreshTrigger, isMonthly]);    

    return (
        <div className="p-6 border-b border-gray-100 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-gray-700">{title}</h2>
                
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                    
                    {/* SWITCH */}
                    {showSwitch && (
                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            <button
                                onClick={() => setViewMode(VIEW_MODES.MONTH)}
                                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                                    viewMode === VIEW_MODES.MONTH 
                                        ? 'bg-white shadow-sm text-gray-900' 
                                        : 'text-gray-500 hover:text-gray-700'
                                }`}
                            >
                                {VIEW_MODES.MONTH.label}
                            </button>
                            <button
                                onClick={() => setViewMode(VIEW_MODES.YEAR)}
                                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                                    viewMode === VIEW_MODES.YEAR
                                        ? 'bg-white shadow-sm text-gray-900' 
                                        : 'text-gray-500 hover:text-gray-700'
                                }`}
                            >
                                {VIEW_MODES.YEAR.label}
                            </button>
                        </div>
                    )}

                    {/* DATE */}
                    <div className="flex gap-2">
                        {isMonthly && (
                            <select 
                                value={month} 
                                onChange={(e) => setMonth(parseInt(e.target.value))}
                                className="block rounded-md border-gray-300 py-1.5 pl-3 pr-8 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-primary sm:text-sm sm:leading-6 cursor-pointer outline-none"
                            >
                                {months.map((m) => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                        )}

                        <select 
                            value={year} 
                            onChange={(e) => setYear(parseInt(e.target.value))}
                            className="block rounded-md border-gray-300 py-1.5 pl-3 pr-8 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-primary sm:text-sm sm:leading-6 cursor-pointer outline-none"
                        >
                            {years.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>

                </div>
            </div>

            {/* Statistiques */}
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-8 pt-2">
                {/* Solde : en haut et pleine largeur sur mobile, dernière colonne sur écran large */}
                <div className="col-span-3 sm:col-span-1 order-first sm:order-last rounded-xl bg-gray-50 p-3 sm:bg-transparent sm:p-0">
                    <span className="text-[11px] sm:text-xs text-gray-500 uppercase font-medium tracking-wide">
                        Solde
                    </span>
                    <span
                        className={`block font-bold text-2xl sm:text-lg whitespace-nowrap tabular-nums ${
                            globalStats.balance >= 0 ? 'text-gray-900' : 'text-red-600'
                        }`}
                    >
                        {formatSignedEUR(globalStats.balance)}
                    </span>
                    <span className="block text-xs text-gray-500 whitespace-nowrap tabular-nums">
                        Après épargne : {formatSignedEUR(globalStats.balanceSave)}
                    </span>
                </div>

                <Stat label="Revenus" value={formatSignedEUR(globalStats.income)} className="text-emerald-600" />
                <Stat label="Dépenses" value={formatSignedEUR(-globalStats.expense)} className="text-red-500" />
                <Stat label="Épargne" value={formatEUR(globalStats.saving)} className="text-orange-500" />
            </div>  
        </div>
    )
}

export default GlobaleStats