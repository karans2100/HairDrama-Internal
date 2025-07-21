import os

import requests

TENANT_ID = os.getenv("ONEDRIVE_TENANT_ID")
CLIENT_ID = os.getenv("ONEDRIVE_CLIENT_ID")
CLIENT_SECRET = os.getenv("ONEDRIVE_CLIENT_SECRET")
USER_ID = os.getenv(
    "ONEDRIVE_USER_ID"
)  # Should be the OneDrive user principal name or ID


def get_token():
    url = f"https://login.microsoftonline.com/{TENANT_ID}/oauth2/v2.0/token"
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    data = {
        "grant_type": "client_credentials",
        "client_id": CLIENT_ID,
        "client_secret": CLIENT_SECRET,
        "scope": "https://graph.microsoft.com/.default",
    }
    response = requests.post(url, headers=headers, data=data)
    response.raise_for_status()
    return response.json()["access_token"]


def get_users(access_token):
    url = "https://graph.microsoft.com/v1.0/users"
    headers = {"Authorization": f"Bearer {access_token}"}
    return requests.get(url, headers=headers).json()


def create_folder(access_token, folder_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root/children"
    headers = {"Authorization": f"Bearer {access_token}"}
    json_data = {
        "name": folder_name,
        "folder": {},
        "@microsoft.graph.conflictBehavior": "fail",
    }
    return requests.post(url, headers=headers, json=json_data).json()


def ensure_nested_folder(access_token, base_folder_name, nested_folder_name):
    """
    Ensure that a nested folder exists inside a base folder.
    If either doesn't exist, they will be created.
    Returns the final folder's path or metadata.
    """
    # First, ensure base folder (e.g., "invoices")
    base_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root/children"
    headers = {"Authorization": f"Bearer {access_token}"}
    base_resp = requests.post(
        base_url,
        headers=headers,
        json={
            "name": base_folder_name,
            "folder": {},
            "@microsoft.graph.conflictBehavior": "rename",  # "fail" or "rename" or "replace"
        },
    )
    base_data = base_resp.json()
    if "id" not in base_data:
        raise Exception(f"Failed to create or retrieve base folder: {base_data}")

    # Then, ensure nested folder inside it (e.g., SKU)
    nested_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{base_data['id']}/children"
    nested_resp = requests.post(
        nested_url,
        headers=headers,
        json={
            "name": nested_folder_name,
            "folder": {},
            "@microsoft.graph.conflictBehavior": "rename",
        },
    )
    nested_data = nested_resp.json()
    if "id" not in nested_data:
        raise Exception(f"Failed to create or retrieve nested folder: {nested_data}")

    return nested_data["id"]


def upload_file(access_token, sku_folder_id, folder_name, file_path, file_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root:/{folder_name}/{file_name}:/content"
    headers = {"Authorization": f"Bearer {access_token}"}
    with open(file_path, "rb") as f:
        response = requests.put(url, headers=headers, data=f)
    response.raise_for_status()
    return response.json()["id"]


def list_folder_contents(access_token, folder_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root:/{folder_name}:/children"
    headers = {"Authorization": f"Bearer {access_token}"}
    return requests.get(url, headers=headers).json()


def get_public_link(access_token, item_id):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{item_id}/createLink"
    headers = {"Authorization": f"Bearer {access_token}"}
    json_data = {"type": "view", "scope": "anonymous"}
    return requests.post(url, headers=headers, json=json_data).json()


def get_file_detail(access_token, item_id):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{item_id}"
    headers = {"Authorization": f"Bearer {access_token}"}
    return requests.get(url, headers=headers).json()


def update_file_name(access_token, item_id, new_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{item_id}"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }
    json_data = {"name": new_name}
    return requests.patch(url, headers=headers, json=json_data).json()


def delete_file(access_token, item_id):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{item_id}"
    headers = {"Authorization": f"Bearer {access_token}"}
    return requests.delete(url, headers=headers)
