import { camel, defineConfig, type OutputOptions } from 'orval';

const output: OutputOptions = {
	client: 'fetch',
	formatter: 'oxfmt',
	urlEncodeParameters: true,
	override: {
		operationName: ({ operationId }) => camel(operationId?.replace(/2\.0$/, '')),
		useNamedParameters: true,
		enumGenerationType: 'union',
		fetch: { httpClientInjection: 'factory' }
	}
};

export default defineConfig({
	delivery: {
		input: './openapi/umbraco-delivery.json',
		output: { ...output, target: './src/lib/server/api/generated/delivery.ts' }
	},
	members: {
		input: {
			target: './openapi/umbraco-default.json',
			filters: {
				mode: 'include',
				operationIds: [
					'GetApiAccountAntiforgery',
					'PostApiAccountForgotPassword',
					'PostApiAccountImage',
					'PostApiAccountLogin',
					'PostApiAccountLogout',
					'GetApiAccountProfile',
					'PostApiAccountProfile',
					'PostApiAccountRegister',
					'PostApiAccountResetPassword',
					'GetApiAccountSession',
					'GetApiDirectoryFiltersSkills',
					'GetApiDirectorySearch',
					'GetApiDirectoryFeatured',
					'GetApiMembersByUsername',
					'PostApiNewsletterSignup'
				]
			}
		},
		output: { ...output, target: './src/lib/server/api/generated/members.ts' }
	}
});
