"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Typography } from "./Typography";

export interface TableColumn<TRow extends object = Record<string, unknown>> {
	key: string & keyof TRow;
	label: ReactNode;
	align?: "left" | "center" | "right";
	render?: (value: TRow[string & keyof TRow], row: TRow) => ReactNode;
}

interface TableProps<TRow extends object> {
	columns: TableColumn<TRow>[];
	data: TRow[];
	horizontalScroll?: boolean;
}

export function Table<TRow extends object>({ columns, data, horizontalScroll = true }: TableProps<TRow>) {
	return (
		<div className={horizontalScroll ? "overflow-x-auto -mx-6" : ""}>
			<table className="w-full border-collapse">
				<thead>
					<tr className="bg-slate-50 border-y border-slate-100">
						{columns.map((col, i) => (
							<th
								key={col.key}
								className={cn(
									"p-4 py-3",
									col.align === "left" || i === 0 ? "text-left pl-10" : "",
									col.align === "right" || i === columns.length - 1
										? "text-right pr-10"
										: "",
									col.align === "center" ? "text-center" : "",
								)}
							>
								<Typography color="muted">{col.label}</Typography>
							</th>
						))}
					</tr>
				</thead>
				<tbody className="divide-y divide-slate-100">
					{data.map((row, i) => (
						<tr
							key={i}
							className="group hover:bg-slate-50/30 transition-colors"
						>
							{columns.map((col) => (
								<td
									key={col.key}
									className={cn(
										"p-4",
										col.align === "left" ? "text-left pl-10" : "",
										col.align === "right" ? "text-right pr-10" : "",
										col.align === "center" ? "text-center" : "",
									)}
								>
									{col.render
										? col.render(row[col.key as keyof TRow] as TRow[string & keyof TRow], row)
										: (row[col.key as keyof TRow] as ReactNode) || "—"}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
