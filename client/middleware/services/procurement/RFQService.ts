import { RFQ } from "../../models/procurement/RFQ";
import type { CancelablePromise } from "../../core/CancelablePromise";
import { OpenAPI } from "../../core/OpenAPI";
import { request as __request } from "../../core/request";

export class RFQService {
  // List all RFQs
  public static getAllRFQs(): CancelablePromise<Array<RFQ>> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/procurement/rfq/all",
      errors: {
        500: "Internal Server Error",
        204: "No RFQ Found",
      },
    });
  }

  // List new RFQs
  public static getNewRFQs(): CancelablePromise<Array<RFQ>> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/procurement/rfq/new",
      errors: {
        500: "Internal Server Error",
        204: "No RFQ Found",
      },
    });
  }
}
