/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from "../core/CancelablePromise";
import { OpenAPI } from "../core/OpenAPI";
import { request as __request } from "../core/request";
export class UsersService {
  /**
   * List all users.
   * <br/>
   * @returns any A list of all users.
   * @throws ApiError
   */
  public static getAllUser(): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/user/list",
      errors: {
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Check if the JWT token is valid.
   * <br/>
   * @returns any JWT token is valid. Returns user ID and role.
   * @throws ApiError
   */
  public static postUserCheckjwt(): CancelablePromise<{
    /**
     * The user's ID.
     */
    email?: string;
    /**
     * The user's role ID.
     */
    user_role?: number;
  }> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/user/checkjwt",
      errors: {
        401: `Unauthorized (e.g., missing or invalid token).`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Create a new user.
   * <br/>
   * @returns any User created successfully.
   * @throws ApiError
   */
  public static postUserCreate(body: {
    email: string;
    password: string;
    role: number;
  }): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/user/create",
      body: body,
      errors: {
        403: `Email already exists.`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Edit an existing user.
   * <br/>
   * @returns any User updated successfully.
   * @throws ApiError
   */
  public static patchUserEdit(body: {
    id: number;
    email: string;
    role: number;
  }): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "PATCH",
      url: "/user/edit",
      body: body,
      errors: {
        403: `User does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Delete a user by ID.
   * <br/>
   * @returns any User deleted successfully.
   * @throws ApiError
   */
  public static deleteUserDelete(user: number): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "DELETE",
      url: "/user/delete",
      body: { id: user },
      errors: {
        403: `The user does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Authenticate a user and return a JWT token.
   * <br/>
   * @returns any User authenticated successfully. Returns a JWT token.
   * @throws ApiError
   */
  public static postUserLogin(
    email: string,
    password: string
  ): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/user/login",
      body: {
        email: email,
        password: password,
      },
      errors: {
        401: `Incorrect email or password.`,
        500: `Internal server error.`,
      },
    });
  }
}
