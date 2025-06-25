import os
from datetime import datetime, timezone

import pytz


def get_ist_now():
    """Returns the current IST time as a datetime object."""
    india_timezone = pytz.timezone("Asia/Kolkata")
    ist_now = datetime.now(pytz.utc).astimezone(india_timezone)
    return ist_now.strftime("%Y-%m-%d %H:%M:%S")


def get_today_date():
    """Returns the current IST date as a datetime object."""
    india_timezone = pytz.timezone("Asia/Kolkata")
    ist_now = datetime.now(pytz.utc).astimezone(india_timezone)
    return ist_now.strftime("%Y-%m-%d")


def get_utc_now():
    """Returns the current UTC time as a datetime object."""
    return datetime.now(timezone.utc)


def get_view_date(datestring):
    """Returns the date in dd-mm-yyyy format."""
    dateobj = datetime.strptime(datestring, "%Y-%m-%d")
    formatted_date = dateobj.strftime("%d-%m-%Y")
    return formatted_date


def format_number(number):
    """Format number to remove trailing decimals."""
    if number.is_integer():
        return f"{int(number)}"
    else:
        return f"{number:.10f}".rstrip("0").rstrip(".")


def generate_otp(length=6):
    return (
        "111111"
        if os.environ.get("FLASK_ENV")
        else "".join(random.choices(string.digits, k=length))
    )
