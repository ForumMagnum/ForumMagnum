import { build } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

function pathInPackage(relativePath) {
  return fileURLToPath(new URL(relativePath, import.meta.url));
}

const embedded = process.argv.includes('--embedded');
const publicDirectory = pathInPackage('../public/annual-review/2025/explore/');
const destination = embedded ? publicDirectory : pathInPackage('./dist/');

if (!embedded) {
  await mkdir(destination, { recursive: true });
  await cp(publicDirectory, destination, { recursive: true });
}

const forumRequests = {
  name: 'forum-requests',
  setup(builder) {
    builder.onResolve({ filter: /^\.\/requests\.js$/ }, () => ({
      path: pathInPackage('./src/embeddedRequests.js'),
    }));
  },
};

await build({
  entryPoints: [pathInPackage('./src/main.js')],
  outfile: destination + 'library.js',
  format: 'esm',
  target: 'es2022',
  bundle: true,
  minify: true,
  plugins: embedded ? [forumRequests] : [],
});
