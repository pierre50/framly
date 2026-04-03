export const LogoIcon = ({
	size = 32,
	color = "hsl(var(--primary, 221 83% 53%))",
	title = "Framly",
}) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 512 512"
		role="img"
		aria-labelledby="logoTitle"
		xmlns="http://www.w3.org/2000/svg"
	>
		<title id="logoTitle">{title}</title>

		<rect width="512" height="512" rx="96" fill={color} />

		<path
			d="M170 128H270C350 128 392 170 392 256C392 342 350 384 270 384H170V128Z"
			fill="white"
		/>
		<circle cx="270" cy="256" r="50" fill={color} />
	</svg>
);
