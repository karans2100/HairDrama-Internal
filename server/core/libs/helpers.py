from datetime import datetime, timezone
import pytz

def get_ist_now():
    """Returns the current IST time as a datetime object."""
    india_timezone = pytz.timezone('Asia/Kolkata')
    ist_now = datetime.now(pytz.utc).astimezone(india_timezone)
    return ist_now.strftime('%Y-%m-%d %H:%M:%S')

def get_today_date():
    """Returns the current IST date as a datetime object."""
    india_timezone = pytz.timezone('Asia/Kolkata')
    ist_now = datetime.now(pytz.utc).astimezone(india_timezone)
    return ist_now.strftime("%Y-%m-%d")

def get_utc_now():
    """Returns the current UTC time as a datetime object."""
    return datetime.now(timezone.utc)
