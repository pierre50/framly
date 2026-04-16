import type { Project } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import {
	failOpenProjectJobs,
	listOpenProjectJobs,
	type PersistedProjectJobPhase,
} from "../jobs/projectJobStore";
import {
	getProjectQueueState,
	removeQueuedProjectJobs,
} from "../jobs/projectQueue";
import {
	buildInterruptedGenerationState,
	inferGenerationPhase,
} from "./generationCancellation";

const ORPHAN_JOB_GRACE_MS = 45_000;
const QUEUED_JOB_GRACE_MS = 5 * 60_000;
const ORPHAN_JOB_MESSAGE =
	"Le worker a perdu ce job. Relance la generation pour reprendre.";

function getJobReferenceTime(
	job: Awaited<ReturnType<typeof listOpenProjectJobs>>[number],
): number {
	return new Date(
		job.last_heartbeat_at ?? job.started_at ?? job.updated_at ?? job.created_at,
	).getTime();
}

export async function recoverOrphanedGeneration(
	fastify: FastifyInstance,
	project: Project,
): Promise<boolean> {
	const phase = inferGenerationPhase(project.status, project.scenes);
	if (!phase) return false;

	const queueState = await getProjectQueueState(project.id);
	if (queueState.hasActiveJob) {
		return false;
	}

	const openJobs = await listOpenProjectJobs(fastify, project.id);
	const phaseJobs = openJobs.filter((job) => job.phase === phase);
	const freshestTimestamp =
		phaseJobs.length > 0
			? Math.max(...phaseJobs.map((job) => getJobReferenceTime(job)))
			: new Date(project.updatedAt).getTime();

	if (Date.now() - freshestTimestamp < ORPHAN_JOB_GRACE_MS) {
		return false;
	}

	if (
		queueState.hasQueuedJob &&
		Date.now() - freshestTimestamp < QUEUED_JOB_GRACE_MS
	) {
		return false;
	}

	if (queueState.hasQueuedJob) {
		await removeQueuedProjectJobs(project.id);
	}

	if (phaseJobs.length > 0) {
		await failOpenProjectJobs(
			fastify,
			project.id,
			ORPHAN_JOB_MESSAGE,
			phase as PersistedProjectJobPhase,
		);
	}

	const nextState = buildInterruptedGenerationState(
		phase,
		project.scenes,
		ORPHAN_JOB_MESSAGE,
	);

	await fastify.supabase
		.from("projects")
		.update({
			status: nextState.status,
			error_message: nextState.errorMessage,
			scenes: nextState.scenes,
		})
		.eq("id", project.id);

	return true;
}
