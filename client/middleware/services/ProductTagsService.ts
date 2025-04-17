import type { CancelablePromise } from "../core/CancelablePromise";
import { OpenAPI } from "../core/OpenAPI";
import { request as __request } from "../core/request";
export class ProductTagsService {
  public static getProductTags(): CancelablePromise<{
    products?: Array<{ id: number; name: string }>;
  }> {
    return __request(OpenAPI, {
      method: "GET",
      url: "/product/tag/list",
      errors: {
        500: `Internal server error.`,
        403: `no category found.`,
      },
    });
  }
  /**
   * Create a new product category.
   * <br/>
   * @returns any Product category created successfully.
   * @throws ApiError
   */
  public static postProductTagCreate(body: {
    name: string;
  }): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/product/tag/create",
      body: body,
      errors: {
        403: `Fabric code already exists.`,
        500: `Internal server error.`,
      },
    });
  }
  /**
   * Delete a product Fabric.
   * <br/>
   * @returns any Product Fabric deleted successfully.
   * @throws ApiError
   */
  public static deleteProductTagDelete(id: number): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "DELETE",
      url: "/product/tag/delete",
      body: { id: id },
      errors: {
        403: `Product Fabric does not exist or has subcategories.`,
        500: `Internal server error.`,
      },
    });
  }
  public static postProductTagAssign(body: {
    id: number;
    product_id: number;
    tag_ids: [];
  }): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/product/tag/assign-tags",
      body: body,
      errors: {
        403: `Product tag or tags does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
  public static patchProducttagRemove(body: {
    id: number;
    product_id: number;
    tag_ids: [];
  }): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: "/product/tag/remove-tags",
      body: body,
      errors: {
        403: `Product tag or tags does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
  public static getProducttagList(product_id: number): CancelablePromise<any> {
    return __request(OpenAPI, {
      method: "POST",
      url: `/product/tag/${product_id}`,
      errors: {
        403: `Product tag or tags does not exist.`,
        500: `Internal server error.`,
      },
    });
  }
}
