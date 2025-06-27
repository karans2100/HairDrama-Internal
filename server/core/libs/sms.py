import json
import logging

import requests

logger = logging.getLogger(__name__)
key = "53a905de-7115-45eb-b8dc-c778c5c61667"
url = f"https://api.trustsignal.io/v1/sms?api_key={key}"


def vendor_otp_message(otp, vendor_code, phone_number):
    payload = json.dumps(
        {
            "sender_id": "HDRAMA",
            "to": [int(phone_number)],
            "route": "promotional",
            "message": f"Hi HairDrama Vendor {vendor_code}. Here is your OTP for Log In to HairDrama Website: {otp}",
            "template_id": "GLUUmsYHR",
        }
    )
    headers = {"Content-Type": "application/json"}
    print(f"headers:{headers}\npayload: {payload}")
    response = requests.request("POST", url, headers=headers, data=payload)
    logging.info(f"{response.text}")


def po_release_sms(name, phone_number):
    website = "https://hair-drama-internal-dev.vercel.app/auth/vendor"
    payload = json.dumps(
        {
            "sender_id": "HDRAMA",
            "to": [int(phone_number)],
            "route": "promotional",
            "message": f"Hi HairDrama Vendor {name}. A New PO is released for you. Here is the PO Link for your access: {website}",
            "template_id": "VyEyisYNR",
            "isdesturl": "true",
        }
    )
    headers = {"Content-Type": "application/json"}

    response = requests.request("POST", url, headers=headers, data=payload)
    logging.info(f"{response.text}")
