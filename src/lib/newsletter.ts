export const confirmation =
	"You'll be sent an email to confirm your subscriptions to our newsletter";
export const signupError =
	'Something went wrong... Please double check that your email address is valid. And if so, yell at us on the Twitter and tell us our stuff is broken.';

export function validNewsletterEmail(email: string) {
	return email.length <= 320 && !/[\r\n]/.test(email) && /\S+@\S+\.\S+/.test(email);
}
