import { normalizeVideoVisualStyle, type VideoVisualStyle } from "@framly/shared";
import type { MediaPromptMode, MediaRuleSection } from "../shared";
import { buildAbsurdStyleSection } from "./absurd";
import { buildAnalogHorrorStyleSection } from "./analogHorror";
import { buildArchiveVhsStyleSection } from "./archiveVhs";
import { buildAtmosphericStyleSection } from "./atmospheric";
import { buildDisposableFilmStyleSection } from "./disposableFilm";
import { buildEditorialStyleSection } from "./editorial";
import { buildHistoricalStyleSection } from "./historical";
import { buildScienceStyleSection } from "./science";
import { buildStreetInterviewStyleSection } from "./streetInterview";

export function buildVisualStyleRuleSection(
	visualStyle: VideoVisualStyle,
	mode: MediaPromptMode,
): MediaRuleSection | null {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	switch (normalizedStyle) {
		case "street_interview":
			return buildStreetInterviewStyleSection(mode);
		case "historical":
			return buildHistoricalStyleSection(mode);
		case "science":
			return buildScienceStyleSection(mode);
		case "absurd":
			return buildAbsurdStyleSection(mode);
		case "analog_horror":
			return buildAnalogHorrorStyleSection(mode);
		case "archive_vhs":
			return buildArchiveVhsStyleSection(mode);
		case "disposable_film":
			return buildDisposableFilmStyleSection(mode);
		case "editorial":
			return buildEditorialStyleSection(mode);
		default:
			return buildAtmosphericStyleSection(visualStyle, mode);
	}
}

