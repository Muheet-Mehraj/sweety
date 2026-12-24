import React from "react";
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { ReadingDialog } from "../client/src/components/ReadingDialog.jsx";
globalThis.window = new JSDOM("<body></body>").window;
globalThis.document = window.document;
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
const { render, fireEvent, cleanup } = await import("@testing-library/react");
afterEach(cleanup);
const form = { day: "2024-05-01", slot: 2, value: 123, id: 1 };
test("editing submits the selected day, slot and changed glucose", () => {
  let result;
  const ui = render(
    <ReadingDialog
      form={form}
      submit={(e) => {
        e.preventDefault();
        result = Object.fromEntries(new window.FormData(e.target));
      }}
    />,
  );
  const input = ui.getByLabelText(/Glucose/);
  assert.equal(input.value, "123");
  fireEvent.change(input, { target: { value: "109" } });
  fireEvent.click(ui.getByText("Save reading"));
  assert.deepEqual(result, { day: form.day, slot: "2", value: "109" });
});
test("delete confirmation hides inputs and can be cancelled", () => {
  let closed = false;
  const ui = render(
    <ReadingDialog
      form={{ ...form, remove: true }}
      close={() => (closed = true)}
    />,
  );
  assert.equal(ui.queryByLabelText(/Glucose/), null);
  fireEvent.click(ui.getByLabelText("Close"));
  assert.ok(closed);
});
