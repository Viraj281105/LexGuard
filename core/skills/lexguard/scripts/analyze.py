#!/usr/bin/env python3
"""Thin wrapper so the skill works without the console script on PATH."""
import sys

from lexguard.cli import main

if __name__ == "__main__":
    sys.exit(main(["analyze", *sys.argv[1:]]))
