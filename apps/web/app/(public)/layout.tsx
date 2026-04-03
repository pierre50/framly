import { PublicLayout as PublicLayoutComponent } from "@/components/public/PublicLayout";

export default function PublicLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return <PublicLayoutComponent>{children}</PublicLayoutComponent>;
}
