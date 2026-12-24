#!/bin/sh
# Copy w5's world files over the tmp-site copy of the integrated site (never the shared worktree).
D="$(dirname "$0")/tmp-site"
W="$(dirname "$0")/../.."
cp "$W"/js/world.js "$W"/js/world-room.js "$W"/js/world-look.js "$W"/js/world-spring.js "$D"/js/ && cp "$W"/css/world.css "$D"/css/
