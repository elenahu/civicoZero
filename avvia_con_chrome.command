#!/bin/bash
# Apre il sito in una finestra di Chrome che permette di leggere i file locali (non serve Python)
cd "$(dirname "$0")"
open -na "Google Chrome" --args --allow-file-access-from-files --user-data-dir="$HOME/.civicozero-chrome" "file://$PWD/index.html"
