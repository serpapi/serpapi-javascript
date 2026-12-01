import { InvalidArgumentError } from "./errors.ts";
import { readFile } from "node:fs";
import type {
  AccountApiParameters,
  BaseResponse,
  EngineParameters,
  ExtractApiParameters,
  GetBySearchIdParameters,
  ImageApiParameters,
  ImageApiResponse,
  LocationsApiParameters,
} from "./types.ts";
import { _internals } from "./utils.ts";
import { validateApiKey, validateTimeout } from "./validators.ts";

const ACCOUNT_PATH = "/account";
const LOCATIONS_PATH = "/locations.json";
const SEARCH_PATH = "/search";
const SEARCH_ARCHIVE_PATH = `/searches`;

/**
 * Get JSON response based on search parameters.
 *
 * @param {object} parameters Search query parameters for the engine. Refer to https://serpapi.com/search-api for parameter explanations.
 * @param {fn=} callback Optional callback.
 * @example
 * // single call (async/await)
 * const json = await getJson({ engine: "google", api_key: API_KEY, q: "coffee" });
 *
 * // single call (callback)
 * getJson({ engine: "google", api_key: API_KEY, q: "coffee" }, console.log);
 */
export function getJson(
  parameters: EngineParameters,
  callback?: (json: BaseResponse) => void,
): Promise<BaseResponse>;

/**
 * Get JSON response based on search parameters.
 *
 * @param {string} engine Engine name. Refer to https://serpapi.com/search-api for valid engines.
 * @param {object} parameters Search query parameters for the engine. Refer to https://serpapi.com/search-api for parameter explanations.
 * @param {fn=} callback Optional callback.
 * @example
 * // single call (async/await)
 * const json = await getJson("google", { api_key: API_KEY, q: "coffee" });
 *
 * // single call (callback)
 * getJson("google", { api_key: API_KEY, q: "coffee" }, console.log);
 */
export function getJson(
  engine: string,
  parameters: EngineParameters,
  callback?: (json: BaseResponse) => void,
): Promise<BaseResponse>;

export function getJson(
  ...args:
    | [parameters: EngineParameters, callback?: (json: BaseResponse) => void]
    | [
      engine: string,
      parameters: EngineParameters,
      callback?: (json: BaseResponse) => void,
    ]
): Promise<BaseResponse> {
  if (typeof args[0] === "string" && typeof args[1] === "object") {
    const [engine, parameters, callback] = args;
    const newParameters = { ...parameters, engine } as EngineParameters;
    return _getJson(newParameters, callback);
  } else if (
    typeof args[0] === "object" &&
    typeof args[1] !== "object" &&
    (typeof args[1] === "undefined" || typeof args[1] === "function")
  ) {
    const [parameters, callback] = args;
    return _getJson(parameters, callback);
  } else {
    throw new InvalidArgumentError();
  }
}

async function _getJson(
  parameters: EngineParameters,
  callback?: (json: BaseResponse) => void,
): Promise<BaseResponse> {
  const key = validateApiKey(parameters.api_key, true);
  const timeout = validateTimeout(parameters.timeout);
  const response = await _internals.execute(
    SEARCH_PATH,
    {
      ...parameters,
      api_key: key,
      output: "json",
    },
    timeout,
  );
  const json = JSON.parse(response) as BaseResponse;
  callback?.(json);
  return json;
}

/**
 * Get raw HTML response based on search parameters.
 *
 * @param {object} parameters Search query parameters for the engine. Refer to https://serpapi.com/search-api for parameter explanations.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const html = await getHtml({ engine: "google", api_key: API_KEY, q: "coffee" });
 *
 * // callback
 * getHtml({ engine: "google", api_key: API_KEY, q: "coffee" }, console.log);
 */
export function getHtml(
  parameters: EngineParameters,
  callback?: (html: string) => void,
): Promise<string>;

/**
 * Get raw HTML response based on search parameters.
 *
 * @param {string} engine Engine name. Refer to https://serpapi.com/search-api for valid engines.
 * @param {object} parameters Search query parameters for the engine. Refer to https://serpapi.com/search-api for parameter explanations.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const html = await getHtml({ engine: "google", api_key: API_KEY, q: "coffee" });
 *
 * // callback
 * getHtml({ engine: "google", api_key: API_KEY, q: "coffee" }, console.log);
 */
export function getHtml(
  engine: string,
  parameters: EngineParameters,
  callback?: (html: string) => void,
): Promise<string>;

export function getHtml(
  ...args:
    | [parameters: EngineParameters, callback?: (html: string) => void]
    | [
      engine: string,
      parameters: EngineParameters,
      callback?: (html: string) => void,
    ]
): Promise<string> {
  if (typeof args[0] === "string" && typeof args[1] === "object") {
    const [engine, parameters, callback] = args;
    const newParameters = { ...parameters, engine } as EngineParameters;
    return _getHtml(newParameters, callback);
  } else if (
    typeof args[0] === "object" &&
    typeof args[1] !== "object" &&
    (typeof args[1] === "undefined" || typeof args[1] === "function")
  ) {
    const [parameters, callback] = args;
    return _getHtml(parameters, callback);
  } else {
    throw new InvalidArgumentError();
  }
}

async function _getHtml(
  parameters: EngineParameters,
  callback?: (html: string) => void,
): Promise<string> {
  const key = validateApiKey(parameters.api_key, true);
  const timeout = validateTimeout(parameters.timeout);
  const html = await _internals.execute(
    SEARCH_PATH,
    {
      ...parameters,
      api_key: key,
      output: "html",
    },
    timeout,
  );
  callback?.(html);
  return html;
}

/**
 * Get Markdown response based on search parameters.
 *
 * @param {object} parameters Search query parameters for the engine. Refer to https://serpapi.com/search-api for parameter explanations.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const markdown = await getMd({ engine: "google", api_key: API_KEY, q: "coffee" });
 *
 * // callback
 * getMd({ engine: "google", api_key: API_KEY, q: "coffee" }, console.log);
 */
export function getMd(
  parameters: EngineParameters,
  callback?: (markdown: string) => void,
): Promise<string>;

/**
 * Get Markdown response based on search parameters.
 *
 * @param {string} engine Engine name. Refer to https://serpapi.com/search-api for valid engines.
 * @param {object} parameters Search query parameters for the engine. Refer to https://serpapi.com/search-api for parameter explanations.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const markdown = await getMd("google", { api_key: API_KEY, q: "coffee" });
 *
 * // callback
 * getMd("google", { api_key: API_KEY, q: "coffee" }, console.log);
 */
export function getMd(
  engine: string,
  parameters: EngineParameters,
  callback?: (markdown: string) => void,
): Promise<string>;

export function getMd(
  ...args:
    | [
      parameters: EngineParameters,
      callback?: (markdown: string) => void,
    ]
    | [
      engine: string,
      parameters: EngineParameters,
      callback?: (markdown: string) => void,
    ]
): Promise<string> {
  if (typeof args[0] === "string" && typeof args[1] === "object") {
    const [engine, parameters, callback] = args;
    const newParameters = { ...parameters, engine } as EngineParameters;
    return _getMd(newParameters, callback);
  } else if (
    typeof args[0] === "object" &&
    typeof args[1] !== "object" &&
    (typeof args[1] === "undefined" || typeof args[1] === "function")
  ) {
    const [parameters, callback] = args;
    return _getMd(parameters, callback);
  } else {
    throw new InvalidArgumentError();
  }
}

async function _getMd(
  parameters: EngineParameters,
  callback?: (markdown: string) => void,
): Promise<string> {
  const key = validateApiKey(parameters.api_key, true);
  const timeout = validateTimeout(parameters.timeout);
  const markdown = await _internals.execute(
    SEARCH_PATH,
    {
      ...parameters,
      api_key: key,
      output: "md",
    },
    timeout,
  );
  callback?.(markdown);
  return markdown;
}

/**
 * Get a JSON response given a search ID.
 * - This search ID can be obtained from the `search_metadata.id` key in the response.
 * - Typically used together with the `async` parameter.
 *
 * @param {string} searchId Search ID.
 * @param {object} parameters
 * @param {string=} [parameters.api_key] API key.
 * @param {number=} [parameters.timeout] Timeout in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * const response = await getJson({ engine: "google", api_key: API_KEY, async: true, q: "coffee" });
 * const { id } = response.search_metadata;
 * await delay(1000); // wait for the request to be processed.
 *
 * // async/await
 * const json = await getJsonBySearchId(id, { api_key: API_KEY });
 *
 * // callback
 * getJsonBySearchId(id, { api_key: API_KEY }, console.log);
 */
export async function getJsonBySearchId(
  searchId: string,
  parameters: GetBySearchIdParameters = {},
  callback?: (json: BaseResponse) => void,
) {
  const key = validateApiKey(parameters.api_key);
  const timeout = validateTimeout(parameters.timeout);
  const response = await _internals.execute(
    `${SEARCH_ARCHIVE_PATH}/${searchId}`,
    {
      api_key: key,
      output: "json",
      requestOptions: parameters.requestOptions,
    },
    timeout,
  );
  const json = JSON.parse(response) as BaseResponse;
  callback?.(json);
  return json;
}

/**
 * Get a HTML response given a search ID.
 * - This search ID can be obtained from the `search_metadata.id` key in the response.
 * - Typically used together with the `async` parameter.
 *
 * @param {string} searchId Search ID.
 * @param {object} parameters
 * @param {string=} [parameters.api_key] API key.
 * @param {number=} [parameters.timeout] Timeout in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * const response = await getJson({ engine: "google", api_key: API_KEY, async: true, q: "coffee" });
 * const { id } = response.search_metadata;
 * await delay(1000); // wait for the request to be processed.
 *
 * // async/await
 * const html = await getHtmlBySearchId(id, { api_key: API_KEY });
 *
 * // callback
 * getHtmlBySearchId(id, { api_key: API_KEY }, console.log);
 */
export async function getHtmlBySearchId(
  searchId: string,
  parameters: GetBySearchIdParameters = {},
  callback?: (html: string) => void,
) {
  const key = validateApiKey(parameters.api_key);
  const timeout = validateTimeout(parameters.timeout);
  const html = await _internals.execute(
    `${SEARCH_ARCHIVE_PATH}/${searchId}`,
    {
      api_key: key,
      output: "html",
      requestOptions: parameters.requestOptions,
    },
    timeout,
  );
  callback?.(html);
  return html;
}

/**
 * Get a Markdown response given a search ID.
 * - This search ID can be obtained from the `search_metadata.id` key in the response.
 * - Typically used together with the `async` parameter.
 *
 * @param {string} searchId Search ID.
 * @param {object} parameters
 * @param {string=} [parameters.api_key] API key.
 * @param {number=} [parameters.timeout] Timeout in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * const markdown = await getMd({ engine: "google", api_key: API_KEY, q: "coffee" });
 * const idMatch = markdown.match(/^  id:\s*(.+)$/m);
 * if (!idMatch) throw new Error("Search ID missing from Markdown frontmatter");
 * const searchId = idMatch[1].trim();
 *
 * // async/await
 * const archivedMarkdown = await getMdBySearchId(searchId, { api_key: API_KEY });
 *
 * // callback
 * getMdBySearchId(searchId, { api_key: API_KEY }, console.log);
 */
export async function getMdBySearchId(
  searchId: string,
  parameters: GetBySearchIdParameters = {},
  callback?: (markdown: string) => void,
) {
  const key = validateApiKey(parameters.api_key);
  const timeout = validateTimeout(parameters.timeout);
  const markdown = await _internals.execute(
    `${SEARCH_ARCHIVE_PATH}/${searchId}`,
    {
      api_key: key,
      output: "md",
      requestOptions: parameters.requestOptions,
    },
    timeout,
  );
  callback?.(markdown);
  return markdown;
}

/**
 * Get account information of an API key.
 *
 * Refer to https://serpapi.com/account-api for response examples.
 *
 * @param {object} parameters
 * @param {string=} [parameters.api_key] API key.
 * @param {number=} [parameters.timeout] Timeout in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const info = await getAccount({ api_key: API_KEY });
 *
 * // callback
 * getAccount({ api_key: API_KEY }, console.log);
 */
export async function getAccount(
  parameters: AccountApiParameters = {},
  // deno-lint-ignore no-explicit-any
  callback?: (info: any) => void,
) {
  const key = validateApiKey(parameters.api_key);
  const timeout = validateTimeout(parameters.timeout);
  const response = await _internals.execute(
    ACCOUNT_PATH,
    {
      api_key: key,
      requestOptions: parameters.requestOptions,
    },
    timeout,
  );
  const info = JSON.parse(response);
  callback?.(info);
  return info;
}

/**
 * Get supported locations. Does not require an API key.
 *
 * Refer to https://serpapi.com/locations-api for response examples.
 *
 * @param {object} parameters
 * @param {string=} [parameters.q] Query for a location.
 * @param {number=} [parameters.limit] Limit on number of locations returned.
 * @param {number=} [parameters.timeout] Timeout in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const locations = await getLocations({ limit: 3 });
 *
 * // callback
 * getLocations({ limit: 3 }, console.log);
 */
export async function getLocations(
  parameters: LocationsApiParameters = {},
  // deno-lint-ignore no-explicit-any
  callback?: (locations: any) => void,
) {
  const timeout = validateTimeout(parameters.timeout);
  const response = await _internals.execute(
    LOCATIONS_PATH,
    parameters,
    timeout,
  );
  const locations = JSON.parse(response);
  callback?.(locations);
  return locations;
}

/**
 * Upload an image using Image API
 *
 * Refer to https://serpapi.com/image-api for more details.
 *
 * @param {object} parameters
 * @param {Uint8Array|ArrayBuffer|string} parameters.image Binary image contents or file path.
 * @param {string=} [parameters.api_key] API key.
 * @param {number=} [parameters.timeout] Timeout in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * const result = await uploadImage({
 *   api_key: API_KEY,
 *   image: "image.png",
 * });
 * console.log(result.image_id);
 */
export async function uploadImage(
  parameters: ImageApiParameters,
  callback?: (result: ImageApiResponse) => void,
): Promise<ImageApiResponse> {
  if (!parameters?.image) throw new InvalidArgumentError();

  const key = validateApiKey(parameters.api_key);
  const timeout = validateTimeout(parameters.timeout);
  let image: Uint8Array | ArrayBuffer;
  if (typeof parameters.image === "string") {
    const path = parameters.image;
    image = await new Promise<Uint8Array>((resolve, reject) => {
      readFile(
        path,
        (error, data) => error ? reject(error) : resolve(data),
      );
    });
  } else {
    image = parameters.image;
  }
  const response = await _internals.uploadImage(
    image,
    {
      api_key: key,
      requestOptions: parameters.requestOptions,
    },
    timeout,
  );
  const result = JSON.parse(response) as ImageApiResponse;
  callback?.(result);
  return result;
}

/**
 * Get structured JSON for any public web page using the Extract API.
 * The `engine` parameter is always set to `extract`.
 *
 * Refer to https://serpapi.com/extract-api for parameter explanations and response examples.
 *
 * @param {object} parameters Extract API parameters.
 * @param {string} parameters.url Absolute `http` or `https` URL of the page to extract.
 * @param {string=} [parameters.mode] `scrape` (default), `map`, or `crawl`.
 * @param {string=} [parameters.api_key] API key.
 * @param {number=} [parameters.timeout] Timeout in milliseconds for the request to SerpApi.
 * @param {number=} [parameters.fetch_timeout] Extract API `timeout` parameter, in milliseconds.
 * @param {fn=} callback Optional callback.
 * @example
 * // async/await
 * const json = await extract({ api_key: API_KEY, url: "https://example.com/" });
 *
 * // callback
 * extract({ api_key: API_KEY, url: "https://example.com/" }, console.log);
 *
 * // crawl a website
 * const { pages } = await extract({
 *   api_key: API_KEY,
 *   url: "https://books.toscrape.com/",
 *   mode: "crawl",
 *   max_pages: 3,
 *   max_depth: 1,
 * });
 */
export async function extract(
  parameters: ExtractApiParameters,
  callback?: (json: BaseResponse) => void,
): Promise<BaseResponse> {
  if (typeof parameters?.url !== "string" || parameters.url === "") {
    throw new InvalidArgumentError();
  }
  return await _getJson({ ...parameters, engine: "extract" }, callback);
}
