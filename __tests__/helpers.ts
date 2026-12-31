import type { TraceEvent } from "@/lib/timeline";

export const T0 = 5_000_000;
export const ms = (n: number) => T0 + n * 1000;

export const nav = (): TraceEvent => ({ name: "navigationStart", ph: "R", ts: T0, pid: 1, tid: 1, args: { data: {} } });
export const mainThreadName = (pid = 1, tid = 1): TraceEvent => ({
  name: "thread_name",
  ph: "M",
  pid,
  tid,
  args: { name: "CrRendererMain" },
});
export const runTask = (start: number, dur: number, pid = 1, tid = 1): TraceEvent => ({
  name: "RunTask",
  ph: "X",
  ts: ms(start),
  dur: dur * 1000,
  pid,
  tid,
  args: {},
});

export function request(
  id: string,
  url: string,
  start: number,
  end: number,
  opts: {
    status?: number;
    protocol?: string;
    size?: number;
    resourceType?: string;
    mimeType?: string;
    responseAt?: number;
  } = {}
): TraceEvent[] {
  return [
    {
      name: "ResourceSendRequest",
      ph: "I",
      ts: ms(start),
      pid: 1,
      tid: 1,
      args: { data: { requestId: id, url, requestMethod: "GET", priority: "High", resourceType: opts.resourceType } },
    },
    {
      name: "ResourceReceiveResponse",
      ph: "I",
      ts: ms(opts.responseAt ?? start + 1),
      pid: 1,
      tid: 1,
      args: {
        data: {
          requestId: id,
          statusCode: opts.status ?? 200,
          protocol: opts.protocol ?? "h2",
          mimeType: opts.mimeType,
        },
      },
    },
    {
      name: "ResourceFinish",
      ph: "I",
      ts: ms(end),
      pid: 1,
      tid: 1,
      args: { data: { requestId: id, encodedDataLength: opts.size ?? 1000 } },
    },
  ];
}
