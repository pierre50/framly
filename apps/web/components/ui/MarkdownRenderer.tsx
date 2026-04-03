import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface Props {
	content: string;
	className?: string;
}

export function MarkdownRenderer({ content, className }: Props) {
	return (
		<div
			className={cn(
				"markdown-content",
				"prose max-w-none dark:prose-invert",
				// Style spécifique pour les tableaux (bordures, padding)
				"prose-table:border prose-table:rounded-(--radius) prose-table:overflow-hidden",
				"prose-th:bg-muted/50 prose-th:p-2 prose-th:text-left prose-th:font-bold",
				"prose-td:p-2 prose-td:border-t prose-td:border-slate-100",
				className,
			)}
		>
			<ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
		</div>
	);
}
