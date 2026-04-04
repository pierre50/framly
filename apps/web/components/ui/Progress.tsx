export const Progress = ({
	value,
	className = "",
}: {
	value: number;
	className?: string;
}) => {
	return (
		<div
			className={`h-2.5 w-full overflow-hidden rounded-full bg-progress-track ${className}`}
		>
			<div
				className="h-full bg-progress-fill transition-all duration-500 ease-out"
				style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
			/>
		</div>
	);
};
