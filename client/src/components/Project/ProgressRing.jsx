const ProgressRing = ({ progress, size = 72, stroke = 8, colorClass = 'text-orange-500', children }) => {
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - Math.min(Math.max(progress, 0), 100) / 100);

    return (
        <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
                {/* piste grise */}
                <circle
                    cx={size / 2} cy={size / 2} r={radius}
                    fill="none" stroke="currentColor" strokeWidth={stroke}
                    className="text-gray-100"
                />
                {/* partie remplie */}
                <circle
                    cx={size / 2} cy={size / 2} r={radius}
                    fill="none" stroke="currentColor" strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    className={`${colorClass} transition-all duration-700`}
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-gray-800">
                {children}
            </div>
        </div>
    );
};

export default ProgressRing;