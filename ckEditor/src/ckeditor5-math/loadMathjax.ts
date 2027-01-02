/* eslint-disable no-tabs */
export function createMathJaxConfig(): AnyBecauseTodo {
	return {
		// Safe filters unsafe URLs and styles produced from user-provided TeX.
		loader: {load: ['[tex]/colorv2', 'ui/safe']},
		options: {
			renderActions: {
				addMenu: [],
				checkLoading: []
			}
		},
		tex: {
			autoload: {
				color: [],
				colorv2: [ 'color' ]
			},
			packages: { '[+]': [ 'noerrors', 'color' ] }
		},
		startup: {
			typeset: false,
			// Ready callback is used by draft-js-mathjax to know when it's safe to run MathJax code
			pageReady: () => { (window as AnyBecauseTodo).MathJaxReady = true; }
		}
	};
}
export function loadMathJax() {
	const mathJaxWindow: AnyBecauseTodo = window as AnyBecauseTodo;
	if ( !mathJaxWindow.MathJax ) {
		mathJaxWindow.MathJax = createMathJaxConfig();
		const script = document.createElement( 'script' );
		script.src = 'https://cdn.jsdelivr.net/npm/mathjax@3.1.2/es5/tex-mml-chtml.js';
		document.head.appendChild( script );
	}
}

