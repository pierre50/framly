"use client";

import * as pdfjs from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";
import { apiClient } from "@/lib/api-client";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const PdfGhost = () => (
	<div className="w-full aspect-[1/1.41] space-y-6 rounded-(--radius) bg-surface p-8 animate-pulse">
		<div className="flex justify-between items-start">
			<div className="h-12 w-12 bg-muted/50 rounded" />
			<div className="space-y-2">
				<div className="h-3 w-32 bg-muted/50 rounded" />
				<div className="h-3 w-24 bg-muted/50 rounded ml-auto" />
			</div>
		</div>
		<div className="space-y-4 pt-8">
			<div className="h-4 w-3/4 rounded bg-surface-2" />
			<div className="h-4 w-full rounded bg-surface-2" />
			<div className="h-4 w-5/6 rounded bg-surface-2" />
		</div>
	</div>
);

const PdfPage = ({
	pdf,
	pageNumber,
}: {
	pdf: pdfjs.PDFDocumentProxy;
	pageNumber: number;
}) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const renderTaskRef = useRef<pdfjs.RenderTask | null>(null);
	const [rendered, setRendered] = useState(false);

	useEffect(() => {
		if (!pdf || !canvasRef.current) return;

		let cancelled = false;

		const renderPage = async () => {
			try {
				if (renderTaskRef.current) {
					renderTaskRef.current.cancel();
					renderTaskRef.current = null;
				}

				const page = await pdf.getPage(pageNumber);
				if (cancelled) return;

				const viewport = page.getViewport({ scale: 1.5 });
				const canvas = canvasRef.current;
				if (!canvas || cancelled) return;

				const context = canvas.getContext("2d");
				if (!context) return;

				canvas.height = viewport.height;
				canvas.width = viewport.width;

				const renderTask = page.render({
					canvasContext: context,
					viewport,
					canvas,
				});
				renderTaskRef.current = renderTask;

				await renderTask.promise;

				if (!cancelled) setRendered(true);
			} catch (err: unknown) {
				if (
					(err as { name?: string })?.name !== "RenderingCancelledException"
				) {
					console.error("Erreur rendu page:", err);
				}
			}
		};

		renderPage();

		return () => {
			cancelled = true;
			if (renderTaskRef.current) {
				renderTaskRef.current.cancel();
				renderTaskRef.current = null;
			}
		};
	}, [pdf, pageNumber]);

	return (
		<div className="relative w-full max-w-[800px] overflow-hidden rounded-(--radius) border border-border bg-surface shadow-md">
			{!rendered && <PdfGhost />}
			<canvas
				ref={canvasRef}
				className={`max-w-full h-auto block transition-opacity duration-500 ${
					rendered ? "opacity-100" : "opacity-0 absolute inset-0"
				}`}
			/>
		</div>
	);
};

export const PdfPreview = ({
	url,
	className,
	maxPages,
}: {
	url: string;
	className?: string;
	maxPages?: number;
}) => {
	const [pdf, setPdf] = useState<pdfjs.PDFDocumentProxy | null>(null);
	const [numPages, setNumPages] = useState(0);
	const [loading, setLoading] = useState(true);
	const pagesToRender = maxPages ? Math.min(numPages, maxPages) : numPages;

	useEffect(() => {
		const loadPdf = async () => {
			try {
				setLoading(true);
				const blob = await apiClient.get(url);
				const arrayBuffer = await (blob as Blob).arrayBuffer();
				const loadedPdf = await pdfjs.getDocument({ data: arrayBuffer })
					.promise;
				setPdf(loadedPdf);
				setNumPages(loadedPdf.numPages);
			} catch (err) {
				console.error("Erreur chargement PDF:", err);
			} finally {
				setLoading(false);
			}
		};

		loadPdf();
	}, [url]);

	return (
		<div className={`flex flex-col items-center gap-4 ${className || ""}`}>
			{loading ? (
				<div className="w-full max-w-[800px]">
					<PdfGhost />
				</div>
			) : (
				pdf &&
				Array.from({ length: pagesToRender }, (_, i) => (
					<PdfPage key={i + 1} pdf={pdf} pageNumber={i + 1} />
				))
			)}
		</div>
	);
};
