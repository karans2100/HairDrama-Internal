import { Sku } from "../../models/procurement/Sku";
import type { CancelablePromise } from "../../core/CancelablePromise";
import { OpenAPI } from "../../core/OpenAPI";
import { request as __request } from "../../core/request";

export class SkuService {
  // List all Skus
  public static getAllSkus(): CancelablePromise<Array<Sku>> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/procurement/sku/list",
      errors: {
        500: "Internal Server Error",
        204: "No SKUs Found",
      },
    });
  }
}
