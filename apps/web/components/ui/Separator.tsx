"use client";

import * as SeparatorPrimitive from "@radix-ui/react-separator";
import * as React from "react";

import { cn } from "@/lib/utils";

const Separator = React.forwardRef<
	React.ElementRef<typeof SeparatorPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root> & {
		children?: React.ReactNode;
	}
>(
	(
		{
			className,
			orientation = "horizontal",
			decorative = true,
			children,
			...props
		},
		ref,
	) => {
		// Si on a du texte et qu'on est en horizontal, on change le rendu
		if (children && orientation === "horizontal") {
			return (
				<div className={cn("relative flex items-center w-full", className)}>
					<SeparatorPrimitive.Root
						ref={ref}
						decorative={decorative}
						orientation="horizontal"
						className="flex-grow bg-border h-[1px]"
						{...props}
					/>
					<span className="flex-shrink mx-3 text-[10px] font-bold uppercase text-muted-foreground tracking-widest select-none">
						{children}
					</span>
					<SeparatorPrimitive.Root
						decorative={decorative}
						orientation="horizontal"
						className="flex-grow bg-border h-[1px]"
						{...props}
					/>
				</div>
			);
		}

		// Rendu standard Radix si pas de texte ou orientation verticale
		return (
			<SeparatorPrimitive.Root
				ref={ref}
				decorative={decorative}
				orientation={orientation}
				className={cn(
					"shrink-0 bg-border",
					orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
					className,
				)}
				{...props}
			/>
		);
	},
);
Separator.displayName = "Separator";

export { Separator };
