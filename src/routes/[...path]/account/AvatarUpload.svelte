<script lang="ts">
	import { getAbortSignal } from 'svelte';
	import type { ActualFileObject, ProcessServerConfigFunction } from 'filepond';

	let {
		requestToken,
		sessionExpired
	}: {
		requestToken: string;
		sessionExpired: () => void;
	} = $props();

	async function upload(file: ActualFileObject, signal: AbortSignal) {
		const body = new FormData();
		body.append('image', file, file.name);

		const response = await fetch('/api/profile/image-process', {
			method: 'POST',
			headers: { RequestVerificationToken: requestToken },
			body,
			signal,
			redirect: 'error'
		});

		if (!response.ok) {
			if (!signal.aborted && (response.status === 401 || response.status === 403)) {
				sessionExpired();
			}
			return;
		}

		const data: unknown = await response.json();
		if (!data || typeof data !== 'object' || !('imageToken' in data)) {
			return;
		}

		if (typeof data.imageToken === 'string' && data.imageToken.trim()) {
			return data.imageToken;
		}
	}

	function createProcessor(attachment: AbortSignal): ProcessServerConfigFunction {
		return (_name, file, _metadata, load, error, _progress, abort) => {
			if (attachment.aborted) {
				abort();
				return;
			}

			const controller = new AbortController();
			const signal = AbortSignal.any([attachment, controller.signal]);
			upload(file, signal)
				.catch(() => undefined)
				.then((reference) => {
					if (signal.aborted) {
						return;
					}

					if (reference) {
						load(reference);
					} else {
						error('Error during upload');
					}
				});

			return {
				abort() {
					controller.abort();
					abort();
				}
			};
		};
	}

	function omitUnprocessedFile({ formData }: FormDataEvent) {
		if (formData.get('ImageToken') instanceof File) {
			formData.delete('ImageToken');
		}
	}

	function attachPond(input: HTMLInputElement) {
		const signal = getAbortSignal();
		Promise.all([
			import('filepond'),
			import('filepond-plugin-file-validate-type'),
			import('filepond-plugin-image-exif-orientation'),
			import('filepond-plugin-image-preview'),
			import('filepond-plugin-image-crop'),
			import('filepond-plugin-image-transform'),
			import('filepond/dist/filepond.css'),
			import('filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css')
		]).then(([FilePond, validate, exif, preview, crop, transform]) => {
			if (signal.aborted) {
				return;
			}

			FilePond.registerPlugin(
				validate.default,
				exif.default,
				preview.default,
				crop.default,
				transform.default
			);

			input.form?.addEventListener('formdata', omitUnprocessedFile, { signal });
			const pond = FilePond.create(input, {
				name: 'ImageToken',
				labelIdle: 'Drag & Drop your picture or <span class="filepond--label-action">Browse</span>',
				imagePreviewHeight: 300,
				imageCropAspectRatio: '1:1',
				stylePanelLayout: 'compact',
				styleLoadIndicatorPosition: 'center bottom',
				styleProgressIndicatorPosition: 'right bottom',
				styleButtonRemoveItemPosition: 'center bottom',
				styleButtonProcessItemPosition: 'right bottom',
				dropOnPage: true,
				dropValidation: true,
				beforeDropFile: (file) => typeof file !== 'string',
				allowPaste: false,
				server: { process: createProcessor(signal), revert: null },
				credits: false
			});

			function pasteFile(event: ClipboardEvent) {
				const file = event.clipboardData?.files[0];
				if (!file || document.activeElement?.closest('input, textarea, [contenteditable]')) {
					return;
				}

				pond.addFile(file).catch(() => undefined);
			}

			document.addEventListener('paste', pasteFile, { signal });
			signal.addEventListener('abort', () => pond.destroy());
		});
	}
</script>

<div class="avatar-upload [&_.filepond--root:has(.filepond--browser:focus)]:field-outline">
	<input
		type="file"
		accept="image/png, image/jpeg, image/gif"
		aria-labelledby="profile-image-label"
		class="focus:field-outline"
		{@attach attachPond}
	/>
</div>

<style>
	.avatar-upload :global(.filepond--root) {
		max-width: 300px;
	}

	.avatar-upload :global(.filepond--file-action-button) {
		box-shadow: none;
		transition: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.avatar-upload :global(.filepond--label-action) {
			text-decoration-thickness: 1px;
			text-underline-offset: 2px;
			transition:
				text-decoration-color 175ms ease-out,
				text-decoration-thickness 175ms ease-out,
				text-underline-offset 175ms ease-out;
		}

		@media (forced-colors: none) {
			.avatar-upload :global(.filepond--file-action-button:enabled:not(:focus-visible)) {
				outline: 1px solid transparent;
				outline-offset: -1px;
				transition: outline-color 175ms ease-out;
			}
		}
	}

	@media (hover: hover) {
		.avatar-upload :global(.filepond--root:not([data-disabled]) .filepond--label-action:hover) {
			text-decoration-color: currentColor;
			text-decoration-thickness: 2px;
			text-underline-offset: 4px;
		}

		.avatar-upload :global(.filepond--file-action-button:enabled:hover:not(:focus-visible)) {
			outline: 1px solid white;
			outline-offset: -1px;
		}
	}

	.avatar-upload :global(.filepond--file-action-button:focus-visible) {
		outline: 2px solid white;
		outline-offset: -2px;
	}

	.avatar-upload :global(.filepond--file-info) {
		display: none !important;
	}
</style>
