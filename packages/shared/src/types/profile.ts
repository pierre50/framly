export interface UserProfile {
	id: string;
	email?: string;
	firstName?: string;
	lastName?: string;
	phone?: string;
	avatarUrl?: string;
	role: "admin" | "user" | "guest";
	stripeCustomerId?: string;
	credits: number;
}
