#!/usr/bin/env bash
# Fetches the photos used by the December 2026 event page ritual into ./img (not committed).
# They are the public images of https://dalat.app/events/bonfire-night-at-amis-20261202 as of 2 Dec 2026.
# Needs curl and ImageMagick ("convert") to downscale to 1080px wide JPEGs; without convert the originals are kept.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p img
fetch() {
  local name="$1" url="$2" tmp
  tmp="$(mktemp)"
  curl -fsSL --retry 2 -o "$tmp" "$url"
  if command -v convert >/dev/null 2>&1; then
    convert "$tmp" -auto-orient -resize "1080x1600>" -quality 80 "img/$name.jpg"
  else
    cp "$tmp" "img/$name.jpg"
  fi
  rm -f "$tmp"
  echo "img/$name.jpg"
}

fetch series-hero-ai "https://cdn.dalat.app/event-media/44e419e9-39a0-4352-91a4-94a1e2dbb59f/hero-c43d179151621bde.webp"
fetch poster "https://cdn.dalat.app/event-media/7add9f01-5619-45c5-8517-de5a1a5914c9/511b11bc-3fe5-429a-987e-9499486f261a-mx4ab3ld.jpeg"
fetch crowd-selfie "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/047e6ed2-d926-4b20-a999-1bc346a689be.jpg"
fetch selfie-peace "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/48652cc5-80b1-4632-bcab-f045bd413555.jpg"
fetch entrance-dalat-sign "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/528d6ba7-e977-44c5-9dac-a2e732063444.jpg"
fetch entrance-lights "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/6765058a-c488-4497-8745-20ebe051d4a6.jpg"
fetch crowd-wide "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/a61473e8-d0e9-4654-ad85-422c031c07f9.jpg"
fetch selfie-smile "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/a74d931c-4133-4bde-b06b-f4bb564a70f8.jpg"
fetch selfie-smile-2 "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/aa99dbc7-c651-495d-9a46-b823084320c4.jpg"
fetch firepit-circle "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/c69fad2b-10a2-4101-b7aa-636a2aedb5c2.jpg"
fetch crowd-tent "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/cd10b3f4-367d-404a-b2e5-80b15586b8bc.jpg"
fetch fire-smoke-crowd "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/e5c0d385-4b0c-4ec7-950d-6497bacb0f0f.jpg"
fetch crowd-phones "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/f689238c-206f-4929-8e49-aee901de3e70.jpg"
fetch venue-wide "https://cdn.dalat.app/moments/44e419e9-39a0-4352-91a4-94a1e2dbb59f/303f96f6-0501-465c-9ee5-96e6136bb8bb/f87b82fb-d27f-4ec2-a23d-c08096de6a03.jpg"
curl -fsSL -o img/avatar-ami.svg "https://dalat.app/avatars/defaults/flower.svg" && echo img/avatar-ami.svg
