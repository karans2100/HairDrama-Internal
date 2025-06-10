import { Vendor } from "../../models/procurement/Vendor";
import type { CancelablePromise } from "../../core/CancelablePromise";
import { OpenAPI } from "../../core/OpenAPI";
import { request as __request } from "../../core/request";

export class VendorService {
  // List all Vendors
  public static getAllVendors(): CancelablePromise<Array<Vendor>> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/procurement/vendor/list",
      errors: {
        500: "Internal Server Error",
        403: "No Vendors Found",
      },
    });
  }
}
