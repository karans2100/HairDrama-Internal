import { MR } from "../../models/procurement/MR";
import type { CancelablePromise } from "../../core/CancelablePromise";
import { OpenAPI } from "../../core/OpenAPI";
import { request as __request } from "../../core/request";

export class MRService {
  // List All MRs
  public static getAllMRs(): CancelablePromise<Array<MR>> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/procurement/mr/all",
      errors: {
        500: "Internal Server Error.",
        403: "No MR Found.",
      },
    });
  }

  // List New MRs
  public static getNewMRs(): CancelablePromise<Array<MR>> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/procurement/mr/new",
      errors: {
        500: "Internal Server Error.",
        403: "No MR Found.",
      },
    });
  }
}
