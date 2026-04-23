import { redirect } from "next/navigation";

export default async function ProjectAiRedirectPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	redirect(`/projects/${id}/journal`);
}
