import { registerHooks } from 'node:module';

export function registerCmsEnv(cmsUrl: string) {
	return registerHooks({
		resolve(specifier, context, next) {
			if (specifier === '$app/env/private') {
				return {
					shortCircuit: true,
					url: `data:text/javascript,export const CMS_URL=${JSON.stringify(cmsUrl)}`
				};
			}
			return next(specifier, context);
		}
	});
}
