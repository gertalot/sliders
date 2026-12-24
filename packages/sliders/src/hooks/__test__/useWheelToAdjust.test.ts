import { act, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useWheelToAdjust } from "../useWheelToAdjust.js";

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(performance, "now").mockReturnValue(100);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function target() {
  const element = document.createElement("div");
  element.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  return { current: element };
}

test("wheel input over the target adjusts the value and becomes idle after 200ms", () => {
  const dragAreaRef = target();
  const { result } = renderHook(() => useWheelToAdjust({ dragAreaRef, sensitivity: 100 }));
  act(() => fireEvent.wheel(window, { clientX: 50, clientY: 50, deltaY: 100 }));
  expect(result.current.wheelDelta).toBeCloseTo(0.01);
  expect(result.current.isScrolling).toBe(true);
  act(() => vi.advanceTimersByTime(200));
  expect(result.current.wheelDelta).toBe(0);
  expect(result.current.isScrolling).toBe(false);
});

test("wheel input outside the target leaves the hook idle", () => {
  const dragAreaRef = target();
  const { result } = renderHook(() => useWheelToAdjust({ dragAreaRef }));
  act(() => fireEvent.wheel(window, { clientX: 150, clientY: 50, deltaY: 100 }));
  expect(result.current.wheelDelta).toBe(0);
  expect(result.current.isScrolling).toBe(false);
});
