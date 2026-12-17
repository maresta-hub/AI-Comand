import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import Ajv from "ajv";
import { stripTypeScriptTypes } from "node:module";

const source = readFileSync(
  new URL("../src/mocks/index.ts", import.meta.url),
  "utf8",
);
const js = stripTypeScriptTypes(source);
const { dashboard } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
);
const schema = JSON.parse(
  readFileSync(
    new URL("../schemas/demo-data.schema.json", import.meta.url),
    "utf8",
  ),
);
const validate = new Ajv({ allErrors: true }).compile(schema);
assert(validate(dashboard), JSON.stringify(validate.errors));
for (const group of [
  dashboard.agents,
  dashboard.approvals,
  ...Object.values(dashboard.views).map((v) => v.records),
]) {
  assert.equal(
    new Set(group.map((x) => x.id)).size,
    group.length,
    "Duplicate ID",
  );
}
for (const a of dashboard.approvals)
  assert(
    dashboard.agents.some((agent) => agent.name === a.agent),
    a.id,
  );
for (const view of Object.values(dashboard.views)) {
  assert(
    view.records.some((r) => r.id === view.alert.recordId),
    view.title,
  );
}
const invalid = structuredClone(dashboard);
invalid.agents[0].load = 101;
assert.equal(validate(invalid), false);
invalid.agents[0].load = 50;
invalid.views.voice.trend.hourly.pop();
assert.equal(validate(invalid), false);
console.log("Dashboard schema, references, IDs and negative checks passed.");
