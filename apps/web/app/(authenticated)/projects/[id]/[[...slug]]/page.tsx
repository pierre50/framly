import { redirect } from "next/navigation";

export default async function LegacyProjectPage({
	params,
}: {
	params: Promise<{ id: string; slug?: string[] }>;
}) {
	const { id, slug } = await params;
	const suffix = slug && slug.length > 0 ? `/${slug.join("/")}` : "";

	redirect(`/videos/${id}${suffix}`);
}
