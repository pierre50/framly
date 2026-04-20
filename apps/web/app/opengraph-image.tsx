import { ImageResponse } from "next/og";

export const alt = "Framly";
export const size = {
	width: 1200,
	height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
	return new ImageResponse(
		(
			<div
				style={{
					height: "100%",
					width: "100%",
					display: "flex",
					position: "relative",
					background:
						"radial-gradient(circle at 18% 22%, rgba(255, 0, 122, 0.22), transparent 28%), radial-gradient(circle at 82% 16%, rgba(41, 245, 255, 0.16), transparent 24%), linear-gradient(180deg, #10131d 0%, #090c14 100%)",
					color: "#f5f7fb",
					fontFamily: "sans-serif",
					padding: "64px 72px",
					flexDirection: "column",
					justifyContent: "space-between",
				}}
			>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						gap: 18,
						fontSize: 28,
						fontWeight: 700,
						letterSpacing: "-0.03em",
					}}
				>
					<div
						style={{
							width: 18,
							height: 18,
							borderRadius: 999,
							background: "#ff3f95",
							boxShadow: "0 0 0 10px rgba(255, 63, 149, 0.12)",
						}}
					/>
					<div>Framly</div>
				</div>

				<div style={{ display: "flex", flexDirection: "column", gap: 26, maxWidth: 820 }}>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 16,
							fontSize: 20,
							textTransform: "uppercase",
							letterSpacing: "0.22em",
							opacity: 0.7,
						}}
					>
						<div>Creator video studio</div>
						<div style={{ opacity: 0.4 }}>|</div>
						<div style={{ color: "#53f0ff" }}>Reels, Shorts, TikTok</div>
					</div>

					<div
						style={{
							fontSize: 78,
							lineHeight: 0.95,
							fontWeight: 800,
							letterSpacing: "-0.05em",
							maxWidth: 900,
						}}
					>
						Des vidéos qui ressemblent à de vraies sorties de créateurs.
					</div>

					<div
						style={{
							fontSize: 28,
							lineHeight: 1.35,
							opacity: 0.8,
							maxWidth: 860,
						}}
					>
						Transformez une idée en reel, short ou TikTok avec une direction visuelle nette, une structure lisible et un rendu prêt à publier.
					</div>
				</div>

				<div style={{ display: "flex", gap: 18 }}>
					{["1 prompt", "3-7 scènes", "MP4 final"].map((item) => (
						<div
							key={item}
							style={{
								display: "flex",
								padding: "14px 18px",
								borderRadius: 22,
								border: "1px solid rgba(255,255,255,0.12)",
								background: "rgba(255,255,255,0.05)",
								fontSize: 22,
								opacity: 0.9,
							}}
						>
							{item}
						</div>
					))}
				</div>
			</div>
		),
		size,
	);
}
