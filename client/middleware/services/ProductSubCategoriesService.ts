/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import { ProductSubCategory } from "../models/ProductSubCategory";
import type { CancelablePromise } from "../core/CancelablePromise";
import { OpenAPI } from "../core/OpenAPI";
import { request as __request } from "../core/request";
export class ProductSubCategoriesService {
  /**
   * List all productSubCategory.
   * <br/>
   * @returns any A list of productSubCategory.
   * @throws ApiError
   */
  public static getProductSubCategories(): CancelablePromise<{
    products?: Array<ProductSubCategory>;
  }> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/product/category_sub/all",
      errors: {
        500: `Internal server error.`,
        403: `no sub-category found.`,
      },
    });
  }
  /**
   * List all productSubCategory.
   * <br/>
   * @returns any A list of productSubCategory.
   * @throws ApiError
   */
  public static postProductSubCategories(
    category_id: number
  ): CancelablePromise<{
    length: any;
    products?: Array<ProductSubCategory>;
  }> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/product/category_sub/list",
      body: { category_id: category_id },
      errors: {
        500: `Internal server error.`,
        403: `no sub-category found.`,
      },
    });
  }
  /**
   * Create a new product sub-category.
   * <br/>
   * @returns any Product sub-category created successfully.
   * @throws ApiError
   */
  public static postProductCategorySubCreate(): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/product/category_sub/create",
      errors: {
        403: `Sub-category code already exists.`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Delete a product sub-category.
   * <br/>
   * @returns any Product sub-category deleted successfully.
   * @throws ApiError
   */
  public static deleteProductCategorySubDelete(): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "DELETE",
      url: "/product/category_sub/delete",
      errors: {
        403: `Product sub-category does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Edit an existing product sub-category.
   * <br/>
   * @returns any Product sub-category updated successfully.
   * @throws ApiError
   */
  public static patchProductCategorySubEdit(): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "PATCH",
      url: "/product/category_sub/edit",
      errors: {
        403: `Product sub-category does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
}
