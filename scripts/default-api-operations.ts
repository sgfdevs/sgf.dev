export const defaultApiOperations = [
	['get', '/api/account/antiforgery', 'GetApiAccountAntiforgery'],
	['post', '/api/account/forgot-password', 'PostApiAccountForgotPassword'],
	['post', '/api/account/image', 'PostApiAccountImage'],
	['post', '/api/account/login', 'PostApiAccountLogin'],
	['post', '/api/account/logout', 'PostApiAccountLogout'],
	['get', '/api/account/profile', 'GetApiAccountProfile'],
	['post', '/api/account/profile', 'PostApiAccountProfile'],
	['post', '/api/account/register', 'PostApiAccountRegister'],
	['post', '/api/account/reset-password', 'PostApiAccountResetPassword'],
	['get', '/api/account/session', 'GetApiAccountSession'],
	['get', '/api/directory/filters/skills', 'GetApiDirectoryFiltersSkills'],
	['get', '/api/directory/search', 'GetApiDirectorySearch'],
	['get', '/api/directory/featured', 'GetApiDirectoryFeatured'],
	['get', '/api/members/{username}', 'GetApiMembersByUsername'],
	['post', '/api/newsletter/signup', 'PostApiNewsletterSignup'],
	['post', '/api/redirects/resolve', 'PostApiRedirectsResolve']
] as const;
