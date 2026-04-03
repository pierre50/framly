// components/marketing/HeroBackground.tsx

export const HeroBackground = () => {
	return (
		<div className="absolute inset-0 -z-10 overflow-hidden">
			{/* léger gradient global */}
			<div
				className="absolute inset-0"
				style={{
					background:
						"linear-gradient(180deg, rgba(59,130,246,0.06) 0%, rgba(255,255,255,0) 45%)",
				}}
			/>

			{/* bande lumineuse gauche */}
			<div
				className="absolute -top-40 -left-40 h-[600px] w-[900px] blur-[140px] animation-pulse-slow"
				style={{
					background:
						"linear-gradient(90deg, rgba(59,130,246,0.28) 0%, rgba(59,130,246,0) 70%)",
					animationDelay: "0s",
				}}
			/>

			{/* bande lumineuse droite */}
			<div
				className="absolute top-[20%] -right-40 h-[600px] w-[900px] blur-[160px] animation-pulse-slow"
				style={{
					background:
						"linear-gradient(270deg, rgba(59,130,246,0.25) 0%, rgba(59,130,246,0) 70%)",
					animationDelay: "-2s", // Décalé pour un effet asynchrone
				}}
			/>

			{/* légère lumière au centre */}
			<div
				className="absolute top-[35%] left-1/2 -translate-x-1/2 h-[400px] w-[1000px] blur-[180px] animation-pulse-slow"
				style={{
					background:
						"linear-gradient(90deg, rgba(59,130,246,0.18) 0%, rgba(59,130,246,0) 60%, rgba(59,130,246,0.18) 100%)",
					animationDelay: "-5s", // Décalé
				}}
			/>
		</div>
	);
};
