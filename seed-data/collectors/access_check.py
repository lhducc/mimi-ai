"""CGV / LOTTE: ask robots.txt with an honest client name. A refusal or a bot wall ends collection; nothing is worked around."""
import sys, urllib.error, urllib.request

SITES = {"cgv": "https://www.cgv.vn", "lotte": "https://www.lottecinemavn.com"}


def check(brand):
    try:
        r = urllib.request.urlopen(urllib.request.Request(SITES[brand] + "/robots.txt", headers={"User-Agent": "cinema-research-bot/0.1"}), timeout=30)
        body = r.read(4000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return f"BLOCKED: robots.txt answers {e.code}"
    except Exception as e:
        return f"UNREACHABLE: {type(e).__name__}"
    return "ALLOWED" if "user-agent" in body.lower() and "<html" not in body.lower() else "BLOCKED: bot protection page instead of robots.txt"


if __name__ == "__main__":
    print(check(sys.argv[1]), "- use the cached public snapshot of 2026-11-25")
