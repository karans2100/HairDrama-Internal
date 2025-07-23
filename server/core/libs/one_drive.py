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


def ensure_nested_folder(access_token, base_folder_name, nested_folder_name=None):
    """
    Ensure that a base folder (and optionally a nested folder) exists.
    Returns the final folder ID.
    """
    headers = {"Authorization": f"Bearer {access_token}"}

    # 1. Check/create base folder in root
    search_base_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root/children?$filter=name eq '{base_folder_name}'"
    base_resp = requests.get(search_base_url, headers=headers)
    base_resp.raise_for_status()
    base_items = base_resp.json().get("value", [])

    if base_items:
        base_folder_id = base_items[0]["id"]
        print(base_folder_id)
    else:
        create_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root/children"
        create_resp = requests.post(
            create_url,
            headers=headers,
            json={"name": base_folder_name, "folder": {}, "@microsoft.graph.conflictBehavior": "fail"},
        )
        create_resp.raise_for_status()
        base_folder_id = create_resp.json()["id"]

    # 2. If nested_folder_name is None, stop here
    if not nested_folder_name:
        return base_folder_id

    # 3. Check/create nested folder inside base
    search_nested_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{base_folder_id}/children?$filter=name eq '{nested_folder_name}'"
    nested_resp = requests.get(search_nested_url, headers=headers)
    nested_resp.raise_for_status()
    nested_items = nested_resp.json().get("value", [])

    if nested_items:
        nested_folder_id = nested_items[0]["id"]
    else:
        create_nested_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{base_folder_id}/children"
        create_nested_resp = requests.post(
            create_nested_url,
            headers=headers,
            json={"name": nested_folder_name, "folder": {}, "@microsoft.graph.conflictBehavior": "fail"},
        )
        create_nested_resp.raise_for_status()
        nested_folder_id = create_nested_resp.json()["id"]

    return nested_folder_id


def upload_file(access_token, sku_folder_id, folder_name, file_path, file_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/root:/{folder_name}/{file_name}:/content"
    headers = {"Authorization": f"Bearer {access_token}"}
    with open(file_path, "rb") as f:
        response = requests.put(url, headers=headers, data=f)
    response.raise_for_status()
    return response.json()["id"]


def upload_file_by_id(access_token, folder_id, file_path, file_name):
    url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{folder_id}:/{file_name}:/content"
    headers = {"Authorization": f"Bearer {access_token}"}
    with open(file_path, "rb") as f:
        response = requests.put(url, headers=headers, data=f).json()
    return response.get("id")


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

def delete_folder(access_token, folder_name, parent_folder_id=None):
    """
    Deletes a folder by name. If parent_folder_id is None or 0, searches in root.
    Returns True if deleted, False if not found.
    """
    headers = {"Authorization": f"Bearer {access_token}"}
    search_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{parent_folder_id}/children?$filter=name eq '{folder_name}'"

    search_resp = requests.get(search_url, headers=headers)

    # Handle case when parent folder itself doesn't exist
    if search_resp.status_code == 404:
        return False

    search_resp.raise_for_status()
    items = search_resp.json().get("value", [])

    if not items:
        return False  # Folder not found

    folder_id = items[0]["id"]

    # Delete the folder
    delete_url = f"https://graph.microsoft.com/v1.0/users/{USER_ID}/drive/items/{folder_id}"
    delete_resp = requests.delete(delete_url, headers=headers)

    if delete_resp.status_code == 204:
        return True  # Deleted
    elif delete_resp.status_code == 404:
        return False  # Already gone
    else:
        delete_resp.raise_for_status()
