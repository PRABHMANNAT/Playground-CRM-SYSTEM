import { describe, expect, it } from "vitest";
import { withTaskAssignment } from "../apps/beta-web/src/features/workspace/taskAssignment";
import { TASK_COLUMNS, parseCell } from "../apps/beta-web/src/features/workspace/columns";
import type { WorkspaceRecord } from "../shared/workspace";

const adhiraj = { id: "adhiraj", name: "Adhiraj" };
const veer = { id: "veer", name: "Veer" };
const time = "2026-11-30T09:30:00.000Z";
const task = (): WorkspaceRecord => ({ id: "task", version: 1, createdAt: time, updatedAt: time, name: "Review CRM tasks", owner: "prabh", status: "To do", category: "Product", notes: "", links: [] });

describe("preview task assignments", () => {
  it("records who created and assigned a new task to another founder", () => {
    const created = withTaskAssignment(task(), undefined, adhiraj, time);
    expect(created.assignment).toMatchObject({ createdBy: adhiraj, assignedBy: adhiraj, assignedAt: time, history: [{ actor: adhiraj, from: "", to: "prabh", action: "created" }] });
  });
  it("retains the original creator and records the new assigner on reassignment", () => {
    const created = withTaskAssignment(task(), undefined, adhiraj, time);
    const updated = withTaskAssignment({ ...created, owner: "adhiraj" }, created, veer, "2026-11-30T10:00:00.000Z");
    expect(updated.assignment?.createdBy).toEqual(adhiraj);
    expect(updated.assignment?.assignedBy).toEqual(veer);
    expect(updated.assignment?.history).toHaveLength(2);
    expect(created.assignment?.history).toHaveLength(1);
  });
  it("does not replace the assigner when someone only changes a task status", () => {
    const created = withTaskAssignment(task(), undefined, adhiraj, time);
    const updated = withTaskAssignment({ ...created, status: "Done" }, created, veer);
    expect(updated.assignment).toBe(created.assignment);
  });
  it("clears current assignment attribution when unassigned and keeps its history", () => {
    const created = withTaskAssignment(task(), undefined, adhiraj, time);
    const unassigned = withTaskAssignment({ ...created, owner: "" }, created, veer, time);
    expect(unassigned.assignment?.assignedBy).toBeUndefined();
    expect(unassigned.assignment?.assignedAt).toBeUndefined();
    expect(unassigned.assignment?.createdBy).toEqual(adhiraj);
    expect(unassigned.assignment?.history[1]).toMatchObject({ action: "unassigned", actor: veer });
  });
  it("does not invent a creator for an older task when assigning it", () => {
    const previous = task();
    const updated = withTaskAssignment({ ...previous, owner: "veer" }, previous, adhiraj, time);
    expect(updated.assignment?.createdBy).toBeUndefined();
    expect(updated.assignment?.assignedBy).toEqual(adhiraj);
  });
  it("prevents table editing or pasting a forged assigner", () => {
    expect(() => parseCell(TASK_COLUMNS.find((column) => column.key === "assignedBy")!, "Veer")).toThrow("recorded automatically");
  });
});
