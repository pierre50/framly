import type { MediaRuleParams } from "./shared";
import { buildCameraRuleSection } from "./camera";
import { buildCharacterRuleSections } from "./character/tokenRules";
import { buildVlogFormatSection } from "./format/vlog";
import { buildWhatIfFormatSection } from "./format/whatIf";
import { buildTemplateRuleSection } from "./template/rules";

export function buildMediaPromptRuleBlock(params: MediaRuleParams): string {
	const sections = [
		buildVlogFormatSection(params.mode, params.briefAnalysis),
		buildWhatIfFormatSection(params.mode, params),
		buildCameraRuleSection(params.mode, params.briefAnalysis),
		buildTemplateRuleSection(params.template, params.mode),
		...buildCharacterRuleSections(params.mode),
	].filter((section): section is NonNullable<typeof section> =>
		Boolean(section && section.rules.length > 0),
	);

	if (sections.length === 0) return "";

	return sections
		.map(
			(section) =>
				`${section.title}:\n${section.rules.map((rule) => `- ${rule}`).join("\n")}`,
		)
		.join("\n\n");
}
