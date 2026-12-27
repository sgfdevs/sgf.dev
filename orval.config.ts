import { camel, defineConfig, type OutputOptions } from 'orval';
import { defaultApiOperations } from './scripts/default-api-operations.ts';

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
				operationIds: defaultApiOperations.map(([, , operationId]) => operationId)
			}
		},
		output: { ...output, target: './src/lib/server/api/generated/members.ts' }
	}
});
