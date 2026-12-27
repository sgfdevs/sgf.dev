import { camel, defineConfig, type OutputOptions } from 'orval';
import { defaultApiOperations } from './scripts/default-api-operations.ts';

function clientOutput(name: string): OutputOptions {
	const path = `./src/lib/server/api/generated/${name}`;

	return {
		client: 'fetch',
		target: `${path}.ts`,
		schemas: { type: 'zod', mode: 'single', path: `${path}.schemas.ts` },
		formatter: 'oxfmt',
		urlEncodeParameters: true,
		override: {
			operationName: ({ operationId }) => camel(operationId?.replace(/2\.0$/, '')),
			useNamedParameters: true,
			enumGenerationType: 'union',
			fetch: { httpClientInjection: 'factory', runtimeValidation: true },
			formatType: { uuid: { type: 'string', zod: { codec: 'zod.guid()' } } },
			zod: {
				version: 4,
				generateReusableSchemas: true,
				dateTimeOptions: { local: true, offset: true }
			}
		}
	};
}

export default defineConfig({
	delivery: {
		input: './openapi/umbraco-delivery.json',
		output: clientOutput('delivery')
	},
	members: {
		input: {
			target: './openapi/umbraco-default.json',
			filters: {
				mode: 'include',
				operationIds: defaultApiOperations.map(([, , operationId]) => operationId)
			}
		},
		output: clientOutput('members')
	}
});
