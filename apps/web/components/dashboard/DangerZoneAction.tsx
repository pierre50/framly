"use client";

import { Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/AlertDialog";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Badge } from "../ui/Badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../ui/Card";
import { Typography } from "../ui/Typography";

interface DangerZoneActionProps {
	title: string;
	description: string;
	buttonText: string;
	dialogTitle: string;
	dialogDescription: string;
	confirmationValue: string;
	onConfirm: () => Promise<void>;
	isLoading?: boolean;
}

export function DangerZoneAction({
	title,
	description,
	buttonText,
	dialogTitle,
	dialogDescription,
	confirmationValue,
	onConfirm,
	isLoading = false,
}: DangerZoneActionProps) {
	const [inputValue, setInputValue] = useState("");
	const isError = inputValue.length > 0 && inputValue !== confirmationValue;

	const handleConfirm = async (e: React.MouseEvent) => {
		e.preventDefault();
		await onConfirm();
		setInputValue("");
	};

	return (
		<Card variant="error">
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent>
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<Button leftIcon={Trash2} variant="destructive">
							{buttonText}
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle asChild>
								<Typography variant="h3" color="error">
									{dialogTitle}
								</Typography>
							</AlertDialogTitle>

							<div className="space-y-4 pt-2">
								<Typography variant="p">{dialogDescription}</Typography>

								<Typography variant="div">
									Pour confirmer, veuillez saisir{" "}
									<Badge
										variant="outline"
										className="px-1.5 py-0.5 font-mono font-bold select-all"
									>
										{confirmationValue}
									</Badge>
								</Typography>

								<FormField
									id="confirm-value"
									label="Confirmation de sécurité"
									error={isError ? "Le texte ne correspond pas" : null}
								>
									<Input
										id="confirm-value"
										value={inputValue}
										onChange={(e) => setInputValue(e.target.value)}
										placeholder={confirmationValue}
										error={isError}
										autoComplete="off"
									/>
								</FormField>
							</div>
						</AlertDialogHeader>

						<AlertDialogFooter className="mt-4">
							<AlertDialogCancel onClick={() => setInputValue("")}>
								Annuler
							</AlertDialogCancel>
							<AlertDialogAction asChild>
								<Button
									variant="destructive"
									loading={isLoading}
									disabled={inputValue !== confirmationValue || isLoading}
									onClick={handleConfirm}
								>
									Confirmer la suppression
								</Button>
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</CardContent>
		</Card>
	);
}
