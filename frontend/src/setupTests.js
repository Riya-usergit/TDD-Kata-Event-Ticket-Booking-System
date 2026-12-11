import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

window.scrollTo = vi.fn();

afterEach(() => {
  cleanup();
  localStorage.clear();
});
