"""lotte collector: stops when the site refuses automated clients; the generator then uses the cached snapshot of 2026-11-25."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from access_check import check

print(check("lotte"))
