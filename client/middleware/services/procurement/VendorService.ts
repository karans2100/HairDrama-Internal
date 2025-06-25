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
        204: "No Vendors Found",
      },
    });
  }

  // Get a vendor from its id
  public static getVendor(id: number): CancelablePromise<Array<Vendor>> {
    return __request(OpenAPI, {
      method: "GET",
      url: `/procurement/vendor/${id}`,
      errors: {
        500: "Internal Server Error",
        204: `Vendor with ID ${id} not found in Database`,
      },
    });
  }
  public static postOTPLogin(phone: string, otp: string): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/procurement/vendor/verify-otp",
      body: {
        phone: phone,
        otp: otp,
      },
      errors: {
        400: `Phone and OTP are required.`,
        401: `Invalid OTP.`,
        500: `Internal server error.`,
      },
    });
  }

  public static postSendOTP(phone: string): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/procurement/vendor/send-otp",
      body: {
        phone: phone,
      },
      errors: {
        400: `Phone is required.`,
        401: `Invalid OTP.`,
        500: `Internal server error.`,
      },
    });
  }
}
