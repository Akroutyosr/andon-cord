import test from "node:test";
import assert from "node:assert/strict";
import { extractDomain, formatDisplayUrl, parseMapOutput } from "./mapParser.ts";

test("parseMapOutput handles empty and null inputs", () => {
  assert.deepEqual(parseMapOutput(null), {
    agreed: [],
    contested: [],
    thinEvidence: [],
  });
  assert.deepEqual(parseMapOutput(undefined), {
    agreed: [],
    contested: [],
    thinEvidence: [],
  });
  assert.deepEqual(parseMapOutput(""), {
    agreed: [],
    contested: [],
    thinEvidence: [],
  });
});

test("parseMapOutput splits Agreed, Contested, and Thin evidence sections", () => {
  const markdown = `
## Agreed
- Teams migrate for clearer schemas — [gRPC Docs](https://grpc.io/docs/what-is-grpc/)
* HTTP/2 multiplexing lowers connection overhead https://developer.mozilla.org/en-US/docs/Web/HTTP

## Contested
1. End-to-end latency gains depend on payload size — [Cloudflare Blog](https://www.cloudflare.com/learning/)

## Thin evidence
- Long-term debugging overhead in small teams remains under-measured
`;

  const result = parseMapOutput(markdown);
  assert.equal(result.agreed.length, 2);
  assert.equal(result.contested.length, 1);
  assert.equal(result.thinEvidence.length, 1);

  assert.equal(result.agreed[0].text, "Teams migrate for clearer schemas");
  assert.equal(result.agreed[0].sourceUrl, "https://grpc.io/docs/what-is-grpc/");
  assert.equal(result.agreed[0].sourceTitle, "gRPC Docs");
  assert.equal(result.agreed[0].sourceDomain, "grpc.io");

  assert.equal(
    result.agreed[1].sourceUrl,
    "https://developer.mozilla.org/en-US/docs/Web/HTTP"
  );
  assert.equal(result.agreed[1].sourceDomain, "developer.mozilla.org");

  assert.equal(result.contested[0].sourceDomain, "cloudflare.com");
  assert.equal(result.contested[0].sourceTitle, "Cloudflare Blog");

  assert.equal(result.thinEvidence[0].sourceUrl, null);
  assert.equal(result.thinEvidence[0].sourceTitle, null);
  assert.equal(result.thinEvidence[0].sourceDomain, null);
});

test("parseMapOutput ignores unsafe link schemes like javascript: and data:", () => {
  const markdown = `
## Agreed
- Dangerous markdown link [click](javascript:alert(1))
- Dangerous data link [embed](data:text/html,<script>alert(1)</script>)
`;

  const result = parseMapOutput(markdown);
  assert.equal(result.agreed.length, 2);
  assert.equal(result.agreed[0].sourceUrl, null);
  assert.equal(result.agreed[1].sourceUrl, null);
});

test("extractDomain strips www prefix and rejects invalid URLs", () => {
  assert.equal(extractDomain("https://www.example.com/path"), "example.com");
  assert.equal(extractDomain("http://docs.example.org"), "docs.example.org");
  assert.equal(extractDomain("not-a-url"), null);
});

test("formatDisplayUrl truncates long pathnames cleanly", () => {
  assert.equal(formatDisplayUrl("https://example.com/"), "example.com");
  assert.equal(
    formatDisplayUrl("https://example.com/a/very/long/path/that/exceeds/twenty/four/chars"),
    "example.com/a/very/long/path/that/e..."
  );
});

test("parseMapOutput does not misclassify Disagreed heading as Agreed", () => {
  const markdown = `
## Agreed
- Valid agreed point

## Disagreed
- Stray heading should not land in Agreed
`;

  const result = parseMapOutput(markdown);
  assert.equal(result.agreed.length, 1);
  assert.equal(result.agreed[0].text, "Valid agreed point");
});

test("parseMapOutput preserves balanced parens in URLs and strips empty wrapper parens", () => {
  const markdown = `
## Agreed
- Protobuf enables strict schemas ([Wikipedia](https://en.wikipedia.org/wiki/GRPC_(software)))
`;

  const result = parseMapOutput(markdown);
  assert.equal(result.agreed.length, 1);
  assert.equal(result.agreed[0].text, "Protobuf enables strict schemas");
  assert.equal(
    result.agreed[0].sourceUrl,
    "https://en.wikipedia.org/wiki/GRPC_(software)"
  );
});
