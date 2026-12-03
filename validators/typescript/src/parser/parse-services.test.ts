import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { memoryReader } from "./reader.ts";
import { SpecificationParser } from "./specification-parser.ts";

const SERVICES_YAML = `services:
  - party:
      tags:
        - crud_service
      types:
        - party
      methods:
        - get_by_name:
            input: string
            output: party[]
  - contacts:
      tags:
        - crud_service
      inherits: party
      types:
        - contact
      methods:
        - get_by_lastname:
            input: string
            output: contact[]
  - health_check:
      tags:
        - custom_service
      class: HealthCheckService
      module: ./services/custom/health-check-service
`;

describe("parseServices", () => {
  it("flattens authored inherit and leaves custom_service as written", () => {
    const parsed = new SpecificationParser().parseServices(SERVICES_YAML);
    assert.deepEqual(
      parsed.services.map((s) => s.name),
      ["party", "contacts", "health_check"],
    );
    const contacts = parsed.services.find((s) => s.name === "contacts");
    assert.deepEqual(
      contacts?.methods.map((m) => m.name),
      ["get_by_name", "get_by_lastname"],
    );
    assert.deepEqual(contacts?.types, ["contact"]);
    const health = parsed.services.find((s) => s.name === "health_check");
    assert.equal(health?.class, "HealthCheckService");
    assert.deepEqual(health?.methods, []);
  });

  it("folds services: path includes before flatten", async () => {
    const reader = memoryReader({
      "services.yaml": `includes:
  - services: party.yaml
services:
  - contacts:
      tags:
        - crud_service
      inherits: party
      types:
        - contact
`,
      "party.yaml": `services:
  - party:
      tags:
        - crud_service
      types:
        - party
      methods:
        - get_by_name:
            input: string
            output: party[]
`,
    });
    const parsed = await new SpecificationParser(reader).loadServices();
    const contacts = parsed.services.find((s) => s.name === "contacts");
    assert.deepEqual(
      contacts?.methods.map((m) => m.name),
      ["get_by_name"],
    );
  });
});
