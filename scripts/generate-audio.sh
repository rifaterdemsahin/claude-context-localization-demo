#!/usr/bin/env bash
# generate-audio.sh — produce real MP3 narration with macOS `say` + `ffmpeg`.
set -euo pipefail
cd "$(dirname "$0")/.."

VOICE="${SAY_VOICE:-Samantha}"
RATE="${SAY_RATE:-175}"

narrate() {
  local out="$1"; local text="$2"
  local aiff="${out%.mp3}.aiff"
  say -v "$VOICE" -r "$RATE" -o "$aiff" "$text"
  ffmpeg -y -loglevel error -i "$aiff" -codec:a libmp3lame -b:a 96k "$out"
  rm -f "$aiff"
  echo "  🔊 wrote $out"
}

narrate audio/intro.mp3 "Welcome to the Claude Context Localization Demo. This project turns an abstract Claude AI Architect exam question into a runnable, quantified proof. The question: you found that including two or three full exemplar endpoint implementations as context really improves consistency when generating new endpoints. But that context is only useful for creating endpoints, not for bug fixes, code reviews, or other work. So what is the most efficient configuration? The answer: place the exemplars in path-specific rules inside dot Claude slash rules slash api, so they activate only when you work in the API directory. In this walkthrough we will see exactly why that single architectural decision saves sixty six percent of every input token."

narrate audio/step-1.mp3 "Step one. The domain and infrastructure layer. We model a realistic workload of twelve developer tasks: new endpoints, bug fixes, code reviews, refactors, and docs. Only three of those twelve tasks actually need the exemplar payload. We define typed error classes as architectural seams: Context Budget Exceeded, which is recoverable, and Rule Resolution Error, which is not. The Context Loader answers one question per strategy: does this working path start with A P I? If yes, it loads the heavy rules and exemplars. If no, it loads only the lean root guidance. Both agents return a structured result with a full attempt log, never a raw exception. This is what lets the system heal itself instead of over-escalating."

narrate audio/step-2.mp3 "Step two. The command line benchmark. We run the same twelve task workload through both strategies and print an A S C I I comparison. The naive root Claude dot M D approach loads five thousand four hundred and twenty tokens on every single task, even a documentation edit. The resilient path rules approach loads the full bundle only for endpoint authoring, and just six hundred and twenty tokens for everything else. Across the session: naive consumes sixty five thousand and forty input tokens with forty three thousand two hundred wasted. Resilient consumes twenty one thousand eight hundred and forty tokens with zero waste. That is a sixty six point four percent reduction in cost and latency. Same correctness, same exemplars, far fewer tokens."

narrate audio/step-3.mp3 "Step three. The interactive web simulator. Built with Pico dot C S S and H T M X in a deep dark mode with glassmorphic cards. Toggle between Naive, Resilient, and Side by Side. Watch animated counters for tokens, efficiency, waste events, and cost update in real time. Scroll the live event log to see which tasks overpaid for context. Every architecture diagram is clickable and opens in a fullscreen lightbox. This Listen and Follow button plays A I generated narration for each section, auto scrolls to the section being read, and highlights it with a glowing border. If an audio file is missing, the browser speech engine narrates instead."

narrate audio/step-4.mp3 "Step four. The summary and deployment. After local verification, we commit, push to GitHub, and a GitHub Actions workflow deploys the entire repository to GitHub Pages as a static site. The headline result: path-specific rules saved forty three thousand two hundred tokens, about thirteen cents, and nineteen seconds of latency per session, a sixty six percent improvement, while keeping one hundred percent of the benefit for endpoint authoring. The architectural lesson is simple but powerful: treat the context window as a budget, not a dump. Resolve context by working path, keep the root file lean, and pay only for context that earns its tokens. This demo was built by the executing AI assistant model. Thank you for following along."

echo "✅ all narration generated (voice=$VOICE rate=$RATE)"
