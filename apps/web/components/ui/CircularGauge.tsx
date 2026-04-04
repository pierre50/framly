import { Typography } from "./Typography";

interface GaugeProps {
	score: number;
	size?: "sm" | "md" | "lg";
	showPercentage?: boolean;
	dark?: boolean;
}

export function CircularGauge({
	score,
	size = "md",
	showPercentage = false,
	dark = false,
}: GaugeProps) {
	const value = score <= 1 ? Math.round(score * 100) : score;

	const config = {
		sm: {
			container: "w-20 h-20",
			stroke: 5,
			r: 34,
			center: 40,
			font: "text-xl",
			dash: 213,
		},
		md: {
			container: "w-24 h-24",
			stroke: 6,
			r: 40,
			center: 48,
			font: "text-2xl",
			dash: 251,
		},
		lg: {
			container: "w-32 h-32",
			stroke: 8,
			r: 56,
			center: 64,
			font: "text-3xl",
			dash: 352,
		},
	};

	const c = config[size];

	const colorClass =
		value >= 80
			? "text-success"
			: value < 40
				? "text-destructive"
				: dark
					? "text-ink-muted"
					: "text-muted-foreground";

	return (
		<div className={`ds-circular-gauge relative ${c.container} ${colorClass} `}>
			<svg
				className={`${c.container} -rotate-90`}
				aria-hidden="true"
				focusable="false"
			>
				<circle
					cx={c.center}
					cy={c.center}
					r={c.r}
					stroke="currentColor"
					strokeWidth={c.stroke}
					fill="none"
					className="text-progress-track"
				/>
				<circle
					cx={c.center}
					cy={c.center}
					r={c.r}
					stroke="currentColor"
					strokeWidth={c.stroke}
					fill="none"
					strokeDasharray={`${(value / 100) * c.dash} ${c.dash}`}
					className={`transition-all duration-1000`}
					strokeLinecap="round"
				/>
			</svg>
			<div className="absolute inset-0 flex flex-col items-center justify-center">
				<span className={`${c.font} font-extrabold`}>{value}</span>
				<Typography variant="sm" color={dark ? "mutedDark" : "muted"}>
					{showPercentage ? "%" : "/ 100"}
				</Typography>
			</div>
		</div>
	);
}
