import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface FormFieldProps {
	label?: string;
	error?: string | null;
	children: React.ReactNode;
	className?: string;
	helper?: string;
	id: string;
	action?: React.ReactNode;
}

export function FormField({
	label,
	error,
	children,
	className,
	helper,
	id,
	action,
}: FormFieldProps) {
	return (
		<div className={cn("space-y-2 w-full", className)}>
			{(label || action) && (
				<div className="flex justify-between items-center">
					{label && (
						<label htmlFor={id}>
							<Typography variant="p" bold color={error ? "error" : "default"}>
								{label}
							</Typography>
						</label>
					)}
					{action}
				</div>
			)}

			<div className="relative">{children}</div>

			{helper && !error && (
				<Typography variant="sm" color="muted">
					{helper}
				</Typography>
			)}

			{error && (
				<Typography variant="sm" color="error">
					{error}
				</Typography>
			)}
		</div>
	);
}
