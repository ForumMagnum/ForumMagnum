#!/bin/bash

# The front page's static shell is what browsers get before the server has
# rendered anything. If the root layout reads request data (headers, cookies,
# search params) outside of a <Suspense> boundary, the build still succeeds but
# the shell comes out empty, which nothing else reports.
check_static_shell () {
  local shell="${NEXT_DIST_DIR:-.next}/server/app/index.html"
  if [[ ! -s "$shell" ]]; then
    echo "Build failed: the static shell for / ($shell) is missing or empty." >&2
    echo "Something in app/layout.tsx is reading request data outside of a <Suspense> boundary." >&2
    return 1
  fi
}

npm run research-supervisor-build \
  && npx next build \
  && check_static_shell
