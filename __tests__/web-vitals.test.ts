import { getTraceWindow, type TraceEvent } from "@/lib/timeline";
import {
  findMainThread,
  getCumulativeLayoutShift,
  getInp,
  getInteractions,
  getLongTasks,
  getTotalBlockingTime,
  rate,
} from "@/lib/web-vitals";
import { mainThreadName, ms, nav, runTask } from "./helpers";

const shift = (at: number, score: number, hadRecentInput = false): TraceEvent => ({
  name: "LayoutShift",
  ph: "I",
  ts: ms(at),
  args: { data: { score, weighted_score_delta: score, had_recent_input: hadRecentInput } },
});

describe("ratings", () => {
  it("uses inclusive good and poor thresholds", () => {
    expect(rate("LCP", 2500)).toBe("good");
    expect(rate("LCP", 2501)).toBe("needs-improvement");
    expect(rate("LCP", 4000)).toBe("needs-improvement");
    expect(rate("LCP", 4001)).toBe("poor");
    expect(rate("CLS", 0.1)).toBe("good");
    expect(rate("CLS", 0.26)).toBe("poor");
  });
});

describe("long tasks and TBT", () => {
  it("picks the busiest CrRendererMain thread and ignores other threads", () => {
    const events = [
      nav(),
      mainThreadName(1, 1),
      mainThreadName(2, 7),
      runTask(100, 80),
      runTask(200, 300, 2, 7),
      runTask(900, 400, 3, 3),
    ];
    expect(findMainThread(events)).toBe("2:7");
    const tasks = getLongTasks(events, getTraceWindow(events));
    expect(tasks.map((t) => t.duration)).toEqual([300]);
  });

  it("counts nested tasks once and attributes the longest script", () => {
    const script: TraceEvent = {
      name: "EvaluateScript",
      ph: "X",
      ts: ms(105),
      dur: 60_000,
      pid: 1,
      tid: 1,
      args: { data: { url: "https://a.test/app.js" } },
    };
    const events = [nav(), mainThreadName(), runTask(100, 120), runTask(110, 70), script];
    const tasks = getLongTasks(events, getTraceWindow(events));
    expect(tasks).toHaveLength(1);
    expect(tasks[0].url).toBe("https://a.test/app.js");
  });

  it("only counts the part of each task after FCP and beyond 50 ms", () => {
    const tasks = [
      { start: 0, duration: 250 }, // 100 ms after FCP at 150 → 50 ms blocking
      { start: 300, duration: 90 }, // 40
      { start: 500, duration: 35 }, // 0
    ];
    expect(getTotalBlockingTime(tasks, 150)).toBe(90);
  });
});

describe("CLS", () => {
  it("takes the worst session window and skips shifts after input", () => {
    const events = [
      nav(),
      shift(100, 0.05),
      shift(800, 0.05), // same session (gap < 1 s): 0.10
      shift(3000, 0.08), // new session (gap > 1 s)
      shift(3200, 0.5, true), // ignored: recent input
    ];
    const { cls, sessionShifts } = getCumulativeLayoutShift(events, getTraceWindow(events));
    expect(cls).toBeCloseTo(0.1);
    expect(sessionShifts).toHaveLength(2);
  });

  it("caps a session at 5 s", () => {
    const events = [nav(), ...[0, 900, 1800, 2700, 3600, 4500, 5400].map((t) => shift(t, 0.02))];
    expect(getCumulativeLayoutShift(events, getTraceWindow(events)).cls).toBeCloseTo(0.12);
  });
});

describe("INP", () => {
  it("pairs EventTiming begin and end events and keeps the longest event per interaction", () => {
    const pair = (id: string, start: number, dur: number, interactionId: number, type: string): TraceEvent[] => [
      { name: "EventTiming", ph: "b", id, pid: 1, ts: ms(start), args: { data: { interactionId, type } } },
      { name: "EventTiming", ph: "e", id, pid: 1, ts: ms(start + dur), args: {} },
    ];
    const events = [
      nav(),
      ...pair("a", 100, 40, 1, "pointerdown"),
      ...pair("b", 105, 180, 1, "click"),
      ...pair("c", 900, 90, 2, "keydown"),
      ...pair("d", 950, 300, 0, "mousemove"),
    ];
    const interactions = getInteractions(events, getTraceWindow(events));
    expect(interactions.map((i) => [i.type, i.duration])).toEqual([
      ["click", 180],
      ["keydown", 90],
    ]);
    expect(getInp(interactions)).toBe(180);
  });

  it("ignores one outlier per 50 interactions", () => {
    const list = Array.from({ length: 100 }, (_, i) => ({ start: i, duration: i + 1, type: "click" }));
    expect(getInp(list)).toBe(98);
    expect(getInp([])).toBeNull();
  });
});
