/** @type {import('next').NextConfig} */
const nextConfig = {
	devIndicators: false,
	reactStrictMode: false,
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "lh3.googleusercontent.com",
			},
		],
	},
	async redirects() {
		return [
			{
				source: "/:path*",
				has: [{ type: "host", value: "framly.fr" }],
				destination: "https://www.framly.fr/:path*",
				permanent: true,
			},
		];
	},
};

export default nextConfig;
