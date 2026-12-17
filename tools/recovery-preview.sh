#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build/play/docs
for name in assets audio three.min.js isle.html index.html bondgard.html zoo.html icon-180.png icon-512.png manifest.webmanifest;do
  ln -sfn "../../$name" "build/play/$name"
done
ln -sfn ../../../docs/camp-phase-one.html build/play/docs/camp-phase-one.html
