import { useRef } from "react";
import { useReactToPrint } from "react-to-print";

const tailwind = `
/* --- Espacement (Space Between) --- */
.space-y-1 > :not(:first-child) { margin-top: 4px; }
.space-y-2 > :not(:first-child) { margin-top: 8px; }
.space-y-3 > :not(:first-child) { margin-top: 12px; }
.space-y-4 > :not(:first-child) { margin-top: 16px; }
.space-y-6 > :not(:first-child) { margin-top: 24px; }
.space-y-8 > :not(:first-child) { margin-top: 32px; }

.space-x-1 > :not(:first-child) { margin-left: 4px; }
.space-x-2 > :not(:first-child) { margin-left: 8px; }
.space-x-3 > :not(:first-child) { margin-left: 12px; }
.space-x-4 > :not(:first-child) { margin-left: 16px; }

/* --- Marges (Margins) --- */
.mt-0 { margin-top: 0; }
.mt-1 { margin-top: 4px; }
.mt-2 { margin-top: 8px; }
.mt-4 { margin-top: 16px; }
.mt-6 { margin-top: 24px; }

.mb-0 { margin-bottom: 0; }
.mb-1 { margin-bottom: 4px; }
.mb-2 { margin-bottom: 8px; }
.mb-4 { margin-bottom: 16px; }
.mb-6 { margin-bottom: 24px; }

.mx-auto { margin-left: auto; margin-right: auto; }
.my-0 { margin-top: 0; margin-bottom: 0; }

/* --- Rembourrage (Paddings) --- */
.p-0 { padding: 0; }
.p-1 { padding: 4px; }
.p-2 { padding: 8px; }
.p-4 { padding: 16px; }

.py-1 { padding-top: 4px; padding-bottom: 4px; }
.py-2 { padding-top: 8px; padding-bottom: 8px; }
.py-4 { padding-top: 16px; padding-bottom: 16px; }

.px-1 { padding-left: 4px; padding-right: 4px; }
.px-2 { padding-left: 8px; padding-right: 8px; }
.px-4 { padding-left: 16px; padding-right: 16px; }

`;
const pageStyle = `
  @page {
    size: A4;
    margin: 12mm 15mm;
  }

  @media print {
    html, body { 
      margin: 0; 
      padding: 0;
      background: white !important;
    }

    /* Force le texte en noir */
    * {
      margin: 0;
      padding: 0;
      box-shadow: none !important;
    }

    /* Sauf les liens */
    a {
      color: #0066cc !important;
    }

    /* Les títles peuvent rester bold mais noir */
    h1, h2, h3, h4, h5, h6 {
      color: #000 !important;
      padding-bottom: 10px;
      font-weight: bold !important;
    }

    .text-white{
      color: black;
    }

    /* Texte muted -> gris clair (pas trop pâle) */
    .text-muted-foreground,
    .text-muted-dark,
    [class*="muted"],
    .text-slate-500,
    .text-gray-500 {
      color: #555 !important;
    }

    /* Success -> Vert foncé */
    .text-success,
    .text-green-600,
    .text-emerald-600,
    [class*="success"] {
      color: #166534 !important; /* tailwind green-800 */
    }

    /* Destructive/Error -> Rouge foncé */
    .text-destructive,
    .text-red-600,
    .text-error,
    [class*="destructive"] {
      color: #991b1b !important; /* tailwind red-800 */
    }

    /* Warning -> Orange/Ambre sombre (le jaune pur est illisible à l'impression) */
    .text-warning,
    .text-amber-600,
    .text-yellow-600,
    [class*="warning"] {
      color: #92400e !important; /* tailwind amber-800 */
    }

    /* Accent color (primary) -> bleu foncé */
    .text-primary,
    [class*="primary"] {
      color: #0066cc !important;
    }

    /* Supprime les couleurs de fond inutiles */
    .bg-primary,
    .bg-secondary,
    .bg-slate-50,
    .bg-slate-100 {
      background: white !important;
    }

    .print-only {
      display: block !important;
    }

    .no-print { 
      display: none !important; 
    }

    ${tailwind}

    /* Reste du CSS... */
    .ds-podium,
    .ds-card {
      box-shadow: none !important;
      border: none !important;
      background: white !important;
      border-bottom: 1px solid #f0f0f0 !important;
      padding: 20px 0 !important;
      margin: 0 !important;
    }

    .ds-callout {
      border: none !important;
      background: white !important;
      padding: 4mm 0 !important;
      margin: 4mm 0 !important;
      border-bottom: 1px solid #f5f5f5 !important;
    }

    .ds-print-footer,
    .ds-print-header {
      padding: 20px 0 !important;
      margin: 0 !important;
    }

    .ds-badge {
      padding: 2px 10px;
    }

    table {
      font-size: 10px !important;
    }

    thead th,
    tbody td {
      padding: 3mm 2mm !important;
    }

    p {
      line-height: 1.3 !important;
    }

    .page-break-inside-avoid {
      break-inside: avoid !important;
    }

    * { 
      -webkit-print-color-adjust: exact !important; 
      print-color-adjust: exact !important; 
    }
  }
`;

export const usePrint = (title: string) => {
	const printRef = useRef<HTMLDivElement>(null);

	const handlePrint = useReactToPrint({
		contentRef: printRef,
		documentTitle: title,
		pageStyle,
	});

	const debugHTML = () => {
		if (!printRef.current) return;

		const debugStyle = pageStyle
			.replace("@media print {", "")
			.replace(/}(\s*)$/, "");

		const parentStyles = Array.from(document.styleSheets)
			.map((sheet) => {
				try {
					return Array.from(sheet.cssRules)
						.map((rule) => rule.cssText)
						.join("\n");
				} catch {
					return "";
				}
			})
			.join("\n");

		const win = window.open("", "_blank");
		if (!win) return;

		win.document.write(`
    <html>
      <head>
        <title>Debug Print - ${title}</title>
        <style>
          ${parentStyles}
          ${debugStyle}
          body {
            background: #525659;
            display: flex;
            justify-content: center;
            padding: 20px;
          }
          .print-container {
            background: white;
            width: 210mm;
            min-height: 297mm;
            padding: 12mm 15mm;
            box-shadow: 0 0 10px rgba(0,0,0,0.5);
          }
        </style>
      </head>
      <body>
        <div class="print-container">
          ${printRef.current.innerHTML}
        </div>
      </body>
    </html>
  `);
		win.document.close();
	};

	return { printRef, handlePrint, debugHTML };
};
