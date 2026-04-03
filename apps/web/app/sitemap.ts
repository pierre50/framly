import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
	const baseUrl = "https://www.framly.fr";
	const lastModified = new Date();

	return [
		{ url: baseUrl, lastModified, priority: 1, changeFrequency: "monthly" },
		{
			url: `${baseUrl}/faq`,
			lastModified,
			priority: 0.8,
			changeFrequency: "weekly",
		},
		{
			url: `${baseUrl}/pricing`,
			lastModified,
			priority: 0.5,
			changeFrequency: "monthly",
		},
		{
			url: `${baseUrl}/contact`,
			lastModified,
			priority: 0.5,
			changeFrequency: "monthly",
		},
		{ url: `${baseUrl}/mentions`, lastModified, priority: 0.1 },
		{ url: `${baseUrl}/privacy`, lastModified, priority: 0.1 },
		{ url: `${baseUrl}/terms`, lastModified, priority: 0.1 },
	];
}
