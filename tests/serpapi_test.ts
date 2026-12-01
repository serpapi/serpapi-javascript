import { loadSync } from "@std/dotenv";
import { afterAll, afterEach, beforeAll, describe, it } from "@std/testing/bdd";
import {
  assert,
  assertArrayIncludes,
  assertEquals,
  assertExists,
  assertInstanceOf,
  assertRejects,
  assertStringIncludes,
} from "@std/testing/asserts";
import {
  assertSpyCallArg,
  assertSpyCalls,
  spy,
  Stub,
  stub,
} from "@std/testing/mock";
import { _internals } from "../src/utils.ts";
import {
  BaseResponse,
  config,
  extract,
  getAccount,
  getHtml,
  getHtmlBySearchId,
  getJson,
  getJsonBySearchId,
  getLocations,
  getMd,
  getMdBySearchId,
  InvalidArgumentError,
  InvalidTimeoutError,
  MissingApiKeyError,
  uploadImage,
} from "../mod.ts";

loadSync({ export: true });
const SERPAPI_TEST_KEY = Deno.env.get("SERPAPI_TEST_KEY") ?? "";
const HAS_API_KEY = SERPAPI_TEST_KEY.length > 0;
const BASE_OPTIONS = {
  hostname: "serpapi.com",
  port: 443,
};

describe(
  "getAccount",
  {
    sanitizeOps: false, // TODO(seb): look into how we can avoid setting these to false
    sanitizeResources: false,
  },
  () => {
    let urlStub: Stub;

    beforeAll(() => {
      urlStub = stub(_internals, "getHostnameAndPort", () => BASE_OPTIONS);
    });

    afterEach(() => {
      config.api_key = null;
    });

    afterAll(() => {
      urlStub.restore();
    });

    it("with no api_key", () => {
      assertRejects(
        async () => await getAccount({ api_key: "" }),
        MissingApiKeyError,
      );
      assertRejects(async () => await getAccount({}), MissingApiKeyError);
      assertRejects(async () => await getAccount(), MissingApiKeyError);
    });

    it(
      "with invalid timeout",
      {
        ignore: !HAS_API_KEY,
      },
      () => {
        config.api_key = SERPAPI_TEST_KEY;
        assertRejects(
          async () => await getAccount({ timeout: 0 }),
          InvalidTimeoutError,
        );
        assertRejects(
          async () => await getAccount({ timeout: -10 }),
          InvalidTimeoutError,
        );
      },
    );

    it(
      "async/await",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const info = await getAccount({
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assertArrayIncludes(Object.keys(info).sort(), [
          "account_email",
          "account_id",
          "account_rate_limit_per_hour",
          "api_key",
          "extra_credits",
          "last_hour_searches",
          "plan_id",
          "plan_monthly_price",
          "plan_name",
          "plan_searches_left",
          "searches_per_month",
          "this_hour_searches",
          "this_month_usage",
          "total_searches_left",
        ]);
      },
    );

    it(
      "callback",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const info = await new Promise<Awaited<ReturnType<typeof getAccount>>>(
          (res) =>
            getAccount({ api_key: SERPAPI_TEST_KEY, timeout: 10000 }, res),
        );
        assertArrayIncludes(Object.keys(info).sort(), [
          "account_email",
          "account_id",
          "account_rate_limit_per_hour",
          "api_key",
          "extra_credits",
          "last_hour_searches",
          "plan_id",
          "plan_monthly_price",
          "plan_name",
          "plan_searches_left",
          "searches_per_month",
          "this_hour_searches",
          "this_month_usage",
          "total_searches_left",
        ]);
      },
    );

    it(
      "rely on global config",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        config.api_key = SERPAPI_TEST_KEY;
        const info = await getAccount();
        assertArrayIncludes(Object.keys(info).sort(), [
          "account_email",
          "account_id",
          "account_rate_limit_per_hour",
          "api_key",
          "extra_credits",
          "last_hour_searches",
          "plan_id",
          "plan_monthly_price",
          "plan_name",
          "plan_searches_left",
          "searches_per_month",
          "this_hour_searches",
          "this_month_usage",
          "total_searches_left",
        ]);
      },
    );
  },
);

describe("uploadImage", () => {
  const image = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

  afterEach(() => {
    config.api_key = null;
  });

  async function assertImageUpload(input: Uint8Array | string) {
    const executeStub = stub(
      _internals,
      "uploadImage",
      () =>
        Promise.resolve(
          '{"message":"Image uploaded successfully.","image_id":"abc"}',
        ),
    );
    config.api_key = "test_api_key";
    try {
      const result = await uploadImage({ image: input });
      assertEquals(result, {
        message: "Image uploaded successfully.",
        image_id: "abc",
      });
      assertSpyCalls(executeStub, 1);
    } finally {
      executeStub.restore();
    }
  }

  it("with no api_key", () => {
    assertRejects(
      async () => await uploadImage({ image, api_key: "" }),
      MissingApiKeyError,
    );
  });

  it("with invalid timeout", () => {
    config.api_key = "test_api_key";
    assertRejects(
      async () => await uploadImage({ image, timeout: 0 }),
      InvalidTimeoutError,
    );
  });

  it("with no image", () => {
    assertRejects(
      // @ts-expect-error Test runtime validation for JavaScript callers.
      async () => await uploadImage({ api_key: "test_api_key" }),
      InvalidArgumentError,
    );
  });

  it("accepts image bytes", async () => {
    await assertImageUpload(image);
  });

  it("accepts an image file path", async () => {
    const imagePath = await Deno.makeTempFile({ suffix: ".png" });
    await Deno.writeFile(imagePath, image);
    try {
      await assertImageUpload(imagePath);
    } finally {
      await Deno.remove(imagePath);
    }
  });

  it("rejects upon error response", async () => {
    const apiError = '{"error":"Invalid image"}';
    const executeStub = stub(
      _internals,
      "uploadImage",
      () => Promise.reject(apiError),
    );
    config.api_key = "test_api_key";
    try {
      const error = await uploadImage({ image }).catch((error) => error);
      assertEquals(error, apiError);
    } finally {
      executeStub.restore();
    }
  });
});

describe(
  "getLocations",
  {
    sanitizeOps: false,
    sanitizeResources: false,
  },
  () => {
    let urlStub: Stub;

    beforeAll(() => {
      urlStub = stub(_internals, "getHostnameAndPort", () => BASE_OPTIONS);
    });

    afterAll(() => {
      urlStub.restore();
    });

    it("with invalid timeout", () => {
      assertRejects(
        async () => await getLocations({ timeout: 0 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () => await getLocations({ timeout: -10 }),
        InvalidTimeoutError,
      );
    });

    it("async/await", async () => {
      const locations = await getLocations({ limit: 3 });
      assertInstanceOf(locations, Array);
      assertEquals(locations.length, 3);
    });

    it("callback", async () => {
      const locations = await new Promise<
        Awaited<ReturnType<typeof getLocations>>
      >((res) => getLocations({ limit: 3 }, res));
      assertInstanceOf(locations, Array);
      assertEquals(locations.length, 3);
    });

    it("without parameters", async () => {
      const locations = await getLocations();
      assertInstanceOf(locations, Array);
    });
  },
);

describe(
  "getJson",
  {
    sanitizeOps: false,
    sanitizeResources: false,
  },
  () => {
    let urlStub: Stub;

    beforeAll(() => {
      urlStub = stub(_internals, "getHostnameAndPort", () => BASE_OPTIONS);
    });

    afterEach(() => {
      config.api_key = null;
    });

    afterAll(() => {
      urlStub.restore();
    });

    it("with no api_key", () => {
      assertRejects(
        async () => await getJson({ engine: "google", q: "Paris" }),
        MissingApiKeyError,
      );
      assertRejects(
        async () => await getJson("google", { q: "Paris" }),
        MissingApiKeyError,
      );
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getJson({}),
        MissingApiKeyError,
      );
    });

    it("with invalid arguments", () => {
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getJson("google"),
        InvalidArgumentError,
      );
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getJson(),
        InvalidArgumentError,
      );
    });

    it("with invalid timeout", () => {
      config.api_key = "test_api_key";
      assertRejects(
        async () => await getJson({ engine: "google", q: "Paris", timeout: 0 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () =>
          await getJson({ engine: "google", q: "Paris", timeout: -10 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () => await getJson("google", { q: "Paris", timeout: 0 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () => await getJson("google", { q: "Paris", timeout: -10 }),
        InvalidTimeoutError,
      );
    });

    it(
      "async/await",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const json = await getJson({
          engine: "google",
          q: "Paris",
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assertEquals(json.search_metadata["status"], "Success");
        assertExists(json.organic_results);

        // old API
        const json2 = await getJson("google", {
          q: "Paris",
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assertEquals(json2.search_metadata.id, json.search_metadata.id);
      },
    );

    it(
      "callback",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const json = await new Promise<BaseResponse>((done) => {
          getJson(
            {
              engine: "google",
              q: "Paris",
              api_key: SERPAPI_TEST_KEY,
              timeout: 10000,
            },
            done,
          );
        });
        assertEquals(json.search_metadata["status"], "Success");
        assertExists(json.organic_results);

        // old API
        const json2 = await new Promise<BaseResponse>((done) => {
          getJson(
            "google",
            {
              q: "Paris",
              api_key: SERPAPI_TEST_KEY,
              timeout: 10000,
            },
            done,
          );
        });
        assertEquals(json2.search_metadata.id, json.search_metadata.id);
      },
    );

    it("rely on global config", async () => {
      const executeSpy = spy(_internals, "execute");
      config.api_key = "test_api_key";
      try {
        await getJson({
          engine: "google",
          q: "Paris",
        });
      } catch {
        // pass
      } finally {
        executeSpy.restore();
      }
      assertSpyCalls(executeSpy, 1);
      assertSpyCallArg(executeSpy, 0, 1, {
        api_key: "test_api_key",
        engine: "google",
        output: "json",
        q: "Paris",
      });
    });

    it("api_key param overrides global config", async () => {
      const executeSpy = spy(_internals, "execute");
      config.api_key = "test_initial_api_key";
      try {
        await getJson({
          engine: "google",
          api_key: "test_override_api_key",
          q: "Paris",
        });
      } catch {
        // pass
      } finally {
        executeSpy.restore();
      }
      assertSpyCalls(executeSpy, 1);
      assertSpyCallArg(executeSpy, 0, 1, {
        api_key: "test_override_api_key",
        engine: "google",
        output: "json",
        q: "Paris",
      });
    });
  },
);

describe(
  "getHtml",
  {
    sanitizeOps: false,
    sanitizeResources: false,
  },
  () => {
    let urlStub: Stub;

    beforeAll(() => {
      urlStub = stub(_internals, "getHostnameAndPort", () => BASE_OPTIONS);
    });

    afterEach(() => {
      config.api_key = null;
    });

    afterAll(() => {
      urlStub.restore();
    });

    it("with no api_key", () => {
      assertRejects(
        async () => await getHtml({ engine: "google", q: "Paris" }),
        MissingApiKeyError,
      );
      assertRejects(
        async () => await getHtml("google", { q: "Paris" }),
        MissingApiKeyError,
      );
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getHtml({}),
        MissingApiKeyError,
      );
    });

    it("with invalid arguments", () => {
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getHtml("google"),
        InvalidArgumentError,
      );
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getHtml(),
        InvalidArgumentError,
      );
    });

    it(
      "with invalid timeout",
      {
        ignore: !HAS_API_KEY,
      },
      () => {
        config.api_key = SERPAPI_TEST_KEY;
        assertRejects(
          async () =>
            await getHtml({ engine: "google", q: "Paris", timeout: 0 }),
          InvalidTimeoutError,
        );
        assertRejects(
          async () =>
            await getHtml({ engine: "google", q: "Paris", timeout: -10 }),
          InvalidTimeoutError,
        );
        assertRejects(
          async () => await getHtml("google", { q: "Paris", timeout: 0 }),
          InvalidTimeoutError,
        );
        assertRejects(
          async () => await getHtml("google", { q: "Paris", timeout: -10 }),
          InvalidTimeoutError,
        );
      },
    );

    it(
      "async/await",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const html = await getHtml({
          engine: "google",
          q: "Paris",
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assertEquals(html.includes("Paris"), true);

        // old API
        const html2 = await getHtml("google", {
          q: "Paris",
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assertEquals(html2, html);
      },
    );

    it(
      "callback",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const html = await new Promise<string>((done) => {
          getHtml(
            {
              engine: "google",
              q: "Paris",
              api_key: SERPAPI_TEST_KEY,
              timeout: 10000,
            },
            done,
          );
        });
        assertEquals(html.includes("Paris"), true);

        // old API
        const html2 = await new Promise<string>((done) => {
          getHtml(
            "google",
            {
              q: "Paris",
              api_key: SERPAPI_TEST_KEY,
              timeout: 10000,
            },
            done,
          );
        });
        assertEquals(html2, html);
      },
    );

    it("rely on global config", async () => {
      const executeSpy = spy(_internals, "execute");
      config.api_key = "test_api_key";
      try {
        await getHtml({
          engine: "google",
          q: "Paris",
        });
      } catch {
        // pass
      } finally {
        executeSpy.restore();
      }
      assertSpyCalls(executeSpy, 1);
      assertSpyCallArg(executeSpy, 0, 1, {
        api_key: "test_api_key",
        engine: "google",
        output: "html",
        q: "Paris",
      });
    });

    it("api_key param overrides global config", async () => {
      const executeSpy = spy(_internals, "execute");
      config.api_key = "test_initial_api_key";
      try {
        await getHtml({
          engine: "google",
          api_key: "test_override_api_key",
          q: "Paris",
        });
      } catch {
        // pass
      } finally {
        executeSpy.restore();
      }
      assertSpyCalls(executeSpy, 1);
      assertSpyCallArg(executeSpy, 0, 1, {
        api_key: "test_override_api_key",
        engine: "google",
        output: "html",
        q: "Paris",
      });
    });
  },
);

describe(
  "getMd",
  {
    sanitizeOps: false,
    sanitizeResources: false,
  },
  () => {
    let urlStub: Stub;

    beforeAll(() => {
      urlStub = stub(_internals, "getHostnameAndPort", () => BASE_OPTIONS);
    });

    afterEach(() => {
      config.api_key = null;
    });

    afterAll(() => {
      urlStub.restore();
    });

    it("with no api_key", () => {
      assertRejects(
        async () => await getMd({ engine: "google", q: "Paris" }),
        MissingApiKeyError,
      );
      assertRejects(
        async () => await getMd("google", { q: "Paris" }),
        MissingApiKeyError,
      );
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getMd({}),
        MissingApiKeyError,
      );
    });

    it("with invalid arguments", () => {
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getMd("google"),
        InvalidArgumentError,
      );
      assertRejects(
        // @ts-ignore testing invalid usage
        async () => await getMd(),
        InvalidArgumentError,
      );
    });

    it("with invalid timeout", () => {
      config.api_key = "test_api_key";
      assertRejects(
        async () => await getMd({ engine: "google", q: "Paris", timeout: 0 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () => await getMd({ engine: "google", q: "Paris", timeout: -10 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () => await getMd("google", { q: "Paris", timeout: 0 }),
        InvalidTimeoutError,
      );
      assertRejects(
        async () => await getMd("google", { q: "Paris", timeout: -10 }),
        InvalidTimeoutError,
      );
    });

    it(
      "async/await",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const markdown = await getMd({
          engine: "google",
          q: "Paris",
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assert(markdown.startsWith("---"));
      },
    );

    it("returns Markdown with async/await and callbacks", async () => {
      const markdownResponse = "---\n## Organic Results\n";
      const executeStub = stub(
        _internals,
        "execute",
        () => Promise.resolve(markdownResponse),
      );
      config.api_key = "test_api_key";

      try {
        const markdown = await getMd({
          engine: "google",
          q: "Paris",
          output: "json",
        });
        assertEquals(markdown, markdownResponse);

        const markdownFromOldApi = await getMd("google", { q: "Paris" });
        assertEquals(markdownFromOldApi, markdownResponse);

        const markdownFromCallback = await new Promise<string>((done) => {
          getMd({ engine: "google", q: "Paris" }, done);
        });
        assertEquals(markdownFromCallback, markdownResponse);

        const markdownFromOldApiCallback = await new Promise<string>((done) => {
          getMd("google", { q: "Paris" }, done);
        });
        assertEquals(markdownFromOldApiCallback, markdownResponse);
      } finally {
        executeStub.restore();
      }

      assertSpyCalls(executeStub, 4);
      assertSpyCallArg(executeStub, 0, 0, "/search");
      assertSpyCallArg(executeStub, 0, 1, {
        api_key: "test_api_key",
        engine: "google",
        output: "md",
        q: "Paris",
      });
    });
  },
);

describe(
  "extract",
  {
    sanitizeOps: false,
    sanitizeResources: false,
  },
  () => {
    let urlStub: Stub;

    beforeAll(() => {
      urlStub = stub(_internals, "getHostnameAndPort", () => BASE_OPTIONS);
    });

    afterEach(() => {
      config.api_key = null;
    });

    afterAll(() => {
      urlStub.restore();
    });

    it("with no api_key", async () => {
      await assertRejects(
        async () => await extract({ url: "https://example.com/" }),
        MissingApiKeyError,
      );
    });

    it("with no url", async () => {
      config.api_key = "test_api_key";
      await assertRejects(
        // @ts-expect-error Test runtime validation for JavaScript callers.
        async () => await extract(),
        InvalidArgumentError,
      );
      await assertRejects(
        // @ts-expect-error Test runtime validation for JavaScript callers.
        async () => await extract({ mode: "map" }),
        InvalidArgumentError,
      );
      await assertRejects(
        async () => await extract({ url: "" }),
        InvalidArgumentError,
      );
      await assertRejects(
        // @ts-expect-error Test runtime validation for JavaScript callers.
        async () => await extract("https://example.com/"),
        InvalidArgumentError,
      );
    });

    it("with invalid timeout", async () => {
      config.api_key = "test_api_key";
      await assertRejects(
        async () => await extract({ url: "https://example.com/", timeout: 0 }),
        InvalidTimeoutError,
      );
    });

    it(
      "async/await",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const json = await extract({
          url: "https://example.com/",
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
          fetch_timeout: 5000,
        });
        assertEquals(json.search_parameters.engine, "extract");
        assertEquals(json.search_parameters.timeout, "5000");
        assertExists(json.page_information);
      },
    );

    it("sends Extract API parameters with the extract engine", async () => {
      const jsonResponse = '{"markdown":"# Example Domain"}';
      const executeStub = stub(
        _internals,
        "execute",
        () => Promise.resolve(jsonResponse),
      );
      config.api_key = "test_api_key";

      try {
        const json = await extract({
          engine: "google",
          url: "https://books.toscrape.com/",
          mode: "crawl",
          max_pages: 3,
          max_depth: 1,
          output: "md",
        });
        assertEquals(json, { markdown: "# Example Domain" });

        const jsonFromCallback = await new Promise<BaseResponse>((done) => {
          extract({ url: "https://example.com/" }, done);
        });
        assertEquals(jsonFromCallback, { markdown: "# Example Domain" });
      } finally {
        executeStub.restore();
      }

      assertSpyCalls(executeStub, 2);
      assertSpyCallArg(executeStub, 0, 0, "/search");
      assertSpyCallArg(executeStub, 0, 1, {
        api_key: "test_api_key",
        engine: "extract",
        max_depth: 1,
        max_pages: 3,
        mode: "crawl",
        output: "json",
        url: "https://books.toscrape.com/",
      });
      assertSpyCallArg(executeStub, 1, 1, {
        api_key: "test_api_key",
        engine: "extract",
        output: "json",
        url: "https://example.com/",
      });
    });

    it("uses timeout for the request and passes fetch_timeout", async () => {
      const executeStub = stub(
        _internals,
        "execute",
        () => Promise.resolve("{}"),
      );
      config.api_key = "test_api_key";

      try {
        await extract({
          url: "https://example.com/",
          timeout: 90000,
          fetch_timeout: 5000,
        });
      } finally {
        executeStub.restore();
      }

      assertSpyCallArg(executeStub, 0, 1, {
        api_key: "test_api_key",
        engine: "extract",
        fetch_timeout: 5000,
        output: "json",
        timeout: 90000,
        url: "https://example.com/",
      });
      assertSpyCallArg(executeStub, 0, 2, 90000);
    });
  },
);

describe(
  "getMdBySearchId",
  {
    sanitizeOps: false,
    sanitizeResources: false,
  },
  () => {
    afterEach(() => {
      config.api_key = null;
    });

    it(
      "async/await",
      {
        ignore: !HAS_API_KEY,
      },
      async () => {
        const response = await getJson({
          engine: "google",
          api_key: SERPAPI_TEST_KEY,
          q: "Paris",
        });
        const markdown = await getMdBySearchId(response.search_metadata.id, {
          api_key: SERPAPI_TEST_KEY,
          timeout: 10000,
        });
        assert(markdown.startsWith("---"));
      },
    );

    it("returns archived Markdown with async/await and callbacks", async () => {
      const markdownResponse = "---\n## Organic Results\n";
      const executeStub = stub(
        _internals,
        "execute",
        () => Promise.resolve(markdownResponse),
      );
      config.api_key = "test_api_key";

      try {
        const markdown = await getMdBySearchId("search-id");
        assertEquals(markdown, markdownResponse);

        const markdownFromCallback = await new Promise<string>((done) => {
          getMdBySearchId("search-id", {}, done);
        });
        assertEquals(markdownFromCallback, markdownResponse);
      } finally {
        executeStub.restore();
      }

      assertSpyCalls(executeStub, 2);
      assertSpyCallArg(executeStub, 0, 0, "/searches/search-id");
      assertSpyCallArg(executeStub, 0, 1, {
        api_key: "test_api_key",
        output: "md",
        requestOptions: undefined,
      });
    });
  },
);

describe(
  "getJsonBySearchId",
  {
    sanitizeOps: false,
    sanitizeResources: false,
    ignore: !HAS_API_KEY,
  },
  () => {
    let id: string;

    beforeAll(async () => {
      const response = await getJson({
        engine: "google",
        api_key: SERPAPI_TEST_KEY,
        q: "Paris",
      });
      let status;
      ({ id, status } = response["search_metadata"]);
      assert(id, "Missing search id");
      assertEquals(status, "Success");
    });

    it("getJsonBySearchId (async/await)", async () => {
      const json = await getJsonBySearchId(id, { api_key: SERPAPI_TEST_KEY });
      assertArrayIncludes(Object.keys(json).sort(), ["organic_results"]);
    });

    it("getJsonBySearchId (callback)", async () => {
      const json = await new Promise<
        Awaited<ReturnType<typeof getJsonBySearchId>>
      >((res) => getJsonBySearchId(id, { api_key: SERPAPI_TEST_KEY }, res));
      assertArrayIncludes(Object.keys(json).sort(), ["organic_results"]);
    });
  },
);

describe(
  "getHtmlBySearchId",
  {
    sanitizeOps: false,
    sanitizeResources: false,
    ignore: !HAS_API_KEY,
  },
  () => {
    let id: string;

    beforeAll(async () => {
      const response = await getJson({
        engine: "google",
        api_key: SERPAPI_TEST_KEY,
        q: "Paris",
      });
      let status;
      ({ id, status } = response["search_metadata"]);
      assert(id, "Missing search id");
      assertEquals(status, "Success");
    });

    it("getHtmlBySearchId (async/await)", async () => {
      const html = await getHtmlBySearchId(id, { api_key: SERPAPI_TEST_KEY });
      assertStringIncludes(html, "<html");
      assertStringIncludes(html, "<body");
      assertStringIncludes(html, "</body>");
      assertStringIncludes(html, "</html>");
    });

    it("getHtmlBySearchId (callback)", async () => {
      const html = await new Promise<
        Awaited<ReturnType<typeof getHtmlBySearchId>>
      >((res) => getHtmlBySearchId(id, { api_key: SERPAPI_TEST_KEY }, res));
      assertStringIncludes(html, "<html");
      assertStringIncludes(html, "<body");
      assertStringIncludes(html, "</body>");
      assertStringIncludes(html, "</html>");
    });
  },
);

describe("per-request requestOptions", () => {
  const requestOptions = { headers: { "X-Custom-Header": "param-value" } };
  let executeStub: Stub;

  beforeAll(() => {
    executeStub = stub(_internals, "execute", () => Promise.resolve("{}"));
  });

  afterAll(() => {
    executeStub.restore();
  });

  it("are passed through by getAccount", async () => {
    await getAccount({ api_key: "test_api_key", requestOptions });
    assertSpyCallArg(executeStub, 0, 1, {
      api_key: "test_api_key",
      requestOptions,
    });
  });

  it("are passed through by getJsonBySearchId", async () => {
    await getJsonBySearchId("search-id", {
      api_key: "test_api_key",
      requestOptions,
    });
    assertSpyCallArg(executeStub, 1, 1, {
      api_key: "test_api_key",
      output: "json",
      requestOptions,
    });
  });

  it("are passed through by getHtmlBySearchId", async () => {
    await getHtmlBySearchId("search-id", {
      api_key: "test_api_key",
      requestOptions,
    });
    assertSpyCallArg(executeStub, 2, 1, {
      api_key: "test_api_key",
      output: "html",
      requestOptions,
    });
  });

  it("are passed through by getMdBySearchId", async () => {
    await getMdBySearchId("search-id", {
      api_key: "test_api_key",
      requestOptions,
    });
    assertSpyCallArg(executeStub, 3, 1, {
      api_key: "test_api_key",
      output: "md",
      requestOptions,
    });
  });

  it("are passed through by getLocations", async () => {
    await getLocations({ q: "Austin", requestOptions });
    assertSpyCallArg(executeStub, 4, 1, { q: "Austin", requestOptions });
  });
});
