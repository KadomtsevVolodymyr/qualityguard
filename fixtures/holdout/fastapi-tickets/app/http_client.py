import httpx


def make_client() -> httpx.Client:
    return httpx.Client(timeout=httpx.Timeout(5.0, connect=2.0))
