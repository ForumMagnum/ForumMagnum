import { Plugin, type ModelDocument as Document } from 'ckeditor5';
import { validateUrl } from "./url-validator-utils";

/**
 * CkEditor plugin to validate and fix link URLs
 */
export default class UrlValidator extends Plugin {
	init() {
		this.editor.model.document.on('change:data', (eventInfo) => {
			// JB: Downcast the event source to a document (which it should be). For
			// some reason my language server is able to figure out what type this is
			// from just the fact that it's the second argument of the .on(), but
			// when actually compiled with webpack it just comes out as "object".
			const source: Document = eventInfo.source as Document;

			for (const change of source?.differ?.getChanges() ?? []) {
				if (change.type !== 'attribute' || change.attributeKey !== 'linkHref') {
					continue;
				}

				const url = change.attributeNewValue;
				if (typeof url !== 'string' || !url) {
					continue;
				}

				let newUrl: string;
				try {
					newUrl = validateUrl(url, true);
				} catch {
					this.editor.model.change((writer) => {
						writer.removeAttribute('linkHref', change.range);
					});
					continue;
				}

				if (newUrl !== url) {
					this.editor.model.change((writer) => {
						writer.setAttribute('linkHref', newUrl, change.range);
					});
				}
			}
		});
	}
}
