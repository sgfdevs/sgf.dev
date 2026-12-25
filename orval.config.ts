import { camel, defineConfig } from 'orval';

export default defineConfig({
	delivery: {
		input: './openapi/umbraco-delivery.json',
		output: {
			target: './src/lib/server/api/generated/delivery.ts',
			client: 'fetch',
			formatter: 'oxfmt',
			urlEncodeParameters: true,
			override: {
				operationName: ({ operationId }) => camel(operationId?.replace(/2\.0$/, '')),
				useNamedParameters: true,
				enumGenerationType: 'union',
				fetch: { httpClientInjection: 'factory' }
			}
		}
	}
});
