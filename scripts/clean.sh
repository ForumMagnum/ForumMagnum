#!/bin/bash
# Remove all intermediate files from the working directory, restoring it to a
# fresh checkout. (Like "make clean")

rm -f .eslintcache settings-dev.json
rm -rf node_modules

# .meteor/local is generated state. Do not follow a checkout-provided symlink
# at the .meteor parent, which could point outside the working directory.
if [ -d .meteor ] && [ ! -L .meteor ]; then
  rm -rf .meteor/local
fi
