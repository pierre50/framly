"use client";

import type { ProjectListItem } from "@framly/shared";
import { getWebCopy } from "@framly/shared";
import {
	createContext,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "./LanguageContext";
import { useUser } from "./UserContext";

interface ProjectsContextType {
	projects: ProjectListItem[];
	activeProjects: ProjectListItem[];
	archivedProjects: ProjectListItem[];
	favoriteProjects: ProjectListItem[];
	setProjects: Dispatch<SetStateAction<ProjectListItem[]>>;
	loading: boolean;
	refreshProjects: () => Promise<void>;
	deleteProject: (id: string) => Promise<void>;
	toggleArchive: (id: string, isArchived: boolean) => Promise<void>;
	toggleFavorite: (id: string, isFavorite: boolean) => Promise<void>;
}

export const fallbackProjectsContext: ProjectsContextType = {
	projects: [],
	activeProjects: [],
	archivedProjects: [],
	favoriteProjects: [],
	setProjects: () => {},
	loading: false,
	refreshProjects: async () => {},
	deleteProject: async () => {},
	toggleArchive: async () => {},
	toggleFavorite: async () => {},
};

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

export function ProjectsProvider({ children }: { children: ReactNode }) {
	const [projects, setProjects] = useState<ProjectListItem[]>([]);
	const [loading, setLoading] = useState(false);
	const { profile } = useUser();
	const { language } = useLanguage();
	const copy = getWebCopy(language);

	const deleteProject = useCallback(async (id: string) => {
		try {
			await apiClient.delete(`/projects/${id}`);
			setProjects((prev) => prev.filter((p) => p.id !== id));
			toast.success(copy.app.context.videos.deleteSuccess);
		} catch {
			toast.error(copy.app.context.videos.deleteError);
		}
	}, [copy.app.context.videos.deleteError, copy.app.context.videos.deleteSuccess]);

	const refreshProjects = useCallback(async () => {
		setLoading(true);
		try {
			const res = await apiClient.get("/projects");
			setProjects(res.data || []);
		} catch (err) {
			console.error("Erreur lors du fetch des projets", err);
		} finally {
			setLoading(false);
		}
	}, []);

	const activeProjects = useMemo(
		() =>
			projects.filter(
				(p) => !p.isArchived && p.status !== "done" && p.status !== "error",
			),
		[projects],
	);

	const archivedProjects = useMemo(
		() => projects.filter((p) => p.isArchived),
		[projects],
	);

	const favoriteProjects = useMemo(
		() => projects.filter((p) => p.isFavorite && !p.isArchived),
		[projects],
	);

	const toggleArchive = useCallback(
		async (id: string, isArchived: boolean) => {
			const previous = projects.find((p) => p.id === id) ?? null;
			const archivedAt = isArchived ? new Date().toISOString() : null;
			setProjects((prev) =>
				prev.map((p) =>
					p.id === id
						? {
								...p,
								isArchived,
								archivedAt,
								updatedAt: new Date().toISOString(),
							}
						: p,
				),
			);

			try {
				await apiClient.patch(`/projects/${id}/archive`, { isArchived });
			} catch (error) {
				setProjects((prev) =>
					prev.map((p) =>
						p.id === id
							? {
									...p,
									isArchived: !isArchived,
									archivedAt: previous?.archivedAt ?? null,
								}
							: p,
					),
				);
				toast.error(
					isArchived
						? copy.app.context.videos.archiveError
						: copy.app.context.videos.restoreError,
				);
				throw error;
			}
		},
		[
			copy.app.context.videos.archiveError,
			copy.app.context.videos.restoreError,
			projects,
		],
	);

	const toggleFavorite = useCallback(
		async (id: string, isFavorite: boolean) => {
			setProjects((prev) =>
				prev.map((p) =>
					p.id === id
						? {
								...p,
								isFavorite,
								updatedAt: new Date().toISOString(),
							}
						: p,
				),
			);

			try {
				await apiClient.patch(`/projects/${id}/favorite`, { isFavorite });
			} catch (error) {
				setProjects((prev) =>
					prev.map((p) =>
						p.id === id ? { ...p, isFavorite: !isFavorite } : p,
					),
				);
				toast.error(copy.app.context.videos.favoriteUpdateError);
				throw error;
			}
		},
		[copy.app.context.videos.favoriteUpdateError],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: re-fetch when user changes
	useEffect(() => {
		refreshProjects();
	}, [profile?.id]);

	return (
		<ProjectsContext.Provider
			value={{
				projects,
				activeProjects,
				archivedProjects,
				favoriteProjects,
				setProjects,
				loading,
				refreshProjects,
				deleteProject,
				toggleArchive,
				toggleFavorite,
			}}
		>
			{children}
		</ProjectsContext.Provider>
	);
}

export function useProjects() {
	const context = useContext(ProjectsContext);
	if (!context) {
		return fallbackProjectsContext;
	}
	return context;
}
