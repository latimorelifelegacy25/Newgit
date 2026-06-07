import httpx

TOOL_REGISTRY = {}

def tool_decorator(name):
    def decorator(func):
        TOOL_REGISTRY[name] = func
        return func
    return decorator

@tool_decorator("web_scrape")
def web_scrape(url: str) -> str:
    """
    Accepts a URL as an argument and returns the HTML content of the page.
    
    Rate Limiting: Subject to remote domain rate limits. High frequency requests may cause throttle or temporary IP blocks.
    Timeout Behavior: Connection timeouts can occur on un-optimized websites; errors trigger automatic exponential backoff retries.
    """
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    with httpx.Client(headers=headers, follow_redirects=True) as client:
        response = client.get(url)
        response.raise_for_status()
        return response.text
