from datetime import datetime, timezone


def get_utc_now():
    """Returns the current UTC time as a datetime object."""
    return datetime.now(timezone.utc)
