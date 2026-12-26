export const fields = {
	login: ['Username', 'Password'],
	register: ['FirstName', 'LastName', 'Email', 'Username', 'Password', 'ChallengeQuestion'],
	forgottenPassword: ['Email'],
	resetPassword: ['Password', 'ConfirmPassword']
} as const;

export type AccountKind = keyof typeof fields;
export type Field = (typeof fields)[AccountKind][number];

export const labels = {
	FirstName: 'First Name',
	LastName: 'Last Name',
	Email: 'Email',
	Username: 'Username',
	Password: 'Password',
	ConfirmPassword: 'Confirm Password',
	ChallengeQuestion: 'Null Check'
};

const passwordPattern = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[#?!@$%^&*-]).{8,}$/;

export function fieldError(kind: AccountKind, name: Field, value: string, password?: string) {
	if (!value) {
		const label = kind === 'login' && name === 'Username' ? 'User name' : labels[name];
		return `The ${label} field is required.`;
	}

	if (kind === 'login') {
		if (name === 'Password' && value.length > 256) {
			return 'The field Password must be a string with a maximum length of 256.';
		}
		return;
	}

	if (name === 'Username' && !/^[a-zA-Z0-9]+$/.test(value)) {
		return 'Only alpha numeric characters allowed.';
	}
	if (name === 'Password' && !passwordPattern.test(value)) {
		return 'You know the drill.. Password must contain at least one upper and lowercase letter, a numeric digit, a special character, and be at least 8 characters long.';
	}
	if (name === 'ConfirmPassword' && value !== password) {
		return 'Passwords do not match.';
	}
	if (name === 'ChallengeQuestion' && value !== 'SGF' && value !== 'sgf') {
		return 'Better luck next time.';
	}
}
