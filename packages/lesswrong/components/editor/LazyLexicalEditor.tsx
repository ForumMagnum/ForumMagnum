import dynamic from 'next/dynamic';

// `loading` adds a Suspense boundary. Without one, loading the editor blanks the page.
const LazyLexicalEditor = dynamic(() => import('./LexicalEditor'), { loading: () => null });

export default LazyLexicalEditor;
