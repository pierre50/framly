export const Progress = ({
	value,
	className = "",
}: {
	value: number;
	className?: string;
}) => {
	return (
		<div
			className={`w-full bg-slate-200 rounded-full h-2.5 overflow-hidden ${className}`}
		>
			<div
				className="bg-primary h-full transition-all duration-500 ease-out"
				style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
			/>
		</div>
	);
};
